/**
 * Claude Code tool-description shadows for dsh-claude-preset-lite.
 *
 * Adapted from dsh-claude-preset v1.0.4 (MIT; Copyright (c) 2026
 * dsh-claude-preset contributors). The profile keeps our own persona row; this
 * plugin adds Claude Code's tool descriptions for the non-web tools and keeps
 * the official DSH web tools (whose visibility is per-Agent and dynamic in
 * DSH 0.4) untouched.
 * @module dsh-claude-preset-lite/tool-shadows
 */

import {
  SEARCH_TOOLS_GUIDANCE,
  SHADOWED_PROMPT_SECTIONS,
  TOOL_DESCRIPTION_BUILDERS,
} from './claude-tool-descriptions.js';

/** Cordis plugin name. */
export const name = 'claude-tool-shadows';

/** The prompt registry this row contributes to. */
export const inject = ['systemPrompt'];

const PRESET_ID = 'claude-code';

// Do not shadow web_fetch / web_search: DSH 0.4 decides their visibility per
// Agent from the route and credentials (AgentToolRegistry include). Keeping the
// native definitions preserves that availability gate.
const SHADOWED_TOOL_NAMES = new Set([
  'read',
  'write',
  'edit',
  'bash',
  'pwsh',
  'todo_write',
  'ask_user_question',
  'subagent',
  'subagent_fork',
]);

// The matching `tool:*` prompt sections are superseded by the shadowed tool
// descriptions. Leave the web tool sections native.
const SHADOWED_SECTIONS = Object.freeze(
  SHADOWED_PROMPT_SECTIONS.filter(({ name: sectionName }) => sectionName !== 'tool:web_fetch' && sectionName !== 'tool:web_search'),
);

/** Safely invoke a Cordis disposer even if its owning scope has already unwound. */
function safeDispose(dispose) {
  if (typeof dispose !== 'function') return;
  try {
    dispose();
  } catch {
    // Scope may already be disposed during agent teardown or plugin reload.
  }
}

/**
 * Register the Claude search guidance and per-Agent tool-description shadows.
 * @param ctx - the preset-scope context of the `claude-code` preset.
 */
export function apply(ctx) {
  ctx.effect(() => {
    const searchOrder = ctx.systemPrompt.getSectionOrder('TOOL_GREP')
      ?? ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX');
    return ctx.systemPrompt.section({
      name: 'claude-code:search-guidance',
      order: searchOrder,
      text: SEARCH_TOOLS_GUIDANCE,
      interpolate: false,
    });
  }, 'claude-tool-shadows.search-guidance()');

  ctx.inject(['tools', 'agents', 'agentPresets'], (shadowCtx) => {
    /** Map<Agent, { tools: Map<string, { baseDef, dispose }>, sections: Array<() => void>, cleanupRegistered: boolean }> */
    const tracked = new Map();
    let disposed = false;
    let syncing = 0;
    let changeScheduled = false;
    let queue = Promise.resolve();

    const enqueue = (task) => {
      const run = queue.then(() => {
        if (disposed) return undefined;
        return task();
      });
      queue = run.catch(() => undefined);
      return run;
    };

    const withPresetKey = async (fn) => {
      const lease = await shadowCtx.agentPresets.acquireScope(PRESET_ID);
      try {
        if (disposed) return undefined;
        return await fn(lease.key);
      } finally {
        await lease[Symbol.asyncDispose]();
      }
    };

    const getBaseDef = (toolName, presetKey) => (
      typeof shadowCtx.tools.getRegistration === 'function'
        ? shadowCtx.tools.getRegistration(toolName, presetKey)
        : shadowCtx.tools.get(toolName, presetKey)
    );

    const detachAgent = (agent) => {
      const entry = tracked.get(agent);
      if (entry === undefined) return;
      tracked.delete(agent);
      for (const record of entry.tools.values()) safeDispose(record.dispose);
      entry.tools.clear();
      for (const disposeSection of entry.sections) safeDispose(disposeSection);
      entry.sections.length = 0;
    };

    const applySections = (agent, entry) => {
      if (entry.sections.length > 0) return;
      for (const { name: sectionName, orderKey } of SHADOWED_SECTIONS) {
        try {
          const order = shadowCtx.systemPrompt.getSectionOrder(orderKey);
          if (order === undefined) {
            shadowCtx.logger.warn(`claude-tool-shadows: unknown section order key "${orderKey}" for "${sectionName}"; skipping shadow`);
            continue;
          }
          const dispose = agent.ctx.systemPrompt.section({
            name: sectionName,
            order,
            text: '',
          });
          entry.sections.push(dispose);
        } catch (error) {
          shadowCtx.logger.warn(`claude-tool-shadows: failed to shadow section "${sectionName}": ${String(error)}`);
        }
      }
    };

    const syncAgentsWithKey = (agents, presetKey) => {
      if (disposed || presetKey === undefined) return;
      syncing++;
      try {
        for (const agent of agents) {
          if (disposed) return;
          if (shadowCtx.agentPresets.composedPreset(agent.ctx) !== PRESET_ID) {
            detachAgent(agent);
            continue;
          }
          let entry = tracked.get(agent);
          if (entry === undefined) {
            entry = { tools: new Map(), sections: [], cleanupRegistered: false };
            tracked.set(agent, entry);
          }
          if (!entry.cleanupRegistered) {
            entry.cleanupRegistered = true;
            try {
              agent.ctx.effect(() => () => {
                tracked.delete(agent);
              }, 'claude-tool-shadows.agent-cleanup');
            } catch {
              // Ignore if agent.ctx is already tearing down.
              detachAgent(agent);
              continue;
            }
          }
          applySections(agent, entry);
          for (const [toolName, buildDescription] of Object.entries(TOOL_DESCRIPTION_BUILDERS)) {
            if (!SHADOWED_TOOL_NAMES.has(toolName)) continue;
            const baseDef = getBaseDef(toolName, presetKey);
            const prev = entry.tools.get(toolName);
            if (baseDef === prev?.baseDef) continue;
            if (prev !== undefined) {
              safeDispose(prev.dispose);
              entry.tools.delete(toolName);
            }
            if (baseDef !== undefined) {
              const shadowedDef = {
                ...baseDef,
                description: buildDescription(baseDef),
              };
              // DSH 0.4's tools.register(tool) takes a single argument. These
              // non-web tools need no conditional availability options.
              const dispose = agent.ctx.tools.register(shadowedDef);
              entry.tools.set(toolName, { baseDef, dispose });
            }
          }
        }
      } finally {
        syncing--;
      }
    };

    shadowCtx.on('agent/created', async ({ agent }) => {
      await enqueue(() => withPresetKey((key) => syncAgentsWithKey([agent], key)));
    });

    shadowCtx.on('session/event', (session, event) => {
      if (disposed || event?.type !== 'agent-preset/selected') return;
      const agent = shadowCtx.agents.get(session.id);
      if (agent === undefined) return;
      if (shadowCtx.agentPresets.composedPreset(agent.ctx) !== PRESET_ID) {
        syncing++;
        try {
          detachAgent(agent);
        } finally {
          syncing--;
        }
        return;
      }
      void enqueue(() => withPresetKey((key) => syncAgentsWithKey([agent], key))).catch((error) => {
        shadowCtx.logger.warn(`claude-tool-shadows: failed to sync shadows on preset select: ${String(error)}`);
      });
    });

    shadowCtx.on('tools/change', () => {
      if (disposed || syncing > 0 || tracked.size === 0 || changeScheduled) return;
      changeScheduled = true;
      queueMicrotask(() => {
        changeScheduled = false;
        if (disposed || tracked.size === 0) return;
        const remaining = [];
        syncing++;
        try {
          for (const agent of [...tracked.keys()]) {
            if (shadowCtx.agentPresets.composedPreset(agent.ctx) !== PRESET_ID) {
              detachAgent(agent);
            } else {
              remaining.push(agent);
            }
          }
        } finally {
          syncing--;
        }
        if (remaining.length === 0) return;
        void enqueue(() => withPresetKey((key) => syncAgentsWithKey(remaining, key))).catch((error) => {
          shadowCtx.logger.warn(`claude-tool-shadows: failed to sync shadows on tools/change: ${String(error)}`);
        });
      });
    });

    shadowCtx.on('agent/disposed', ({ agent }) => {
      syncing++;
      try {
        detachAgent(agent);
      } finally {
        syncing--;
      }
    });

    shadowCtx.effect(() => () => {
      disposed = true;
      syncing++;
      try {
        for (const agent of [...tracked.keys()]) {
          detachAgent(agent);
        }
      } finally {
        syncing--;
      }
    }, 'claude-tool-shadows.shadow-cleanup');

    // Attach to any already-live agents after apply() finishes (never acquireScope synchronously in apply()).
    queueMicrotask(() => {
      if (disposed) return;
      const live = shadowCtx.agents.list().filter(
        (agent) => shadowCtx.agentPresets.composedPreset(agent.ctx) === PRESET_ID,
      );
      if (live.length === 0) return;
      void enqueue(() => withPresetKey((key) => syncAgentsWithKey(live, key))).catch((error) => {
        shadowCtx.logger.warn(`claude-tool-shadows: failed to attach live agents: ${String(error)}`);
      });
    });
  });
}
