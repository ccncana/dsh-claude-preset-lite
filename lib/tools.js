/**
 * The model-facing `memory` tool.
 *
 * One tool rather than seven: the actions share a store and a mental model, and
 * a single definition costs less prompt than several descriptions that would
 * have to repeat the same rules.
 */
import { scanMemoryBody } from './security.js'
import { buildReview, similarMemories } from './review.js'

const ACTIONS = ['index', 'list', 'read', 'use', 'write', 'search', 'review', 'delete']
const TYPES = ['user', 'feedback', 'project', 'reference']

/** Render any tool value as pretty text. */
function describe(value) {
  try {
    if (typeof value === 'string') return value
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

const output = {
  schema: { type: 'json' },
  render(_args, value) {
    return [{ type: 'text', text: describe(value) }]
  },
}

/**
 * @param {import('./store.js').MemoryStore} store
 * @param {{ project?: string, injectIndex?: boolean, staleDays?: number }} config
 */
export function createMemoryTool(store, config = {}) {
  const project = (args) => {
    const value = typeof args?.project === 'string' && args.project.trim() !== ''
      ? args.project.trim()
      : config.project
    return value
  }

  const autoInjected = config.injectIndex !== false
  const description =
    "This project's long-term memory: a short MEMORY.md index plus one topic file per memory. "
    + (autoInjected
      ? 'The index is injected into your context automatically at session start; call "index" only to re-read it after changing memories, or for another project. '
      : 'Call "index" once at the start of a session. ')
     + 'Entries carry level 1-5 (1 permanent, 2-3 surface, 4-5 deep/archive) and optional topic paths; deep entries are hidden from the injected index and default search. '
     + 'Use "search" then "read" to pull a topic on demand; pass include_deep only when the user explicitly recalls an old detail. '
     + 'Call "use" when a recalled memory actually helps the answer or the user confirms it is useful; this moves it to the front of its level queue. '
     + '"write" saves what should outlive this conversation with a level (2 or 3 initially; level 1 only on explicit user confirmation) and at most two topic paths. '
     + '"review" returns a maintenance plan and applies due level demotions: run it when a write reports the index over its cap, or when maintenance is due.'

  return {
    name: 'memory',
    description,
    parameters: {
      action: {
        type: 'string',
        enum: ACTIONS,
        description:
          '"index" returns the MEMORY.md text, the store location and its size against the cap; '
          + '"list" returns one row per memory with read counters, level and topics; "read" returns one topic file by slug; '
          + '"use" refreshes a memory after a useful recall (moves it to the front of its level queue); '
          + '"write" creates or replaces a memory (checks duplicates, scans for credentials or injected phrasing); '
          + '"search" ranks memories by relevance; "review" returns the maintenance plan; "delete" removes one.',
      },
      project: {
        type: 'string',
        description: 'Project name whose memories to use. Defaults to the configured project.',
      },
      type: {
        type: 'string',
        enum: TYPES,
        description:
          'Only for "write". "user" is who the user is and how they work; "feedback" is a correction they gave '
          + 'or a method they confirmed; "project" is ongoing work, deadlines and decisions not derivable from code; '
          + '"reference" is where to find something outside the repo.',
      },
      title: {
        type: 'string',
        description: 'Only for "write". One short line; it becomes the index entry and the filename.',
      },
      body: {
        type: 'string',
        description:
          'Only for "write". The detail that stays out of the index. Where they apply, include: the rule itself, '
          + 'how it was verified, date and source of a correction, and known traps. Keep it self-contained; '
          + 'the next reader sees this file alone.',
      },
      level: {
        type: 'number',
        description:
          'Only for "write". Dynamic level 1-5: 1 permanent (only when the user explicitly asks to remember '
          + 'or confirms your proposal), 2 reusable/important decision or correction, 3 normal context/temporary '
          + 'but useful detail. 4 deep and 5 archive are assigned automatically by demotion. Defaults to the '
          + 'existing level, or 3 for a new memory.',
      },
      topics: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Only for "write". Up to two topic paths such as ["工作/光学/CPO"]; 1-3 levels, top level must be '
          + '工作 or 生活. Reuse existing topics first; do not copy the user wording. Max 10 level-2 and 30 level-3 paths in total.',
      },
      include_deep: {
        type: 'boolean',
        description:
          'Only for "search". Include deep (level 4-5) memories. Use only when the user explicitly recalls a past '
          + 'detail; these memories stay out of the injected index and default search.',
      },
      slug: {
        type: 'string',
        description: 'Only for "read", "use" and "delete". The slug shown by "list" or returned by "write".',
      },
      query: {
        type: 'string',
        description: 'Only for "search". Keywords or a phrase from the memory you are looking for.',
      },
      limit: {
        type: 'number',
        description: 'Only for "search". Maximum hits to return (default 5, maximum 20).',
      },
    },
    output,
    timeoutMs: 20_000,
    execute(args) {
      const name = project(args)
      const action = args?.action ?? 'index'

      if (action === 'index') {
        return {
          project: name,
          root: store.projectDir(name),
          index: store.indexText(name),
          usage: store.usage(name),
          hint:
            'Topic files are not in context. Use action "search" or "read" when you need details, '
            + 'and "write" to save a memory worth keeping across sessions. Deep (level 4-5) memories are not '
            + 'in this index; search with include_deep when the user explicitly recalls an old detail.',
        }
      }

      if (action === 'list') {
        return { project: name, memories: store.list(name), usage: store.usage(name) }
      }

      if (action === 'read') {
        const text = store.read(name, String(args?.slug ?? ''))
        if (text === null) return { project: name, slug: args?.slug ?? '', found: false }
        return { project: name, slug: args?.slug ?? '', found: true, content: text, reads: store.stat(name, args?.slug) }
      }

      if (action === 'use') {
        const entry = store.use(name, String(args?.slug ?? ''))
        if (!entry) return { project: name, slug: args?.slug ?? '', used: false }
        return { project: name, slug: entry.slug, used: true, level: entry.level, lastActive: entry.lastActive }
      }

      if (action === 'write') {
        const record = store.write(name, {
          type: args?.type,
          title: args?.title,
          body: args?.body,
          level: args?.level,
          topics: args?.topics,
        })
        const duplicates = similarMemories(store, name, {
          body: String(args?.body ?? ''),
          excludeSlug: record.slug,
        })
        const result = {
          project: name,
          written: record,
          usage: record.index,
        }
        if (duplicates.length > 0) {
          result.duplicates = duplicates
          result.duplicateAdvice =
            'These memories look similar to the one just written. If they cover the same topic, '
            + 'merge into one (carry every fact from both) and delete the other; if they differ, ignore this.'
        }
        const warnings = scanMemoryBody(`${args?.title ?? ''}\n${args?.body ?? ''}`)
        if (warnings.length > 0) result.warnings = warnings
        return result
      }

      if (action === 'search') {
        const requested = Number(args?.limit ?? 5)
        const limit = Number.isFinite(requested) ? Math.min(20, Math.max(1, Math.trunc(requested))) : 5
        return {
          project: name,
          query: args?.query ?? '',
          includeDeep: args?.include_deep === true,
          hits: store.search(name, args?.query, limit, { includeDeep: args?.include_deep === true }),
        }
      }

      if (action === 'review') {
        const idleDemotions = store.applyIdleDemotions(name)
        const capDemotions = store.settleLevels(name)
        if (idleDemotions.length > 0 || capDemotions.length > 0) store.rewriteIndex(name)
        const review = buildReview(store, name, { staleDays: config.staleDays ?? 120 })
        if (idleDemotions.length > 0) review.idleDemotions = idleDemotions
        if (capDemotions.length > 0) review.capDemotions = capDemotions
        return review
      }

      if (action === 'delete') {
        const removed = store.remove(name, String(args?.slug ?? ''))
        return { project: name, slug: args?.slug ?? '', removed, usage: store.usage(name) }
      }

      return { error: `unknown action "${String(action)}"; expected one of ${ACTIONS.join(', ')}` }
    },
  }
}
