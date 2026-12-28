# 更新日志 · dsh-claude-preset-lite

本项目采用语义化版本号，以 **MIT** 许可发布。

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
