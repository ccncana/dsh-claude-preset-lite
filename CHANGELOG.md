# 更新日志 · dsh-claude-preset-lite

本项目采用语义化版本号。历史版本（`0.2.0`、`1.0.0`、`1.1.0`）以 **MIT** 许可发布；自 **`1.2.0`** 起改用 MITNC 系列许可（`1.2.0`–`1.3.0` 为 **MIT + NO CLAUDE License，MITNC-1.0**；`1.3.1` 起为 **MIT + No Capture License，MITNC-1.1，`LicenseRef-MITNC-1.1`**），第三方上游 MIT 组件保留原许可不变。

## 2.0.0 — 2026-12-31 · 长期记忆第二阶段：五级动态层级、队列降级与 review 闲置衰减

**许可**：`MIT + No Capture License（MITNC-1.1，LicenseRef-MITNC-1.1）`，同 1.4.0；本地修改的 auto-memory 文件（`lib/prompt.js`、`lib/store.js`、`lib/tools.js`）仍按上游 MIT 提供。

### 变更

- **五级动态层级 `level` 取代 `value`**：L1 永久（仅用户明确要求或确认模型提议后写入，不衰减）；L2/L3 新记忆初始层（默认 3；2 = 可复用/重要决定或纠正，3 = 一般上下文/临时但有用）；L4 深层；L5 归档（不物理删除，仅用户明确忘掉时删）。旧 `value` 5/3/1 迁移为 L1/L2/L3。
- **表层与深层**：L1–L3 进注入索引；L4–L5 默认隐藏，仅 `memory search` 的 `include_deep: true` 可检索（用户明确提起旧事时）。`last_active` 写入 frontmatter，替代静态评分作为队列顺序。
- **队列上限**：L2/L3/L4 上限 12/24/40（`LEVEL_CAPS`）；写入/有效提到后某层超限时，队尾（最久未有效使用）降一级并可级联至 L5；L1 不降级，L5 无上限。
- **`use` 动作**：模型认为回忆出的记忆确实帮助回答，或用户确认有用时调用；刷新 `last_active` 并移到该层队首；单纯检索命中不算。
- **review 闲置衰减**：L2 超过 90 天、L3 超过 60 天、L4 超过 30 天未有效使用，各降一级（每次 review 每条最多一步），结果在 `idleDemotions` 中报告；触发仍为索引超预算、用户要求或模型判断维护需要。
- **tags/topics 与检索**：保留 1.4.0 路径标签、词面分数 + 标签加权 0.5 + 最低分阈值 0.3；`search` 返回 `level`/`topics`。`include_low` 改为 `include_deep`。
- **persona / prompt**：Memory recall 规则更新为深层 `include_deep` 与 `use` 动作；自动记忆规则说明五级系统、队列降级与 review 闲置衰减。
- **测试**：`test-claude-memory.mjs` 扩为 **28 项**（level/topics、深层隐藏、include_deep、标签命中、阈值、校验、替换保留、use、工具链路、L2 超限降级、级联 L2→L4、review 闲置衰减、L1 豁免、二级标签上限）。

### 验证

- 静态校验 `verify-claude-lite.mjs` **223 项通过**；压缩测试 `test-claude-compaction.mjs` **14 项通过**；记忆测试 `test-claude-memory.mjs` **28 项通过**。
- 现有记忆数据（default 17 条、default-workspace 2 条）已迁移为 `level` + `last_active` + `topics`；迁移前备份保留在 `_scratch-effort-skin/backup-auto-memory-before-backfill-20261231-1520`（以实际备份路径为准）。

### 说明

- `index.js`、`lib/review.js`、`lib/security.js` 保持上游 v0.4.1 原样。
- 队列容量/闲置阈值为初始值，后续可按真实使用数据调整；review 无后台定时器，仍由模型/用户触发。

## 1.4.0 — 2026-12-31 · 长期记忆第一阶段：价值分档、路径标签、检索门控

**许可**：`MIT + No Capture License（MITNC-1.1，LicenseRef-MITNC-1.1）`，同 1.3.3；本地修改的 auto-memory 上游文件（`lib/prompt.js`、`lib/store.js`、`lib/tools.js`）仍按上游 MIT 提供。

### 新增

- **value 1–5 静态重要性**：1 低价值（一次性/已过时）、2 弱或可能过时、3 普通默认、4 长期项目决定/重要参考、5 长期偏好/硬约束/关键纠正；写入时由模型评估，缺省保留原值，新记忆默认 3。
- **索引分层**：`MEMORY.md` 只列 `value > 1` 的条目并显示 topic 路径；低价值条目不进注入索引，但保留文件、可由 `memory search` 的 `include_low: true` 检索（供用户明确提醒旧事时使用）。
- **topics 路径标签**：模型按语义打 1–3 级路径（如 `工作/光学/CPO`），顶层固定 `工作`/`生活`；每条记忆 1 个主路径、最多 2 个路径；全局上限二级 10 个、三级 30 个；超限写入报错，由 review/模型复用或合并。
- **检索增强**：词面分 + 标签线索加权（0.5）+ 最低分阈值（0.3）；不按 value 直接加权（离线实验显示会降低 MRR）。搜索命中返回 value/topics。
- **persona 主动回忆规则（Memory recall）**：看索引标题/路径线索→用标签与规范词检索（不用用户原词作检索键）→按需读正文→共享标签只是候选→核验重要结论；低价值仅在用户明确提起时传 `include_low`。
- **新增测试脚本** `_scratch-effort-skin/test-claude-memory.mjs`（18 项）：字段读写、索引隐藏、门控与 include_low、标签线索命中、阈值、校验/默认值、替换保留字段、memory 工具链路传参与门控、二级标签上限。

### 说明

- 动态权重/用户反馈评分（用户判定有用/没用后改权重、长期不用自动衰减）为下一阶段，**本版尚未实现**。
- `index.js`、`lib/review.js`、`lib/security.js` 保持上游 v0.4.1 原样；`lib/store.js` 与 `lib/tools.js` 本轮重写了写入/索引/检索与工具参数。

### 验证

- 静态校验 `verify-claude-lite.mjs` **212 项通过**；压缩测试 `test-claude-compaction.mjs` **14 项通过**；记忆测试 `test-claude-memory.mjs` **18 项通过**。

## 1.3.3 — 2026-12-31 · 自动记忆规则增补：写任务史，不写用户画像

**许可**：`MIT + No Capture License（MITNC-1.1，LicenseRef-MITNC-1.1）`，同 1.3.2；修改后的 `lib/prompt.js` 仍按上游 MIT 提供。

### 变更

- `lib/prompt.js` 的 `PROMPT_SECTION` 增补一段精简的“证据边界”规则，借鉴 OpenAI Codex v2 记忆抽取/合并模板：只写观察到或已验证的内容；写任务史而非用户画像；仅当用户明确设为默认或跨多个不同任务成立才记作通用偏好，单次请求跟随任务；区分用户原话与助手/子代理建议、事实与提议/猜测；后续更正覆盖先前说法，不夸大批准、完成或长期偏好。
- 运行时改动仅 `lib/prompt.js`；`index.js` 与 `lib/{store,tools,review,security}.js` 仍逐字节保持上游 v0.4.1。

### 验证

- 静态校验 `verify-claude-lite.mjs` **199 项通过**（版本 1.3.3；自动记忆 vendored 逐字节比对排除已改的 `lib/prompt.js`，新增证据边界规则断言 6 项）；压缩单元测试 `test-claude-compaction.mjs` **14 项通过**（未改压缩代码）。

## 1.3.2 — 2026-12-31 · 修复九段压缩被正文内联旧标签截断 + 截断提示

**许可**：`MIT + No Capture License（MITNC-1.1，LicenseRef-MITNC-1.1）`，同 1.3.1。

### 修复

- **根因**：`extractSummaryBlocks` 对任何含 `<summary>`/`</summary>` 字样的输出都尝试旧 XML 剥离；纯 Markdown 九段摘要正文中用反引号提到这些旧标签（如“不用 `<analysis>`/`<summary>` XML 要求”）时被误当成包装标记，截取 `<summary>` 与 `</summary>` 之间的正文，完整 9,595 字符九段摘要被截成 926 字符残片（仅存第 2 节末尾与第 3 节开头）；而缺节只告警、非空即采纳，`/compact` 仍报 success。
- **修复**：
  - `extractSummaryBlocks` 仅在输出确实以 `<analysis>` 或 `<summary>` 开头时才走旧 XML 剥离逻辑；纯 Markdown 摘要原样透传（仅修剪首尾空白）。
  - `summarize()` 增加兜底：若提取结果缺节而 rawOutput 文本九段齐全（且非 XML 包装），采用完整 rawOutput。
- **截断提示（轻量加固，仅告警）**：
  - `inspectClaudeSummary` 新增 `sectionNineBodyChars`（第 9 节标题之后的正文长度）。
  - 模型 `finish` 为 `max-tokens`/`max_tokens`/`length`，或九节标题齐全但第 9 节正文为空时，记录 `logger.warn`（`summary may be truncated`）。
  - 不改变“非空即采纳、缺节仅告警”的策略，不增加模型调用，不写正文到日志；官方 `BasicCompactionEngine` 对 `max-tokens` 本身已抛 `MAX_TOKENS` 错误。

### 验证

- 压缩单元测试 `test-claude-compaction.mjs` **14 项通过**（新增：纯 Markdown 正文内联旧 XML 标签不截断；提取残片时采用完整 rawOutput；第 9 节空正文与 `finish=max-tokens` 仅告警且不增加调用）；静态校验 `verify-claude-lite.mjs` **194 项通过**。
- 真实日志回放（会话 `453ee4c3…` seq 14334）：修复后提取 9,595 字符、与 rawOutput 一致、9/9 节齐全（修复前 926 字符、1/9 节）。
- 真机验证（2026-12-31 09:16:37 重启 DSH 0.4.1-alpha.1 后，会话 `253a8d41…`）：`/compact` 成功，摘要 7,242 字符、九节齐全、与 rawOutput 一致；`Compacted 62 history items (~31609 tokens)`。

### 许可与说明

- 1.3.1（2026-12-30）仅升级许可为 MITNC-1.1 并发布 npm；其 GitHub Release/tag 当时未推送，本版连同 1.3.1 的许可/文档变更一并同步到 GitHub。
- 版本号 `1.3.1` → `1.3.2`；运行时改动仅 `lib/claude-compaction.js`。

## 1.3.1 — 2026-12-30 · 许可证升级为 MITNC-1.1

**许可**：`MIT + No Capture License（MITNC-1.1，LicenseRef-MITNC-1.1）` 适用于本项目原创部分，替代 MITNC-1.0；已发布的 `1.2.0`–`1.3.0` 继续按 MITNC-1.0 提供；本版仅将版本号由 `1.3.0` 升至 `1.3.1`，运行时文件未改；vendored 自动记忆层与上游工具描述继续保留 MIT，不受影响。

### 许可变更

- **`LICENSE` 替换为官方 v1.1 全文**：取自 [the-shop/mitnc v1.1](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)（SHA-256 与官方发布清单一致），仅将版权行替换为 `the dsh-claude-preset-lite authors`，保留第三方 MIT 组件说明，条款未改；说明段落由 `MITNC-1.0` 更新为 `MITNC-1.1`。
- **1.1 要点**：按行为排除（非对称研究限制 / 非对称 VIP 门控）替代对 Anthropic 的点名排除；新增云中间商有限覆盖、明确安全港、30 天可验证纠正后的自动恢复，以及非排除方临时使用 AI 服务的边界。
- **第三方上游不变**：`index.js` 与 `lib/{store,tools,prompt,review,security}.js` 保持上游 MIT 原样；`LICENSE-dsh-claude-preset*.txt` 与对应文件均未改动。
- **文档同步**：README 版本行、文件清单与“许可与致谢”段落同步为 1.1；`package.json` 版本号由 `1.3.0` 升至 `1.3.1`，运行时文件未改。

## 1.3.0 — 2026-12-30 · 主动适配官方路线：底本切换为官方 `ptc` 预设

**作者与致谢**：ccncana、DeepSeek V4.1 Flash（小 D）、Gemini Helium。  
**许可**：`MITNC-1.0`（`LicenseRef-MITNC-1.0`，同 1.2.x）。

### 方向与决定

官方预设持续演进（`0.4.1-alpha.1` 默认模式收拢为 `ptc`、`standard` 标为 `legacy`、移除内置 `cordis`），自写整套预设差异层的维护成本会随官方升级持续累积（如 `0.4.1-alpha.1` 的 `tool-cua` 变更）。决定自 v1.3.0 起**主动适配官方路线**：以官方 `ptc` 预设为底本，移除与官方重叠的自定义差异（Claude 工具描述 shadow、Plan Mode 覆盖、`applyPatch: false`），只保留官方没有且仍有长期价值的差异层——自写 persona、自动记忆层、轻量纯 Markdown 九段压缩（`quoteTokens: 8192`）。理由：官方会持续更新且越来越好，跟随主线能直接获得官方在工具、模式、Plan Mode、压缩策略上的改进，同时降低升级维护成本。

### 变更

- **预设底本从官方 `standard`（legacy）切换为官方 `ptc` 预设**（DSH `0.4.1-alpha.1`）：
  - 新增 `tool-registry-ptc`：模型通过 `run_code` 程序化调用 `tools.*`（官方默认智能体模式）。
  - `tool-cua` 改为官方 `ptc` 写法：`exposedTool: cua`（在 `run_code` 中通过 `tools.cua` 调用）。
  - 新增 `progress-updates` 行；`plan-mode` 改用官方 0.4.1-alpha.1 新版文案；`tool-plugin-market` 等其余行逐项与官方 `ptc` 一致。
- **移除 Claude 工具描述 shadow 与 `apply_patch` 禁用**：
  - `cordis.patch.yml` 不再包含 `claude-tool-shadows` 行，工具描述恢复官方原生；`lib/claude-tool-shadows.js` 与 `lib/claude-tool-descriptions.js` 仍随包保留但不再挂载。
  - `tool-fs` 不再设置 `applyPatch: false`，`apply_patch` 恢复官方默认可用。
- **保留的差异层**：自写 persona（约 4,985 字符行为规范与协作约定）、自动记忆层（Host 级 `memory` 工具与索引）、轻量纯 Markdown 九段压缩（仍挂在官方 `compaction` 组，`quoteTokens: 8192` 保留）。
- **测试基线**：`verify-claude-lite.mjs` 的官方对比基准改为 `0.4.1-alpha.1` 的 `ptc.patch.yml`，逐项校验除 `persona`、`compaction` 外与官方 `ptc` 行一致，并检查 `tool-cua` 为 `exposedTool: cua`、`tool-registry-ptc` 存在、`tool-fs` 恢复官方默认、`claude-tool-shadows` 不再挂载。

### 验证

- `verify-claude-lite.mjs` **191 项通过**（预设 29 行）。
- `test-claude-compaction.mjs` **11 项通过**。
- **v1.3.0 的 PTC 切换尚待重启 DSH 后真机验证**：确认 `claude-code` 预设正常加载、工具入口为 `run_code`、`tools.cua` 可用、`apply_patch` 恢复、九段压缩与自动记忆正常。

## 1.2.1 — 2026-12-30 · 适配 DSH 0.4.1-alpha.1：恢复原生电脑操作（CUA）

**作者与致谢**：ccncana、DeepSeek V4.1 Flash（小 D）、Gemini Helium。  
**许可**：`MITNC-1.0`（`LicenseRef-MITNC-1.0`，同 1.2.0）。

### 修复

- **适配 DSH `0.4.1-alpha.1` 的 CUA 预设开关**：0.4.1-alpha.1 起，原生电脑操作工具、操作指引与 `computer-use` 技能只提供给显式加载 `@deepseek-ai/dsh-tool-cua` 的 Agent 预设。`cordis.patch.yml` 的 `claude-code` 预设插件列表在 `tool-jobs` 之后、`tool-schedule` 之前新增与官方 `standard` 一致的 `tool-cua` 行：
  ```yaml
  - id: tool-cua
    name: '@deepseek-ai/dsh-tool-cua'
    config:
      exposedTool: cua_run_code
  ```
  修复前升级到 0.4.1-alpha.1 后 live 工具列表缺少 `cua_run_code`；修复后重启 DSH 实测 `cua_run_code` 回归，`apply_patch` 仍隐藏，`memory` 等工具与 `computer-use` 技能正常。
- **测试基线同步**：`verify-claude-lite.mjs` 的官方对比基准从 `0.4.0-alpha.1` 更新为 `0.4.1-alpha.1` 的 `standard.patch.yml`，并新增 `tool-cua` 行检查。

### 兼容性核对（DSH 0.4.1-alpha.1）

- 插件 bundle 无 `incompatible-version`；`engines.dsh: ^0.3.0-rc.5 || ^0.4.0-alpha.1` 已接受 `0.4.1-alpha.1`。
- 升级指南（v0.4.1-alpha.1 / v0.4.0-rc.2 / v0.4.0-alpha.3 / v0.4.0-alpha.2 / v0.4.0-alpha.1）点名的破坏性变更（`agentPresets.recompose` → `select`、`agentCarrier`、`timer → std:timer`、`ctx.on` 布尔参数、`writeText/writeBytes` 创建模式、Cordis fiber 等）本插件均未使用；新版 `dsh-compaction-basic` 仍导出 `BasicCompactionEngine`、`summarize()` hook 与 `quoteTokens` 配置；工具 shadow、persona、自动记忆层在 0.4.1-alpha.1 上实测正常。
- `@deepseek-ai/dsh-progress-updates` 仍省略（可选同步项，不影响加载）；Plan Mode 仍使用本项目自写的 Claude 风格文案。

### 验证

- `verify-claude-lite.mjs` **186 项通过**（预设行 27 → 28）。
- `test-claude-compaction.mjs` **11 项通过**。
- 重启 DSH 后 live `Tool.listTools` 确认：`cua_run_code` 出现；`apply_patch` 仍不在；`memory`、`read`、`edit`、`pwsh`、`todo_write`、`subagent_fork`、`web_fetch` 均在；`computer-use` 技能可用。

## 1.2.0 — 2026-12-29 · 轻量纯 Markdown 九段压缩重写与 MITNC-1.0 许可

**作者与致谢**：ccncana、DeepSeek V4.1 Flash（小 D）、Gemini Helium。  
**许可**：`MITNC-1.0`（`LicenseRef-MITNC-1.0`，见 `LICENSE`）；vendored 自动记忆层与上游工具描述等第三方 MIT 文件保留原 MIT 许可不变（历史版本 `0.2.0`–`1.1.0` 仍为 MIT）。

### 新增与变更

- **重写九段式压缩（`lib/claude-compaction.js`）**：
  - 改为精简纯 Markdown 九段指令（直接以 `## 1. Primary Request and Intent` 到 `## 9. Context for Continuing Work` 输出），移除 `<analysis>` / `<summary>` XML 包装要求和“粘贴完整代码片段”要求，明确不继承旧 `# 交接摘要` 标题风格，降低截断概率并节省输出 token。
  - `extractSummaryBlocks` 透传纯 Markdown，同时兼容剥离旧 `<analysis>`/`<summary>` 标签，修复未闭合 `<analysis>` 与正文引用 `</summary>` 两个边界。
  - `inspectClaudeSummary` 兼容中英文标题及中文数字序号（一、二、…）。
  - 取消自动重试与缺节即扔掉重跑原生的策略：非空输出直接采纳（缺节仅记 `logger.warn`），仅真正空输出才回退原生一次。
  - 移除 `reasoningEffort: high/max -> low` 强降级，保留原始档位以维持前缀缓存对齐。
  - 诊断日志改为**默认关闭**，且仅记录元数据（不落盘对话/摘要正文）；排查时通过 `DSH_CLAUDE_COMPACTION_DIAG=1` 或指定文件路径开启。
- **许可变更**：`package.json` 的 `license` 改为 `SEE LICENSE IN LICENSE`，`LICENSE` 替换为 `MITNC-1.0`（含第三方 MIT 组件保留说明）。
- **致谢更新**：`package.json` `contributors`、`README.md`、`CHANGELOG.md` 加入 **Gemini Helium**。

### 验证

- `node --check lib/claude-compaction.js` 通过。
- `verify-claude-lite.mjs` **183 项通过**（已同步检查 1.2.0、`MITNC-1.0` 与 `Gemini Helium`）。
- `test-claude-compaction.mjs` **11 项通过**。
- 重写后的压缩逻辑尚待重启 DSH 后在真机新/长会话中进一步复测。

## 1.1.0 — 2026-12-29 · 行为规范增强

**作者**：ccncana、DeepSeek V4.1 Flash（小 D）。  
**许可**：MIT（同 1.0.0，无许可变更）。  
**状态**：在 1.0.0 的基础上补回精简版行为规范，并改善中文摘要标题兼容；工具/压缩运行时逻辑不变。

### 新增与变更

- **persona 扩充**：从约 1,992 字符增至约 **4,985 字符**（仍远小于上游 24 KB 完整提示词），新增四组规范：
  - **Code style**：默认不写注释，只在 WHY 非显然时写一条短注释；禁止多段 docstring/多行注释块；不写 WHAT 注释或任务/issue 引用；代码引用用 `file_path:line_number`。
  - **Git**：只有用户要求才 commit/push；默认分支先建分支；不提交可能的 secrets（.env、credentials、本地配置）；暂存前看 status/diff，避免交互式 git flags，优先可逆步骤；GitHub 操作用 `gh`（可用时）。
  - **Finishing and reporting**：已批准范围的任务做到验证结果，范围内普通步骤不重复确认，但不可逆/对外动作仍需确认；部分阻塞时完成其余并说明；失败/跳过/未验证先说明；避免过度自我纠正。
  - **Tool use and delegation**：用 `todo_write` 跟踪多步工作，独立工具并行；子代理用于独立开放式工作或保护主上下文，`subagent_fork` 用于需要本会话上下文的任务；给子代理自包含 brief 并验证其结果。
  - 明确保留“先提议、用户决定后再执行”的协作约定，不照搬上游“任务大小不是先问的理由”等强推规则。
- **压缩完整性校验兼容中文标题**：`isCompleteClaudeSummary` 接受英文九节标题或常见中文译名，降低中文模型被误判为不完整而回退的概率；`<summary>` 闭合要求不变。
- **文档/验证记录**：README、CHANGELOG、RELEASE_NOTES 更新到 1.1.0；修正 1.0.0 发布物中“待重启后确认 apply_patch”的旧表述（实际验证已完成）。
- `package.json` 版本 1.1.0；其余运行时文件、`quoteTokens: 8192`、工具 shadow、`apply_patch: false`、Plan Mode 新文案、自动记忆层均保持不变。

### 验证

- 静态校验 `verify-claude-lite.mjs` **181 项通过**（含 persona 4,985 字符与四组新规范关键词）。
- 压缩单元测试 `test-claude-compaction.mjs` **9 项通过**（含中文九节标题完整摘要）；其余 1.0.0 验证记录仍适用。
- 行为规范是文本层提示，需重启/新会话后由模型遵循；未做同任务 A/B 对比或量化性能数据。

## 1.0.0 — 2026-12-29 · 首个稳定版

**作者**：ccncana、DeepSeek V4.1 Flash（小 D）。  
**许可**：MIT；新增移植自 `dsh-claude-preset` v1.0.4 的工具描述、Plan Mode 文案与九段式压缩代码（MIT，`Copyright (c) 2026 dsh-claude-preset contributors`），许可原文见 `LICENSE-dsh-claude-preset.txt`。  
**状态**：面向 DSH `0.4.0-rc.1` 的真机验证版；0.3.0-rc.5 / 0.4.0-alpha.x 继续保留在 `engines.dsh` 范围中，但未重新逐一真机验证。

### 新增

- **Claude 工具描述（`lib/claude-tool-shadows.js` + `lib/claude-tool-descriptions.js`）**：为 `read`、`write`、`edit`、`bash`、`pwsh`、`todo_write`、`ask_user_question`、`subagent`、`subagent_fork` 提供 Claude Code 风格工具描述；`pwsh`/`bash` 在原生描述后追加使用指引。`web_fetch`/`web_search` 保持官方原生定义与描述（保留 DSH 0.4 按 Agent 动态可见性）；`glob`/`grep`/`read_image` 保持原生。
- **关闭 `apply_patch`**：`tool-fs` 行配置 `applyPatch: false`，编辑走 Claude 风格的 `write`/`edit`，避免两套编辑接口竞争。
- **Claude Plan Mode 指引**：官方 `dsh-plan-mode` 的 section 改为 Claude 风格（Context、推荐方案、关键文件、复用点、Verification），仍使用官方 `exit_plan_mode` 机制。
- **九段式上下文压缩（`lib/claude-compaction.js`）**：继承官方 `BasicCompactionEngine`，把摘要指令换成 Claude 九段式并剥离 `<analysis>`；`mode: basic` 可回退官方压缩。
- **摘要完整性校验与自动回退**：要求闭合 `</summary>` 且九节齐全；模型输出提前结束时记录警告并自动回退官方原生摘要，不再提交半截摘要。
- **摘要请求降低推理强度**：`reasoningEffort` 为 `high`/`max` 时改为 `low`，为九段摘要留输出预算。
- **压缩保留预算 `quoteTokens: 8192`**：近期对话引用预算从官方默认 32,768 tokens 降到 8,192 tokens（约 1/4）；在 RC5 会话实测 checkpoint 从默认量级降到 48,426 字符，其中 `<recent-messages>` 31,056 字符。
- 新增 `LICENSE-dsh-claude-preset.txt` 保存 `dsh-claude-preset` 上游 MIT 许可；`exports` 增加 `./tool-shadows`。

### 验证记录

- 静态校验 `verify-claude-lite.mjs` 171 项通过；压缩单元测试 `test-claude-compaction.mjs` 9 项通过。
- 九段压缩真机：FAU 对话（`session-3c33b698…`，kimi-k3.2-flash）九节完整；RC5 对话（`session-f95ba11d…`，`workbuddy-global/deepseek-v4.1-flash`）九节 9/9、无自动回退，`quoteTokens: 8192` 生效。
- 工具描述 shadow 在当前运行实例的 live 工具列表中已生效：`read`/`write`/`edit`/`pwsh`/`todo_write`/`ask_user_question`/`subagent`/`subagent_fork` 为 Claude 风格；`web_fetch`/`web_search` 原生；`read_image` 原生。
- 待重启后的新会话确认：`apply_patch` 从新会话工具列表中消失、Plan Mode 新文案生效（旧会话可能保留重载前工具快照）。
- 上次 `workbuddy/deepseek-v4.1-flash` 路由的截断尚未在原 provider 复测；`workbuddy-global/deepseek-v4.1-flash` 与 kimi-k3.2-flash 已完整通过。

### 已知限制

- 模型截断时回退的是官方原生摘要，不是九段式；这是为不提交半截摘要做的安全回退。
- `quoteTokens` 过低会失去近期原文兜底；8192 是压缩量与连续性之间的折中。
- 自动记忆层仍是 tachi-sheri v0.4.1 的原样 vendored，行为未改。
- 0.3.0-rc.5 / 0.4.0-alpha.x 与触屏/高对比等专项矩阵未重新验证。

## 0.2.0 — 2026-12-28 · 首个公开版

**作者**：ccncana、DeepSeek V4.1 Flash（小 D）。  
**许可**：MIT，版权行 `Copyright (c) 2026 the dsh-claude-preset-lite authors`；自动记忆层保留上游 `Copyright (c) 2026 dsh-claude-preset-memory contributors` 的 MIT 许可原文。  
**状态**：从本地原型整理为首个 GitHub 公开版本；此前未公开发行。`0.1` 仅指早期仅含预设的本地原型，没有单独发行物。

### 包含内容

- **Claude Code 预设（独立重写）**：以官方 DSH `0.4.0-alpha.1` 的 `standard` 预设为底，保留官方原生文件/搜索/Shell、任务与定时、技能、目标、Plan Mode、`compaction-basic` 压缩、子代理委派、文档与插件管理工具；只把 persona 换成自写的约 1,992 字符英文精简版，不覆写工具描述、不清空 `tool:*` 提示段、不使用自定义压缩子类，也不包含已移除的 workflow / Ralph 条目。预设 `id: claude-code`，显示名 **Claude Code**，`order: 5`，沿用旧预设 id 以兼容已有会话。
- **自动记忆层（整合并原样保留）**：来自 `tachi-sheri/dsh-claude-preset-memory` v0.4.1（MIT，固定提交 `d937c4e5b912f314fae39ca0fbcc9d3c00da6334`）的 `index.js` 与 `lib/{store,tools,prompt,review,security}.js` 六个文件逐字节保留，未改逻辑。注册 Host 级 `memory` 工具（`index` / `list` / `read` / `write` / `search` / `review` / `delete`）与 `auto-memory:rules`（520）、`auto-memory:index`（530）提示段；对所有预设生效。数据仍位于 `~/.dsh/auto-memory/<project>/`，默认 `project: default`。
- **兼容范围**：`engines.dsh: ^0.3.0-rc.5 || ^0.4.0-alpha.1`。该范围按 SemVer 接受 `0.4.0-rc.1`；2026-12-28 已对照官方 rc.1 发布源码核对：官方 `standard.patch.yml` 与 alpha.1 无差异，`@deepseek-ai/dsh-tools` 仍导出 `defineTool`，`systemPrompt.section()` 仍存在。官方 rc.1 的版本门禁实际用 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`，semver 7.7.4 实测本范围接受 rc.1。

### 已知限制

- **尚未完成端到端真机烟测**：开发机上验证了 bundle 安装与两行 `active`（2026-12-28 在 DSH `0.4.0-alpha.1` 上复核）；整合时实际调用 `memory index` 与 `memory write` 成功；更早的 `0.3.0-rc.5` 环境也验证过挂载。尚未新建会话选择 Claude Code 走完真实对话、工具调用、Plan Mode、压缩与记忆召回的完整流程；未在 `0.4.0-rc.1` 桌面真机上做 UI 交互验证。
- 唯一主动省略的官方行是 `@deepseek-ai/dsh-progress-updates`：在本机测试的 `0.4.0-alpha.1` 没有配套可用的 `0.3.0-rc.5` 版本，故未挂载，简短进度由 persona 承担；rc.1 起官方已提供该包，后续版本可再评估恢复。
- 自动记忆层与官方 DSH 功能没有硬冲突（官方没有内置裸名 `memory` 工具或同名提示段）；它与会话历史、`AGENTS.md` 互补，索引会占用少量上下文，上限 200 行 / 25 KiB。
- 不要同时启用上游 `dsh-claude-preset-memory`：两者注册同 id 预设 `claude-code`、同名 `memory` 工具与提示段，会触发重复定义。停用旧插件后数据目录与格式相同，无需迁移。
- 此前本地原型阶段跳过的触屏、高对比/强制颜色、极窄输入区/200% 缩放、多会话并发窗口、热重载等专项矩阵仍属已知限制。

### 已做的校验（2026-12-28）

- 静态校验脚本检查清单、入口/导出、版本范围、两个 patch 行、预设与官方 standard 的逐项一致、persona、无已移除包引用，以及 vendored 六文件与上游及 MIT 许可逐字节一致；发布前重新运行通过。
- 本机 profile 中 `include:preset-claude-code` 与 `include:auto-memory` 均 `enabled: true`、`fiberPhase: active`；实际 `memory index` 与 `memory write` 调用成功。

## 历史

- **0.1.0（本地原型，未发行）**：早期仅含预设的本地原型，当时未公开、未单独发行；之后并入自动记忆并在本地升至 0.2.0，本次首次公开。
