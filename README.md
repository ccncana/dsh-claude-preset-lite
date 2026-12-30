# dsh-claude-preset-lite

`dsh-claude-preset-lite` · **v1.3.0** · MITNC-1.1（`LicenseRef-MITNC-1.1`；第三方上游保留 MIT）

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
  - 宽容解析与验收：兼容中英文标题及中文数字序号（一、二、…），仍可剥离旧的 `<analysis>`/`<summary>` 标签（含未闭合 `<analysis>` 与正文内嵌 `</summary>` 边界）；非空输出直接采纳（缺节仅记录警告），不再为格式差异多跑重试或重跑原生；仅真正空输出才回退原生一次。
  - 保持原始 `reasoningEffort`，不再强制降为 `low`，维持前缀缓存对齐。
  - 诊断日志默认关闭，且仅记录元数据不落盘正文；排查时设环境变量 `DSH_CLAUDE_COMPACTION_DIAG=1`（或指定文件路径）开启。
  - `quoteTokens: 8192`：保留最近对话的预算从官方默认 32,768 tokens 降到 8,192 tokens（约为默认的 1/4），以减少 `<recent-messages>` 占用；设为 `0` 可完全省略近期引用，设为更大值可保留更多。
- **未包含**：已移除的 workflow / Ralph 条目、`tool-office` 兼容探测、旧版自定义九段压缩的 `settings.yaml` 读取与 weave 模式。

### 2. 自动记忆层（vendored，MIT）

- 来源：`tachi-sheri/dsh-claude-preset-memory` v0.4.1（MIT，提交 `d937c4e5b912f314fae39ca0fbcc9d3c00da6334`）。
- `index.js` 与 `lib/{store,tools,prompt,review,security}.js` 六个文件逐字节保持上游原样，未改逻辑；上游 MIT 许可保存在 [`LICENSE-dsh-claude-preset-memory.txt`](LICENSE-dsh-claude-preset-memory.txt)。
- 在 Host 根作用域注册 `memory` 工具（`index` / `list` / `read` / `write` / `search` / `review` / `delete`），并注册 `auto-memory:rules`（520）与 `auto-memory:index`（530）提示段；对所有预设生效。
- 数据目录：`~/.dsh/auto-memory/<project>/`，默认 `project: default`，索引上限 200 行 / 25 KiB。

## 兼容性

- `engines.dsh`：`^0.3.0-rc.5 || ^0.4.0-alpha.1`（覆盖 0.4.0-rc.1 与 0.4.1-alpha.1；不包含 0.5.x）。
- **v1.3.0 基于 DSH `0.4.1-alpha.1` 官方 `ptc` 预设构建**（`tool-registry-ptc`，`tool-cua` `exposedTool: cua`）；PTC 切换待重启 DSH 后在真机上验证。1.2.1 及之前版本在 `0.4.1-alpha.1` 的 `standard`（native）模式下验证；0.3.0-rc.5 / 0.4.0-alpha.x 仍保留在声明范围内，但未逐一真机复核。

## 安装

1. 在 DSH 的「插件 → 添加插件」中填入仓库地址 `https://github.com/ccncana/dsh-claude-preset-lite`，或从 npm 安装 `dsh-claude-preset-lite`，也可下载 Release / 本地目录后添加（目录需包含 `package.json`）。
2. 如果之前安装过 `dsh-claude-preset-memory`，请先**停用旧插件**（不必卸载，方便回退）。不要同时启用两者：它们注册同 id 预设 `claude-code`、同名 `memory` 工具与同名提示段。
3. 新建会话时在预设列表选择 **Claude Code**；`memory` 工具与自动索引随插件启用。
4. 若要把已有记忆带到另一台机器，复制 `~/.dsh/auto-memory/default/` 即可。

> 本机开发环境以 `link:` 方式引用工作区目录；修改 link bundle 后，声明或运行时改动如未热重载生效，请重启 DSH 或在新会话中验证。旧会话的工具目录可能是重载前的快照。

## 验证记录（2026-12-30）

- 静态校验 `verify-claude-lite.mjs` **191 项通过**：清单/入口/导出、版本范围、`MITNC-1.0` 许可声明（v1.3.0 提交时；后于 2026-12-30 升级为 `MITNC-1.1`，校验脚本位于仓库外的 `_scratch-effort-skin`，未随包发布）、`Gemini Helium` 致谢、patch 行、预设顺序（与 DSH 0.4.1-alpha.1 官方 `ptc` 预设逐项一致，仅 `persona` 与 `compaction` 不同）、`tool-cua`（`exposedTool: cua`）、`tool-registry-ptc`、官方 `plan-mode` 文案、`tool-fs` 恢复官方默认、4,985 字符 persona 与四组行为规范、vendored 文件与 MIT 许可逐字节一致、tool-descriptions 与上游 v1.0.4 逐字节一致。
- 压缩单元测试 `test-claude-compaction.mjs` **11 项通过**：纯 Markdown 精简九段指令、旧 XML 标签剥离与边界兼容、中英文及中文数字序号校验、保留原始 `reasoningEffort`、缺节警告单次采纳、空输出回退原生、诊断默认关闭且开启时只记元数据、默认与 basic 模式挂载、加载失败报错。
- **DSH `0.4.1-alpha.1` 真机验证（v1.2.1，2026-12-30）**：插件 bundle 加载无 `incompatible-version`；重启后 live `Tool.listTools` 出现 `cua_run_code`，`apply_patch` 仍不在工具列表，`memory`、`read`、`edit`、`pwsh`、`todo_write`、`subagent_fork`、`web_fetch` 等均在，`computer-use` 技能回到可用技能目录。
- **v1.3.0（PTC 切换）尚待重启 DSH 后真机验证**：确认 `claude-code` 预设正常加载、模型工具列表为 PTC 入口（`run_code`）、`tools.cua` 可用、`apply_patch` 恢复、九段压缩与自动记忆仍正常。
- **v1.2.0 重写后的九段压缩尚待重启后真机复测**；以下为 1.0.0–1.1.0 时期的真机验证记录：
  - `session-5a03b902…`（`workbuddy/deepseek-v4.1-flash`，约 84k input）：诊断日志确认九节 9/9 完整通过、无回退；`session-fb558a3a…`（78k）曾截断，`453ee4c3`（C#5/C#6/C#7）与 `9885c1f9` 曾回退成原生摘要（当时无诊断日志）。
  - `session-3c33b698…`（FAU 对话，claude-code，`workbuddy-global/kimi-k3.2-flash`）九节完整；`session-f95ba11d…`（RC5 对话，claude-code，`workbuddy-global/deepseek-v4.1-flash`）九节 9/9、无回退，`quoteTokens: 8192` 生效。
- **v1.1.0 的行为提示增强属于文本层**：新增的 Code style、Git、Finishing and reporting、Tool use and delegation 规范需在重启/新会话后由模型按提示遵循；尚未做同任务 A/B 对比或量化性能数据。0.3.0-rc.5 / 0.4.0-alpha.x 未重新真机验证。

## 已知限制

- 自动记忆代码仍是上游 v0.4.1 的原样 vendored；其 `review` 维护、凭据/注入扫描等行为与上游一致。
- 如果同时启用其他也注册裸名 `memory` 的插件，会触发 `INVALID_TOOL_COMPOSITION`。
- 模型输出截断属于路由/模型侧行为；插件的完整性校验只保证不提交半截 Claude 摘要，触发回退时会得到官方原生摘要而不是九段式。
- 把 `quoteTokens` 设得太低（包括 0）会让模型失去近期原文兜底，可能忘记最近的文件、错误或决定；默认取 8192 作为折中。
- v1.3.0 起预设为官方 `ptc` 模式（`run_code` 程序化调用工具），与 1.2.1 及之前的直接工具调用体验不同；`lib/claude-tool-shadows.js` 与 `lib/claude-tool-descriptions.js` 仍随包保留但不再挂载。
- 触屏、高对比/强制颜色、极窄输入区/200% 缩放、多会话并发窗口等专项矩阵未专门验证。

## 文件

- `package.json`：bundle 清单、Host 入口与公开元数据。
- `cordis.patch.yml`：预设声明与自动记忆声明。
- `index.js`、`lib/{store,tools,prompt,review,security}.js`：vendored 自动记忆层（MIT，上游原样）。
- `lib/claude-compaction.js`：轻量纯 Markdown 九段式压缩适配（v1.2.0 重写；接口来源 `dsh-claude-preset` / `dsh-claude-preset-memory`）。
- `lib/claude-tool-shadows.js`、`lib/claude-tool-descriptions.js`：Claude 工具描述 shadow（MIT，来源 `dsh-claude-preset` v1.0.4）；v1.3.0 起预设不再挂载，仅作为可选资源随包保留。
- `LICENSE`：本项目 MITNC-1.1 许可全文（含第三方 MIT 组件保留说明）。
- `LICENSE-dsh-claude-preset.txt`：`dsh-claude-preset` 上游 MIT 许可（`dsh-claude-preset contributors`）。
- `LICENSE-dsh-claude-preset-memory.txt`：自动记忆层 MIT 许可（`dsh-claude-preset-memory contributors`）。
- `README.md`、`CHANGELOG.md`：说明与更新日志。

## 许可与致谢

本项目自 **v1.2.0** 起采用 MITNC 系列许可：`1.2.0`–`1.3.0` 已发布内容按 **MIT + NO CLAUDE License（MITNC-1.0，`LicenseRef-MITNC-1.0`）** 提供，2026-12-30 起仓库改用 **MIT + No Capture License（MITNC-1.1，`LicenseRef-MITNC-1.1`）**，见 [`LICENSE`](LICENSE)；更早的历史版本（`0.2.0`、`1.0.0`、`1.1.0`）与第三方上游组件保持原 MIT 许可不变。MITNC-1.1 仅覆盖本项目原创部分，自动记忆层与工具描述等上游 MIT 文件不受影响。

- **作者与致谢**：ccncana、DeepSeek V4.1 Flash（小 D）、**Gemini Helium**（验收旧压缩实现、主导重写 v1.2.0 轻量纯 Markdown 九段压缩与许可切换）。
- 自动记忆层 `index.js` 与 `lib/{store,tools,prompt,review,security}.js` 来自 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory) v0.4.1，**继续保持上游 MIT 许可**（`Copyright (c) 2026 dsh-claude-preset-memory contributors`），逐字节未改；许可全文保存在 `LICENSE-dsh-claude-preset-memory.txt`。
- 工具描述（`lib/claude-tool-descriptions.js`）与早期 shadow / Plan Mode 适配移植自 [`killher1/dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset) v1.0.4 与 `dsh-claude-preset-memory` v0.4.1，**上游对应部分继续保持 MIT 许可**（`Copyright (c) 2026 dsh-claude-preset contributors` / `dsh-claude-preset-memory contributors`）；许可全文保存在 `LICENSE-dsh-claude-preset.txt`。v1.3.0 起预设不再挂载工具描述 shadow 与 Plan Mode 覆盖，相关文件仅随包保留。
- 官方 DSH 名称、DSH、DeepSeek、Anthropic、Claude 等商标属于各自所有者；本项目与官方无关。
