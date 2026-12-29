# dsh-claude-preset-lite

`dsh-claude-preset-lite` · **v1.1.0** · MIT

> **作者**：ccncana、DeepSeek V4.1 Flash（小 D）。版权行：`Copyright (c) 2026 the dsh-claude-preset-lite authors`。

一个自包含的 Claude 风格编码 Agent 预设插件，面向 DeepSeek Harness 0.4.x 原生工具链，整合 Claude 风格工具描述、Plan Mode 指引、九段式上下文压缩与自动记忆层。一个 bundle 同时提供 **Claude Code** 预设与 Host 级长期记忆；纯 Node ESM，没有 npm 运行时依赖。

本项目是独立的社区作品，不是 DeepSeek、DSH、Anthropic 或 Claude 官方项目，也不代表下列任何上游作者对本项目的官方背书。

## 为什么有这个项目

较早的 [`dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset)（MIT）与把它与自动记忆打包在一起的 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory)（MIT）在 DSH 0.4 开发期没有继续跟进：截至 2026-12-29 核对，两者最后更新都停在 2026-12-15（分别 v1.0.4 / v0.4.1），没有适配已移除 workflow 等变化的 0.4.x。

本项目在 DSH 0.4 上重新实现预设层，保留并整合了 `dsh-claude-preset-memory` v0.4.1 的自动记忆层，并从 `dsh-claude-preset` v1.0.4 移植了 Claude 工具描述、Plan Mode 指引与九段式压缩（均 MIT）。它是**独立发布的后继版本**，不是接管上游仓库或 npm 包名；上游的 MIT 许可与版权声明继续保留（见[许可与致谢](#许可与致谢)）。

## 包含什么

### 1. Claude Code 预设

- 预设 `id: claude-code`，显示名 **Claude Code**，`order: 5`，声明行 `preset-claude-code`。
- 以官方 DSH `0.4.0-alpha.1` 的 `standard` 预设为底，沿用官方原生文件/搜索/Shell、任务与定时、技能、目标模式、子代理委派、文档工具与插件管理工具；官方 `0.4.0-rc.1` 的 `standard` 与 alpha.1 无差异。
- **persona**：本项目自写的约 **4,985 字符**英文精简版（v1.1.0 扩充），不搬上游 24 KB 完整提示词。除工作方式与沟通规则外，包含 Code style（注释/引用）、Git（提交/分支/secrets）、Finishing and reporting（完成/失败/纠错汇报）、Tool use and delegation（任务清单/并行/子代理 brief）四组行为规范；与上游原文相比保留“先提议、用户决定后再执行”的协作约定，只对已批准范围内的普通步骤免重复确认，不可逆或对外动作仍需确认。
- **Claude 工具描述（移植自 `dsh-claude-preset` v1.0.4）**：通过 per-Agent 工具 shadow 为以下工具提供 Claude Code 风格的描述：`read`、`write`、`edit`、`bash`、`pwsh`、`todo_write`、`ask_user_question`、`subagent`、`subagent_fork`（Windows 上 `bash` 不注册）。`pwsh`/`bash` 保留官方原生描述并追加 Claude 使用指引。
  - 保留官方 `web_fetch`、`web_search`：DSH 0.4 按模型路由和凭据动态决定它们对每个 Agent 的可见性，不用自定义 shadow 覆盖其原生定义与描述。
  - 保留官方原生 `glob`、`grep`、`read_image` 等工具描述。
  - 关闭 `apply_patch`（`tool-fs` 的 `applyPatch: false`），编辑统一走 Claude 风格的 `write` / `edit`，避免两套编辑接口并存。
  - 清空被工具描述取代的 `tool:read` / `tool:write` / `tool:edit` / `tool:bash` / `tool:pwsh` 提示段；`tool:web_fetch` / `tool:web_search` 保持原生。
- **Plan Mode**：使用 Claude 风格的 Plan Mode 指引（Context、推荐方案、关键文件、复用点、Verification），仍由官方 `dsh-plan-mode` 与 `exit_plan_mode` 机制驱动。
- **九段式上下文压缩**：继承官方 `BasicCompactionEngine`，只替换摘要指令为 Claude 的九段式指令（Primary Request and Intent、Key Technical Concepts、Files and Code Sections、Errors and fixes、Problem Solving、All user messages、Pending Tasks、Work Completed、Context for Continuing Work），并剥离 `<analysis>` 草稿、只保留 `<summary>`。
  - 默认使用 Claude 九段式；`compaction-basic` 行配置 `mode: basic` 可回退官方原生摘要。
  - 增加完整性校验：模型输出缺少闭合 `</summary>` 或九节标题不全时（英文原版标题或常见中文译名均可），记录警告并自动回退官方原生摘要，不提交半截摘要。
  - 摘要请求若继承 `reasoningEffort: high/max`，改用 `low`，给九段摘要留出输出预算。
  - `quoteTokens: 8192`：保留最近对话的预算从官方默认 32,768 tokens 降到 8,192 tokens（约为默认的 1/4），以减少 `<recent-messages>` 占用；设为 `0` 可完全省略近期引用，设为更大值可保留更多。
- **未包含**：已移除的 workflow / Ralph 条目、`tool-office` 兼容探测、旧版自定义九段压缩的 `settings.yaml` 读取与 weave 模式。`@deepseek-ai/dsh-progress-updates` 仍省略（0.3/0.4-alpha 兼容考虑），简短进度播报由 persona 承担。

### 2. 自动记忆层（vendored，MIT）

- 来源：`tachi-sheri/dsh-claude-preset-memory` v0.4.1（MIT，提交 `d937c4e5b912f314fae39ca0fbcc9d3c00da6334`）。
- `index.js` 与 `lib/{store,tools,prompt,review,security}.js` 六个文件逐字节保持上游原样，未改逻辑；上游 MIT 许可保存在 [`LICENSE-dsh-claude-preset-memory.txt`](LICENSE-dsh-claude-preset-memory.txt)。
- 在 Host 根作用域注册 `memory` 工具（`index` / `list` / `read` / `write` / `search` / `review` / `delete`），并注册 `auto-memory:rules`（520）与 `auto-memory:index`（530）提示段；对所有预设生效。
- 数据目录：`~/.dsh/auto-memory/<project>/`，默认 `project: default`，索引上限 200 行 / 25 KiB。

## 兼容性

- `engines.dsh`：`^0.3.0-rc.5 || ^0.4.0-alpha.1`（覆盖 0.4.0-rc.1；不包含 0.5.x）。
- **真机验证于 DSH `0.4.0-rc.1` 桌面版**（2026-12-29）。0.3.0-rc.5 / 0.4.0-alpha.x 仍保留在声明范围内，但新增的工具 shadow、Plan Mode 文案与压缩移植主要在 rc.1 上验证，旧版本未再逐一真机复核。

## 安装

1. 在 DSH 的「插件 → 添加插件」中填入仓库地址 `https://github.com/ccncana/dsh-claude-preset-lite`，或从 npm 安装 `dsh-claude-preset-lite`，也可下载 Release / 本地目录后添加（目录需包含 `package.json`）。
2. 如果之前安装过 `dsh-claude-preset-memory`，请先**停用旧插件**（不必卸载，方便回退）。不要同时启用两者：它们注册同 id 预设 `claude-code`、同名 `memory` 工具与同名提示段。
3. 新建会话时在预设列表选择 **Claude Code**；`memory` 工具与自动索引随插件启用。
4. 若要把已有记忆带到另一台机器，复制 `~/.dsh/auto-memory/default/` 即可。

> 本机开发环境以 `link:` 方式引用工作区目录；修改 link bundle 后，声明或运行时改动如未热重载生效，请重启 DSH 或在新会话中验证。旧会话的工具目录可能是重载前的快照。

## 验证记录（2026-12-29）

- 静态校验 `verify-claude-lite.mjs` **181 项通过**：清单/入口/导出、版本范围、patch 行、预设顺序、工具描述/Plan Mode/压缩配置、`apply_patch: false`、`quoteTokens: 8192`、4,985 字符 persona 与四组新增行为规范、vendored 文件与 MIT 许可逐字节一致、tool-descriptions 与上游 v1.0.4 逐字节一致。
- 压缩单元测试 `test-claude-compaction.mjs` **9 项通过**：九段指令与提取、未闭合/缺节摘要自动回退原生、英文与中文九节标题、`reasoningEffort` 降级、默认与 basic 模式挂载、加载失败报错。
- 重启 DSH 后的真机工具列表验证（live `Tool.listTools`）：`apply_patch` 已从新会话工具列表中消失；`read`、`write`、`edit`、`pwsh`、`todo_write`、`ask_user_question`、`subagent`、`subagent_fork` 为 Claude 风格描述；`web_fetch`、`web_search`、`read_image` 保持官方原生。Plan Mode 新文案已在 1.0.0 配置并在本机重启后加载，尚未单独做 UI 交互对比。
- 九段压缩真机验证：
  - `session-fb558a3a…`（claude-code，`workbuddy/deepseek-v4.1-flash`）首次压缩曾出现模型原始输出只写到第 3 节、未闭合 `<summary>`；加入完整性校验/回退与降低 `reasoningEffort` 后，该原 provider 路由尚未单独复测。
  - `session-3c33b698…`（FAU 对话，claude-code，`workbuddy-global/kimi-k3.2-flash`）九节完整，摘要 13,715 字符；默认 `quoteTokens` 保留 126,503 字符近期对话。
  - `session-f95ba11d…`（RC5 对话，claude-code，`workbuddy-global/deepseek-v4.1-flash`）九节 9/9、无回退；checkpoint 48,426 字符，其中摘要 16,695、`<recent-messages>` 31,056、框架 675；`quoteTokens: 8192` 生效。
- **v1.1.0 的行为提示增强属于文本层**：新增的 Code style、Git、Finishing and reporting、Tool use and delegation 规范需在重启/新会话后由模型按提示遵循；尚未做同任务 A/B 对比或量化性能数据。0.3.0-rc.5 / 0.4.0-alpha.x 未重新真机验证。

## 已知限制

- 自动记忆代码仍是上游 v0.4.1 的原样 vendored；其 `review` 维护、凭据/注入扫描等行为与上游一致。
- 如果同时启用其他也注册裸名 `memory` 的插件，会触发 `INVALID_TOOL_COMPOSITION`。
- 模型输出截断属于路由/模型侧行为；插件的完整性校验只保证不提交半截 Claude 摘要，触发回退时会得到官方原生摘要而不是九段式。
- 把 `quoteTokens` 设得太低（包括 0）会让模型失去近期原文兜底，可能忘记最近的文件、错误或决定；默认取 8192 作为折中。
- 触屏、高对比/强制颜色、极窄输入区/200% 缩放、多会话并发窗口等专项矩阵未专门验证。

## 文件

- `package.json`：bundle 清单、Host 入口与公开元数据。
- `cordis.patch.yml`：预设声明与自动记忆声明。
- `index.js`、`lib/{store,tools,prompt,review,security}.js`：vendored 自动记忆层（MIT，上游原样）。
- `lib/claude-compaction.js`：Claude 九段式压缩适配（MIT，来源 `dsh-claude-preset` / `dsh-claude-preset-memory`）。
- `lib/claude-tool-shadows.js`、`lib/claude-tool-descriptions.js`：Claude 工具描述与 Plan Mode 相关 shadow（MIT，来源 `dsh-claude-preset` v1.0.4）。
- `LICENSE`：本项目 MIT 许可全文。
- `LICENSE-dsh-claude-preset.txt`：`dsh-claude-preset` 上游 MIT 许可（`dsh-claude-preset contributors`）。
- `LICENSE-dsh-claude-preset-memory.txt`：自动记忆层 MIT 许可（`dsh-claude-preset-memory contributors`）。
- `README.md`、`CHANGELOG.md`：说明与更新日志。

## 许可与致谢

本项目整体以 **MIT** 许可发布，见 [`LICENSE`](LICENSE)。

- 自动记忆层 `index.js` 与 `lib/*.js` 来自 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory) v0.4.1（MIT，`Copyright (c) 2026 dsh-claude-preset-memory contributors`），逐字节未改；许可全文保存在 `LICENSE-dsh-claude-preset-memory.txt`。
- 工具描述（`lib/claude-tool-descriptions.js` 与 shadow 逻辑）、Plan Mode 文案及九段式压缩移植自 [`killher1/dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset) v1.0.4 与 `dsh-claude-preset-memory` v0.4.1（MIT，`Copyright (c) 2026 dsh-claude-preset contributors` / `dsh-claude-preset-memory contributors`）；许可全文保存在 `LICENSE-dsh-claude-preset.txt`。
- 官方 DSH 名称、DSH、DeepSeek、Anthropic、Claude 等商标属于各自所有者；本项目与官方无关。
