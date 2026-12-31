# dsh-claude-preset-lite

`dsh-claude-preset-lite` · **v2.0.0** · MITNC-1.1（`LicenseRef-MITNC-1.1`；第三方上游保留 MIT）

> **作者**：ccncana、DeepSeek V4.1 Flash（小 D）、Gemini Helium。版权行：`Copyright (c) 2026 the dsh-claude-preset-lite authors`。

一个基于官方 DSH `ptc` 预设（程序化工具调用 `run_code`）的 Claude 风格编码 Agent 预设插件：保留官方原生工具、Plan Mode 与 `apply_patch`，仅叠加自写 persona、轻量纯 Markdown 九段压缩与 Host 级自动记忆层。一个 bundle 同时提供 **Claude Code** 预设与长期记忆；纯 Node ESM，没有 npm 运行时依赖。

本项目是独立的社区作品，不是 DeepSeek、DSH、Anthropic 或 Claude 官方项目，也不代表下列任何上游作者对本项目的官方背书。

## 为什么有这个项目

较早的 [`dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset)（MIT）与把它与自动记忆打包在一起的 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory)（MIT）在 DSH 0.4 开发期没有继续跟进：截至 2026-12-29 核对，两者最后更新都停在 2026-12-15（分别 v1.0.4 / v0.4.1），没有适配已移除 workflow 等变化的 0.4.x。

本项目在 DSH 0.4 上以官方预设为底本做最小增强：自写 persona 与轻量纯 Markdown 九段压缩（v1.2.0 重写）为本项目原创；自动记忆层整合自 `dsh-claude-preset-memory` v0.4.1（MIT）；工具描述与早期压缩移植自 `dsh-claude-preset` v1.0.4（MIT，v1.3.0 起工具描述 shadow 不再挂载，相关文件仅随包保留）。它是**独立发布的后继版本**，不是接管上游仓库或 npm 包名；上游的 MIT 许可与版权声明继续保留（见[许可与致谢](#许可与致谢)）。

## 定位与更新方向（v1.3.0 起）

DSH 官方预设仍在持续演进（`0.4.1-alpha.1` 已把默认会话模式收拢为 `ptc`、把 `standard` 标为 `legacy`、移除内置 `cordis` 模式）。继续维护一整套自写预设差异层，意味着每次官方升级都要追着同步，也容易失配（例如 `0.4.1-alpha.1` 的 `tool-cua` 变更）。因此自 **v1.3.0** 起本项目改为**主动适配官方路线**：

- 预设底本直接采用官方 `ptc` 预设（`tool-registry-ptc`、`tool-cua` 的 `exposedTool: cua`、`progress-updates`、官方 Plan Mode 文案等逐项与官方一致），官方升级时只需同步官方预设的变化。
- 不再覆盖工具描述与 Plan Mode 文案，不再禁用 `apply_patch`（Claude 工具描述 shadow 文件仅随包保留，不再挂载）。
- 只保留官方没有且仍有长期价值的差异层：**自写 persona**（行为规范与协作约定）、**自动记忆层**（Host 级 `memory` 工具与索引）、**轻量纯 Markdown 九段压缩**（`quoteTokens: 8192`）。
- 取舍理由：官方会持续更新且越来越好，跟随主线能直接获得官方在工具、模式、Plan Mode、压缩策略上的改进；把精力集中在我们独有的三项差异上，既保持价值，也降低升级维护成本。

## 包含什么

### 1. Claude Code 预设

- 预设 `id: claude-code`，显示名 **Claude Code**，`order: 5`，声明行 `preset-claude-code`。
- **底本：官方 DSH `0.4.1-alpha.1` 的 `ptc` 预设**（v1.3.0 起）。沿用官方程序化工具调用（`tool-registry-ptc`，模型通过 `run_code` 调用 `tools.*`）、原生文件/搜索/Shell、任务与定时、技能、目标模式、子代理委派、文档工具与插件管理工具；与官方 `ptc` 的插件行逐项一致（仅 `persona` 与 `compaction` 两行不同）。
- **原生电脑操作**：保留官方 `tool-cua` 行（`@deepseek-ai/dsh-tool-cua`，`exposedTool: cua`），在 `run_code` 中通过 `tools.cua` 调用；0.4.1-alpha.1 起 CUA 工具、操作指引与 `computer-use` 技能只提供给显式加载 `@deepseek-ai/dsh-tool-cua` 的预设。
- **persona**：本项目自写的约 **4,985 字符**英文精简版（v1.1.0 扩充），不搬上游 24 KB 完整提示词。除工作方式与沟通规则外，包含 Code style（注释/引用）、Git（提交/分支/secrets）、Finishing and reporting（完成/失败/纠错汇报）、Tool use and delegation（任务清单/并行/子代理 brief）四组行为规范；与上游原文相比保留“先提议、用户决定后再执行”的协作约定，只对已批准范围内的普通步骤免重复确认，不可逆或对外动作仍需确认。
- **工具与 Plan Mode 保持官方原生（v1.3.0 起）**：不再覆盖 `read`/`write`/`edit`/`pwsh` 等工具描述（原 `claude-tool-shadows` 行已从预设移除，相关文件 `lib/claude-tool-shadows.js`、`lib/claude-tool-descriptions.js` 仍随包保留但不再挂载）；`tool-fs` 不再设置 `applyPatch: false`，`apply_patch` 恢复官方默认可用；Plan Mode 使用官方 0.4.1-alpha.1 新版 `plan-mode` 文案；`progress-updates` 行随官方 `ptc` 预设一并启用。
- **九段式上下文压缩（v1.2.0 重写）**：继承官方 `BasicCompactionEngine`，只替换末尾摘要指令为精简的**纯 Markdown 九段式**（Primary Request and Intent、Key Technical Concepts、Files and Code Sections、Errors and Fixes、Problem Solving、All User Messages、Pending Tasks、Work Completed、Context for Continuing Work），不再要求 `<analysis>` / `<summary>` XML 标签或粘贴大段源码，降低截断概率并节省输出 token。
  - 默认使用 Claude 九段式；`compaction-basic` 行配置 `mode: basic` 可回退官方原生摘要。
  - 宽容解析与验收：纯 Markdown 摘要原样透传（仅当输出确实以 `<analysis>`/`<summary>` 开头时才剥离旧 XML 包装），正文里用反引号提到的 `<analysis>`/`<summary>`/`</summary>` 字样不会把摘要截断；若提取结果缺节而 `rawOutput` 九段齐全，直接采用完整 `rawOutput`（v1.3.2）。兼容中英文标题及中文数字序号（一、二、…）；非空输出直接采纳（缺节仅 `logger.warn`），不再为格式差异多跑重试或重跑原生；仅真正空输出才回退原生一次。
  - 截断提示（v1.3.2）：若模型 `finish` 为 `max-tokens`/`length`，或第 9 节标题下没有正文，仅记录 `logger.warn` 提示“摘要可能被截断”；不改变采纳策略、不增加模型调用、不落盘正文。
  - 保持原始 `reasoningEffort`，不再强制降为 `low`，维持前缀缓存对齐。
  - 诊断日志默认关闭，且仅记录元数据不落盘正文；排查时设环境变量 `DSH_CLAUDE_COMPACTION_DIAG=1`（或指定文件路径）开启。
  - `quoteTokens: 8192`：保留最近对话的预算从官方默认 32,768 tokens 降到 8,192 tokens（约为默认的 1/4），以减少 `<recent-messages>` 占用；设为 `0` 可完全省略近期引用，设为更大值可保留更多。
- **未包含**：已移除的 workflow / Ralph 条目、`tool-office` 兼容探测、旧版自定义九段压缩的 `settings.yaml` 读取与 weave 模式。

### 2. 自动记忆层（vendored，MIT）

- 来源：`tachi-sheri/dsh-claude-preset-memory` v0.4.1（MIT，提交 `d937c4e5b912f314fae39ca0fbcc9d3c00da6334`）。
- `index.js`、`lib/review.js`、`lib/security.js` 逐字节保持上游原样；`lib/prompt.js`（v1.3.3 规则增补）、`lib/store.js` 与 `lib/tools.js`（v1.4.0–v2.0.0 标签/五级动态记忆扩展）是基于上游 v0.4.1 的本地修改，仍按 MIT 提供；上游 MIT 许可保存在 [`LICENSE-dsh-claude-preset-memory.txt`](LICENSE-dsh-claude-preset-memory.txt)。
- **v1.3.3 规则增补（证据边界）**：`lib/prompt.js` 的 `PROMPT_SECTION` 增加一段：只写观察到或已验证的内容，写任务史而非用户画像；只有用户明确设为默认或跨多个不同任务成立才记作通用偏好，单次要求跟随任务；区分用户原话与助手/子代理建议、事实与提议/猜测；后续更正覆盖先前说法，不夸大批准、完成或长期偏好。
- **v2.0.0 五级动态记忆（本地）**：
  - `level` 1–5：L1 永久（仅用户明确要求或确认模型提议后写入，不随时间衰减）；L2/L3 新记忆初始层（默认 3；2 = 可复用/重要决定或纠正，3 = 一般上下文/临时但有用）；L4 深层；L5 归档（不物理删除，仅用户明确忘掉时删）。
  - 表层 L1–L3 进入注入索引；深层 L4–L5 默认隐藏，仅 `search` 传 `include_deep: true` 时检索（供用户明确提起旧事时使用）。旧 `value` 5/3/1 迁移为 L1/L2/L3。
  - 队列：L2/L3/L4 各自按 `last_active` 排序，上限 12/24/40；写入使某层超限时，队尾（最久未有效使用）降一级并可级联至 L5。
  - `use` 动作：模型认为回忆出的记忆确实帮助了回答，或用户确认有用时调用；刷新 `last_active` 并把该条移到所在层队首。单纯检索命中不算。
  - 闲置衰减只在 `review` 中执行：L2 闲置超过 90 天、L3 超过 60 天、L4 超过 30 天，各降一级（每次 review 每条最多一步），结果写入 `idleDemotions` 报告；review 的触发仍为索引超预算、用户要求或模型判断需要维护。
  - `topics` 路径标签：模型按语义打 1–3 级路径（如 `工作/光学/CPO`），顶层固定 `工作`/`生活`；每条记忆最多 2 个路径；全局上限二级 10 个、三级 30 个，满额写入报错，由 review 复用/合并治理。
  - 检索：词面分数 + 标签线索加权（0.5）+ 最低分阈值（0.3）；不按 level 直接乘检索分。
  - persona 增加 `Memory recall` 主动回忆规则：先看索引线索再检索、用户原词不作检索键、共享标签只是候选、回忆内容要核验；深层仅用户明确提旧事时传 `include_deep`。
- 在 Host 根作用域注册 `memory` 工具（`index` / `list` / `read` / `use` / `write` / `search` / `review` / `delete`），并注册 `auto-memory:rules`（520）与 `auto-memory:index`（530）提示段；对所有预设生效。
- 数据目录：`~/.dsh/auto-memory/<project>/`，默认 `project: default`，索引上限 200 行 / 25 KiB。

## 兼容性

- `engines.dsh`：`^0.3.0-rc.5 || ^0.4.0-alpha.1`（覆盖 0.4.0-rc.1 与 0.4.1-alpha.1；不包含 0.5.x）。
- **v1.3.0 PTC 切换与 v1.3.2 九段压缩修复已在 DSH `0.4.1-alpha.1` 真机验证**：2026-12-30 重启后 live `Tool.listTools` 只返回 `run_code`，`tools.cua`、`apply_patch`、`memory` 可用；2026-12-31 重启后会话 `session-253a8d41…` 的 `/compact` 产出 7,242 字符九段完整摘要。1.2.1 及之前版本在 `0.4.1-alpha.1` 的 `standard`（native）模式下验证；0.3.0-rc.5 / 0.4.0-alpha.x 仍保留在声明范围内，但未逐一真机复核。

## 安装

1. 在 DSH 的「插件 → 添加插件」中填入仓库地址 `https://github.com/ccncana/dsh-claude-preset-lite`，或从 npm 安装 `dsh-claude-preset-lite`，也可下载 Release / 本地目录后添加（目录需包含 `package.json`）。
2. 如果之前安装过 `dsh-claude-preset-memory`，请先**停用旧插件**（不必卸载，方便回退）。不要同时启用两者：它们注册同 id 预设 `claude-code`、同名 `memory` 工具与同名提示段。
3. 新建会话时在预设列表选择 **Claude Code**；`memory` 工具与自动索引随插件启用。
4. 若要把已有记忆带到另一台机器，复制 `~/.dsh/auto-memory/default/` 即可。

> 本机开发环境以 `link:` 方式引用工作区目录；修改 link bundle 后，声明或运行时改动如未热重载生效，请重启 DSH 或在新会话中验证。旧会话的工具目录可能是重载前的快照。

## 验证记录（2026-12-31）

- 静态校验 `verify-claude-lite.mjs` **223 项通过**：清单/入口/导出、版本 `2.0.0`、版本范围、`MITNC-1.1` 许可声明（`LicenseRef-MITNC-1.1`）、`Gemini Helium` 致谢、patch 行、预设顺序（与 DSH 0.4.1-alpha.1 官方 `ptc` 预设逐项一致，仅 `persona` 与 `compaction` 不同）、`tool-cua`（`exposedTool: cua`）、`tool-registry-ptc`、官方 `plan-mode` 文案、`tool-fs` 恢复官方默认、6,290 字符 persona 与行为规范（含 Memory recall）、未改的 vendored 文件与 MIT 许可逐字节一致、证据边界/五级规则/标签/主动回忆规则断言、memory 工具新参数断言、tool-descriptions 与上游 v1.0.4 逐字节一致、压缩源码含截断提示检查。
- 记忆单元测试 `test-claude-memory.mjs` **28 项通过**：level/topics 写入读取、深层隐藏与 `include_deep`、标签线索命中、最低分阈值、level/topics 校验与默认值、替换保留字段、`use` 刷新 last_active、memory 工具链路、L2 超限降级、级联 L2→L4、review 闲置衰减（L2/L3/L4 各降一级且 L1 豁免）、二级标签上限。
- 压缩单元测试 `test-claude-compaction.mjs` **14 项通过**：纯 Markdown 精简九段指令、旧 XML 标签剥离与边界兼容（仅以 `<analysis>`/`<summary>` 开头时）、纯 Markdown 正文内联旧标签不截断、提取残片时采用完整 rawOutput、第 9 节空正文与 `finish=max-tokens` 仅告警不改采纳、中英文及中文数字序号校验、保留原始 `reasoningEffort`、缺节警告单次采纳、空输出回退原生、诊断默认关闭且开启时只记元数据、默认与 basic 模式挂载、加载失败报错。
- **真实日志回放（2026-12-31，会话 `session-453ee4c3…` seq 14334）**：模型原始输出为 9,595 字符完整九段；旧提取逻辑误将正文内联 `<summary>`/`</summary>` 当作包装，截成 926 字符（仅 1/9 节）。修复后回放：提取 9,595 字符、与 rawOutput 完全一致、9/9 节齐全。
- **真机验证（2026-12-31 09:16:37 重启 DSH 0.4.1-alpha.1 后，会话 `session-253a8d41…`）**：09:19:04→09:19:15 `/compact` 成功，`Compacted 62 history items (~31609 tokens)`；摘要 7,242 字符，`## 1. Primary Request and Intent` 到 `## 9. Context for Continuing Work` 九节齐全（`presentCount: 9`、`valid: true`），与 rawOutput 一致。
- **DSH `0.4.1-alpha.1` 真机验证（v1.3.0 PTC，2026-12-30）**：live `Tool.listTools` 仅返回 `run_code`；`run_code` 环境声明含 `tools.cua`、`tools.apply_patch`、`tools.memory`；`computer-use` 技能可用。
- **DSH `0.4.1-alpha.1` 真机验证（v1.2.1，2026-12-30）**：插件 bundle 加载无 `incompatible-version`；重启后 live `Tool.listTools` 出现 `cua_run_code`，`computer-use` 技能回到可用技能目录。
- **v1.2.0 重写后的九段压缩曾于 2026-12-31 00:59–01:00 失败**：第一次为上游 429 限流；第二次模型写出完整九段 9,595 字符，但被旧提取截成 926 字符残片——该缺陷已在 v1.3.2 修复并真机复测通过。更早（1.0.0–1.1.0 时期）真机记录：`session-5a03b902…`（约 84k input）九节 9/9；`session-fb558a3a…`（78k）曾截断；`session-3c33b698…` 九节完整；`session-f95ba11d…` 九节 9/9、无回退，`quoteTokens: 8192` 生效。
- **行为提示增强（v1.1.0）属于文本层**：代码风格、Git、汇报、委派四组规范需由模型按提示遵循；未做同任务 A/B 对比或量化性能数据。0.3.0-rc.5 / 0.4.0-alpha.x 未重新真机验证。
## 已知限制

- 自动记忆代码基于上游 v0.4.1；本地修改了 `lib/prompt.js`（规则）、`lib/store.js` 与 `lib/tools.js`（v1.4.0–v2.0.0 标签与五级动态记忆扩展）；`index.js`、`lib/review.js`、`lib/security.js` 保持上游原样，其 `review` 维护、凭据/注入扫描等行为与上游一致。
- 如果同时启用其他也注册裸名 `memory` 的插件，会触发 `INVALID_TOOL_COMPOSITION`。
- 模型输出达到输出上限时由官方 `BasicCompactionEngine` 抛出 `MAX_TOKENS` 错误（`compaction/end` 带 error，坏结果不会进入上下文）；插件额外的 `finish=max-tokens/length` 或第 9 节空正文检查只是 `logger.warn` 提示（v1.3.2），不改变“非空即采纳、缺节仅告警”的策略，也不增加模型调用；可疑摘要可再执行一次 `/compact` 重新生成。
- 把 `quoteTokens` 设得太低（包括 0）会让模型失去近期原文兜底，可能忘记最近的文件、错误或决定；默认取 8192 作为折中。
- v1.3.0 起预设为官方 `ptc` 模式（`run_code` 程序化调用工具），与 1.2.1 及之前的直接工具调用体验不同；`lib/claude-tool-shadows.js` 与 `lib/claude-tool-descriptions.js` 仍随包保留但不再挂载。
- 触屏、高对比/强制颜色、极窄输入区/200% 缩放、多会话并发窗口等专项矩阵未专门验证。

## 文件

- `package.json`：bundle 清单、Host 入口与公开元数据。
- `cordis.patch.yml`：预设声明与自动记忆声明。
- `index.js`、`lib/{store,tools,prompt,review,security}.js`：vendored 自动记忆层（MIT；`lib/prompt.js`、`lib/store.js`、`lib/tools.js` 有本地增补/扩展，`index.js`、`lib/review.js`、`lib/security.js` 保持上游 v0.4.1 原样）。
- `lib/claude-compaction.js`：轻量纯 Markdown 九段式压缩适配（v1.2.0 重写，v1.3.2 修复内联 XML 字样截断并加截断提示；接口来源 `dsh-claude-preset` / `dsh-claude-preset-memory`）。
- `lib/claude-tool-shadows.js`、`lib/claude-tool-descriptions.js`：Claude 工具描述 shadow（MIT，来源 `dsh-claude-preset` v1.0.4）；v1.3.0 起预设不再挂载，仅作为可选资源随包保留。
- `LICENSE`：本项目 MITNC-1.1 许可全文（含第三方 MIT 组件保留说明）。
- `LICENSE-dsh-claude-preset.txt`：`dsh-claude-preset` 上游 MIT 许可（`dsh-claude-preset contributors`）。
- `LICENSE-dsh-claude-preset-memory.txt`：自动记忆层 MIT 许可（`dsh-claude-preset-memory contributors`）。
- `README.md`、`CHANGELOG.md`：说明与更新日志。

## 许可与致谢

本项目自 **v1.2.0** 起采用 MITNC 系列许可：`1.2.0`–`1.3.0` 按 **MIT + NO CLAUDE License（MITNC-1.0，`LicenseRef-MITNC-1.0`）** 提供，自 **`1.3.1`** 起改用 **MIT + No Capture License（MITNC-1.1，`LicenseRef-MITNC-1.1`）**，见 [`LICENSE`](LICENSE)；更早的历史版本（`0.2.0`、`1.0.0`、`1.1.0`）与第三方上游组件保持原 MIT 许可不变。MITNC-1.1 仅覆盖本项目原创部分，自动记忆层与工具描述等上游 MIT 文件不受影响。

- **作者与致谢**：ccncana、DeepSeek V4.1 Flash（小 D）、**Gemini Helium**（验收旧压缩实现、主导重写 v1.2.0 轻量纯 Markdown 九段压缩与许可切换）。
- 自动记忆层 `index.js` 与 `lib/{store,tools,prompt,review,security}.js` 来自 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory) v0.4.1，**继续保持上游 MIT 许可**（`Copyright (c) 2026 dsh-claude-preset-memory contributors`）；其中 `lib/prompt.js`、`lib/store.js`、`lib/tools.js` 有本地修改（仍按上游 MIT 提供），其余三个文件逐字节未改；许可全文保存在 `LICENSE-dsh-claude-preset-memory.txt`。
- 工具描述（`lib/claude-tool-descriptions.js`）与早期 shadow / Plan Mode 适配移植自 [`killher1/dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset) v1.0.4 与 `dsh-claude-preset-memory` v0.4.1，**上游对应部分继续保持 MIT 许可**（`Copyright (c) 2026 dsh-claude-preset contributors` / `dsh-claude-preset-memory contributors`）；许可全文保存在 `LICENSE-dsh-claude-preset.txt`。v1.3.0 起预设不再挂载工具描述 shadow 与 Plan Mode 覆盖，相关文件仅随包保留。
- 官方 DSH 名称、DSH、DeepSeek、Anthropic、Claude 等商标属于各自所有者；本项目与官方无关。
