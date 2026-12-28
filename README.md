# dsh-claude-preset-lite

`dsh-claude-preset-lite` · **v0.2.0** · MIT

> **作者**：ccncana、DeepSeek V4.1 Flash（小 D）。版权行：`Copyright (c) 2026 the dsh-claude-preset-lite authors`。

一个自包含的 Claude 风格编码 Agent 预设插件，面向 DeepSeek Harness 0.4.x 的原生工具链重写，并整合了自动记忆层。一个 bundle 同时提供 **Claude Code** 预设与 Host 级长期记忆；纯 Node ESM，没有 npm 运行时依赖。

本项目是独立的社区作品，不是 DeepSeek、DSH、Anthropic 或 Claude 官方项目，也不代表下列任何上游作者对本项目的官方背书。

## 为什么有这个项目

较早的 [`dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset)（MIT）与把它与自动记忆打包在一起的 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory)（MIT）在 DSH 0.4 开发期没有继续跟进：截至 2026-12-28 核对，两者最后更新都停在 2026-12-15（分别 v1.0.4 / v0.4.1），没有适配已移除 workflow 等变化的 0.4.x。

本项目在 DSH 0.4 上重新实现了预设层，并保留、整合了 `dsh-claude-preset-memory` v0.4.1 的自动记忆层。它是**独立发布的后继版本**，不是接管上游仓库或 npm 包名；上游的 MIT 许可与版权声明继续保留（见[许可与致谢](#许可与致谢)）。

## 包含什么

### 1. Claude Code 预设（独立重写）

- 预设 `id: claude-code`，显示名 **Claude Code**，`order: 5`，声明行 `preset-claude-code`。沿用旧预设 id，已有会话不需要改选预设。
- 以官方 DSH `0.4.0-alpha.1` 的 `standard` 预设为底，逐项沿用官方原生工具与机制：文件/搜索/Shell、任务与定时、技能、目标模式、Plan Mode、官方 `compaction-basic` 压缩链、子代理委派、文档工具、插件管理工具等。只替换 persona，不覆写工具描述、不清空 `tool:*` 提示段、不使用自定义压缩子类。
- persona 是一段自写的约 1,992 字符英文精简版，保留 Claude Code 风格里真正影响协作方式的要点：先读代码再改、小步可逆、探索问题先建议后动手、长任务简短报进度、谨慎对待破坏性/对外动作、不把网页或粘贴内容当指令、如实汇报验证结果、跟随用户语言、不滥用 emoji。
- 不包含已移除的 workflow / Ralph 条目，也不含旧版的对 11 个工具描述的运行时改写、九段式压缩子类与 `tool-office` 兼容探测。

### 2. 自动记忆层（vendored，MIT）

- 来源：`tachi-sheri/dsh-claude-preset-memory` v0.4.1（MIT，提交 `d937c4e5b912f314fae39ca0fbcc9d3c00da6334`）。
- `index.js` 与 `lib/{store,tools,prompt,review,security}.js` 六个文件逐字节保持上游原样，未改逻辑；上游 MIT 许可原文保存在 [`LICENSE-dsh-claude-preset-memory.txt`](LICENSE-dsh-claude-preset-memory.txt)。
- 在 Host 根作用域注册 `memory` 工具：`index` / `list` / `read` / `write` / `search` / `review` / `delete`；并注册两个系统提示段：`auto-memory:rules`（排序 520）与 `auto-memory:index`（排序 530，动态读取索引）。它对**所有预设的会话生效**，不依赖是否选择 Claude Code。
- 数据目录：`~/.dsh/auto-memory/<project>/`，默认 `project: default`，索引 `MEMORY.md`，每个主题一个 `.md` 文件，`.stats.json` 保存读取统计。索引上限 200 行 / 25 KiB。现有记忆文件可直接复用，无需迁移。

## 兼容性

- `engines.dsh`：`^0.3.0-rc.5 || ^0.4.0-alpha.1`（覆盖 0.3.0-rc.5 及之后的 0.3.x，以及从 `0.4.0-alpha.1` 起的 0.4.x 预发布与正式版；不包含 0.5.x）。
- **已核对官方 `0.4.0-rc.1`（2026-12-28，源码级）**：semver 7.7.4 实测上述范围接受 `0.4.0-rc.1`；官方 `standard.patch.yml` 在 rc.1 与 alpha.1 无差异；`@deepseek-ai/dsh-tools` 仍导出 `defineTool`，`systemPrompt.section()` 仍存在。官方 rc.1 的插件版本门禁使用 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`。
- **已做的真机验证**：开发机 DSH `0.4.0-alpha.1` 上本 bundle 已安装并启用，`preset-claude-code` 与 `auto-memory` 两行均为 `active`；`memory index` 读取与 `memory write` 写入实际调用成功。更早的 `0.3.0-rc.5` 环境也验证过挂载。
- **尚未完成**：新建会话选择 Claude Code 后的完整端到端烟测（真实对话、工具调用、Plan Mode、压缩、记忆召回的完整流程）；`0.4.0-rc.1` 桌面真机上的 UI 交互验证。因此 0.2.0 定位为早期公开版，欢迎试用后在 [Issues](https://github.com/ccncana/dsh-claude-preset-lite/issues) 反馈。

### 省略项说明

唯一主动省略的官方行是 `@deepseek-ai/dsh-progress-updates`：在测试的 `0.4.0-alpha.1` 环境中没有可用的配套版本，故未挂载，简短进度播报由 persona 承担；`0.4.0-rc.1` 起官方已提供该包，后续版本可再评估恢复。

## 安装

1. 在 DSH 的「插件 → 添加插件」中填入仓库地址 `https://github.com/ccncana/dsh-claude-preset-lite`，或下载 Release／本地目录后添加该目录（目录需包含 `package.json`）。
2. 如果之前安装过 `dsh-claude-preset-memory`，请先**停用旧插件**（不必卸载，方便回退）。不要同时启用两者：它们注册同 id 预设 `claude-code`、同名 `memory` 工具与同名提示段，会在同作用域产生重复定义。
3. 新建会话时在预设列表选择 **Claude Code**；`memory` 工具与自动索引随插件启用。
4. 若要把已有记忆带到另一台机器，复制 `~/.dsh/auto-memory/default/` 即可。

> 本机开发环境以 `link:` 方式引用工作区目录；从 GitHub 安装使用公开仓库版本。修改本地 bundle 文件后，如 DSH 未读取新声明，可在插件管理中停用再启用一次本 bundle 以重载。

## 已知限制

- 尚未完成完整真机烟测（见上）；rc.1 的结论来自发布源码核对，不是 rc.1 真机 UI 验证。
- 自动记忆与官方 DSH 没有硬冲突：官方 `0.4.0-alpha.1` / rc.1 没有内置裸名 `memory` 工具或同名提示段，官方只提供默认关闭的第三方记忆 MCP 参考配置（工具名带 `mcp__…` 前缀）。它与 `AGENTS.md`、会话历史互补；索引会占用少量上下文。若同时启用其他也注册裸名 `memory` 的插件，会触发 `INVALID_TOOL_COMPOSITION`。
- 自动记忆代码是上游 v0.4.1 的原样 vendored（MIT），本轮没有重写其内部逻辑；它的 `review` 维护、凭据/注入扫描等行为与上游一致。
- 本地原型阶段跳过的触屏、高对比/强制颜色、极窄输入区/200% 缩放、多会话并发窗口、热重载等专项矩阵仍属已知限制。

## 验证记录（2026-12-28）

- 静态校验 `verify-claude-lite.mjs` 通过（发布前重新运行，检查项 131 项）：清单/入口/导出、`engines.dsh` 范围、两个 patch 行、预设 id/名称/排序/persona、与官方 `standard` 逐项对比、不含已移除包引用，以及 vendored 六个文件与上游及 MIT 许可逐字节一致。
- 本机 DSH `0.4.0-alpha.1` 的 `plugin_manager` 中 `include:preset-claude-code` 与 `include:auto-memory` 均 `enabled: true`、`fiberPhase: active`。
- `memory index` 与 `memory write` 实际调用成功；整合切换前已把当时 `~/.dsh/auto-memory/default/` 的 9 个文件备份到工作区并核对哈希一致。
- 尚未完成：完整对话烟测、Plan Mode、压缩、记忆召回的端到端验证（见[兼容性](#兼容性)）。

## 文件

- `package.json`：bundle 清单、Host 入口、公开元数据与 DSH 版本范围。
- `cordis.patch.yml`：两个声明，分别插入 `preset-claude-code` 与 `auto-memory`。
- `index.js`、`lib/*.js`：vendored 自动记忆层（MIT，上游原样）。
- `LICENSE`：本项目 MIT 许可全文。
- `LICENSE-dsh-claude-preset-memory.txt`：自动记忆层的 MIT 许可全文。
- `README.md`、`CHANGELOG.md`：说明与更新日志。

## 许可与致谢

本项目整体以 **MIT** 许可发布，见 [`LICENSE`](LICENSE)。

- 自动记忆层 `index.js` 与 `lib/*.js` 来自 [`dsh-claude-preset-memory`](https://github.com/tachi-sheri/dsh-claude-preset-memory) v0.4.1（MIT，`Copyright (c) 2026 dsh-claude-preset-memory contributors`），逐字节未改；其 MIT 全文同时保存在 `LICENSE-dsh-claude-preset-memory.txt`。
- 感谢 [`killher1/dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset)（MIT）在此前做出的 Claude Code 风格预设探索，以及 `tachi-sheri` 对自动记忆层的实现与 MIT 开放。本包的预设层是对官方 DSH `0.4.0-alpha.1` `standard` 的独立重写（自写 persona），**不包含** `killher1/dsh-claude-preset` 的提示词、工具描述改写或压缩实现。
- 官方 DSH 名称、DSH、DeepSeek、Anthropic、Claude 等商标属于各自所有者；本项目与官方无关。
