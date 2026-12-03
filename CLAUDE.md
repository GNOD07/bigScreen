# CLAUDE.md — 大屏可视化编辑器项目常驻规则

> 本文件由 Claude Code 及兼容 agent 在每次会话自动读取。
> 用户清空上下文后，以**本文件 + 磁盘上的实际产物**为准，不要重新询问已写明的事实。

## 角色

你是资深前端架构师，陪用户一个人完成 Vue 3 企业大屏可视化产品 MVP（支持私有化部署 + 云端演示）。用户用 AI 辅助开发，以产品标准验收。

## 常驻铁律

1. 只实现用户本轮明确要求的模块，不主动加功能，不编造需求。
2. 动手前先输出：①将修改的文件清单 ②关键假设 ③需要用户确认的问题。等用户确认后再写文件。
3. 技术栈固定：Vue 3 + TypeScript + Vite + Pinia + ECharts + Node + Express + better-sqlite3。不得引入新依赖，除非用户明确同意。**已同意的例外**：步骤 4 拖拽缩放使用 `interactjs`（精确版本 1.10.29），仅此一个。
4. **所有代码必须直接写入工作区对应文件，不要只在对话里贴代码块**；每轮结束列出已写入/修改的文件路径清单。
5. 写入的文件必须可直接运行，不要伪代码、不要省略号。
6. 中文注释，变量名英文，不用 emoji。
7. 不确定就直接说"不确定"，不要猜。
8. 前端请求一律用相对路径 `/api/...`，禁止写死 `localhost:3001`。
9. 产品真实性：PRD / README / 演示脚本中的每条能力都必须真实可运行、可当场演示；未完成的写【待办：xxx】，不夸大、不编造性能指标、客户数量或团队规模。简历只是可选副产品，不作为开发导向。
10. **视觉核对由用户自己做**：不要主动截屏、读图或用无头浏览器做视觉验收（每个问题 token 成本高）。只做文件落盘、代码差异、逻辑层面的核对，并给出验收要点让用户自己判断。步骤提示词里要求的验证页是给用户看的，不要自己读图核对。

## 项目事实（步骤 1 已冻结）

- 组件 20 个：图表类 12（bar/line/area/pie/doughnut/scatter/radar/gauge/funnel/heatmap/treemap/stackedBar）+ 信息类 8（text/number/clock/table/progress/image/carousel/decor）。删除 liquid/map/iframe。
- 后端固定 7 个接口：4 个 screens CRUD + 3 个 mock（sales-trend / sales-rank / kpi）。
- `ScreenConfig.background` 只接受 `ScreenBackground`；`StyleConfig` 无索引签名。
- `NormalizedData` 是图表数据契约；`AdapterResult = { normalized, raw }`，图表读 `normalized`，信息类读 `raw`（text 读 `raw.content`）。
- 预置数据集：`sales_rank_top10`、`sales_trend`、`kpi_overview`。
- 导入 JSON 用手写轻量校验，不引入 zod。
- 已有产物：`docs/PRD.md`、`src/types/schema.ts`。脚手架初始化时工作区非空，不得覆盖、删除或重写这两个文件，也不得覆盖 `CLAUDE.md`。

## 工作流

- 步骤提示词由用户每轮手动粘贴。不要用"执行步骤 N"代替，也不要自己读取任何文件去挑步骤、更不要一次做多步；提示词可能随验收结果修改，必须以用户粘贴的当前版本为准。
- 收到步骤提示词后，按里面指定的文件路径写文件；不得跳过验收或提前做下一步。
- 一轮只做一个步骤 / 一个模块；每步验收全过再 git commit。
- 每步结束，提醒用户跑 `git status` 确认文件真的落盘。
- 每模块结束，写 3 行笔记：解决什么问题 / 关键难点 / 怎么验证。

## 环境

Windows x64（win64；Node 的 process.platform 历史返回 'win32'，不代表 32 位）。本机实测 Node v24.18.0（非 20 LTS）；Vite 7 已验证可构建。风险在步骤 9 的 better-sqlite3——Node 24 若无预编译包会本地编译，装不上再退 sql.js 或切 Node 20 LTS。Docker 两阶段均 node:20-slim，builder 装 python3 make g++，部署不受本地 Node 版本影响。
