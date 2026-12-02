# 可视化大屏搭建平台 MVP — PRD

> 版本 v1.2 ｜ 2026-12-02 ｜ 步骤 1 已冻结
> 单人开发，企业大屏可视化产品 MVP（支持私有化部署 + 云端演示）；前端 Vue 3 + TypeScript + Vite + Pinia + ECharts，后端 Node + Express + better-sqlite3。

---

## 项目概述

可视化大屏搭建平台 MVP：基于 Vue 3 + TypeScript + Vite + Pinia + ECharts 构建前端，配合 Node + Express + better-sqlite3 提供 REST 假接口与配置持久化。单人开发，面向企业私有化部署与云端演示，以产品标准验收。

---

## 用户故事

| # | 角色 | 故事 |
|---|---|---|
| US1 | 搭建者 | 我能在默认 1920×1080（尺寸可自定义）的画布上拖拽、缩放、调整层级和锁定组件，排出完整大屏并保存 |
| US2 | 配置者 | 我能为每个组件选择「演示数据」或「REST 接口数据」，设置刷新间隔与字段映射 |
| US3 | 演示者 | 我能随时切换预览模式，全屏查看带实时轮询效果的大屏 |
| US4 | 复现者 | 我能把整屏导出为一份 JSON，也能导入 JSON 还原大屏 |
| US5 | 评审者 | 我能用 Docker 一条命令启动前后端，打开内置示例大屏直接体验 |

---

## 功能清单（MVP）

### 画布

- 默认逻辑分辨率 1920×1080，**支持自定义**（取自 `ScreenConfig.width/height`）；画布等比缩放 `scale = min(容器宽/设计稿宽, 容器高/设计稿高)` 适配任意屏幕
- 组件 `x/y/w/h` 一律存**设计稿逻辑坐标**，与展示屏幕的物理像素无关；鼠标物理坐标经 `screenToDesign` 除以 scale 换算成逻辑坐标后再写回组件
- 拖拽移动、8 向缩放
- 网格吸附
- 层级上移 / 下移
- 锁定 / 解锁
- 删除
- 撤销 / 重做（最近 20 步快照栈）

### 组件库（20 个，全部为 ECharts 内置图表或纯 HTML/CSS，零新增依赖）

- 图表类 12：`bar`、`line`、`area`、`pie`、`doughnut`、`scatter`、`radar`、`gauge`、`funnel`、`heatmap`、`treemap`、`stackedBar`
- 信息类 8：`text`、`number`、`clock`、`table`、`progress`、`image`、`carousel`、`decor`
- 不引入 `liquid`（需 echarts-liquidfill 插件）、`map`（需注册 GeoJSON）、`iframe`（跨域与安全问题）

### 样式配置

- 通用项：背景色、边框色 / 宽、圆角、透明度、字体色 / 字号 / 粗细 / 对齐
- 图表类透传 ECharts option 子集
- 组件私有扩展字段

### 数据配置

- `demo`：内置数据集（`sales_rank_top10`、`sales_trend`、`kpi_overview`）或粘贴 JSON
- `rest`：相对路径 URL + 刷新间隔 + 字段映射（`fieldMap`），按间隔轮询
- dataAdapter 统一返回 `AdapterResult = { normalized, raw }`。图表类 12 个组件消费 `normalized`；信息类 8 个组件消费 `raw`（例如 text 读 `raw.content`）。示例 JSON 中 text 的 `{ content: "销售运营驾驶舱" }` 因此有合法数据形状
- 所有 rest 请求一律使用相对路径（如 `/api/mock/sales-trend`），禁止写死 `localhost:3001`
- `headers` 仅演示用，导出 JSON 前必须清空敏感头
- 预置数据集结构：

```json
{
  "sales_rank_top10": {
    "data": { "items": [{ "name": "华东", "value": 980 }, { "name": "华南", "value": 860 }] }
  },
  "sales_trend": {
    "data": { "items": [{ "month": "1月", "amount": 120 }, { "month": "2月", "amount": 156 }] }
  },
  "kpi_overview": {
    "data": { "items": [{ "label": "营收", "value": 1234 }] }
  }
}
```

### 后端接口（固定 7 个）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/screens` | 大屏列表 |
| GET | `/api/screens/:id` | 大屏详情 |
| POST | `/api/screens` | upsert（新建或覆盖） |
| DELETE | `/api/screens/:id` | 删除大屏 |
| GET | `/api/mock/sales-trend` | 模拟销售趋势数据 |
| GET | `/api/mock/sales-rank` | 模拟销售排名数据 |
| GET | `/api/mock/kpi` | 模拟 KPI 数据 |

### Mock 返回结构（写死）

- `/api/mock/sales-trend` → `{ "data": { "items": [{ "month": "1月", "amount": 120 }] } }`
- `/api/mock/sales-rank` → `{ "data": { "items": [{ "name": "A", "value": 98 }] } }`
- `/api/mock/kpi` → `{ "data": { "items": [{ "label": "营收", "value": 1234 }] } }`

### 导入导出

- 整屏 JSON 导出与上传导入
- 导入时做轻量运行时校验（不引入 zod）：手动检查 `id`/`name`/`width`/`height` 存在、`widgets` 为数组、每个 widget 具备 `type`/`x`/`y`/`w`/`h` 且 `dataConfig.mode` 为 `demo` 或 `rest`
- 校验失败给出明确提示，且不写入 store

### 预览

- 编辑 / 预览双模式切换
- 预览态自动轮询 REST 数据

### Docker

- 前端静态构建 + 后端 Node 服务，一条命令启动

---

## 明确不做

- 多租户、登录 / 注册、权限、计费
- WebSocket / SSE 实时推送（仅轮询）
- 数据库直连、SQL 编辑器、BI 数据源
- 自定义组件插件开发、代码级扩展、脚本沙箱
- 多人协作、版本历史、评论
- 移动端 / 响应式适配（仅桌面 + 大屏）
- AI 生成图表、国际化、复杂动画时间轴

---

## 验收标准

- **AC1** 新建大屏默认 1920×1080 且尺寸可自定义；画布按 `min(容器宽/设计稿宽, 容器高/设计稿高)` 等比缩放，任意窗口与自定义尺寸下均不变形、无滚动条
- **AC2** 从组件库拖入 20 种组件均可正常渲染，拖拽 / 缩放 / 层级 / 锁定操作生效
- **AC3** 任意组件可切换 demo 与 rest 数据源，字段映射后图表 / 信息正确绑定
- **AC4** rest 组件按 `refreshInterval` 自动轮询，修改间隔即时生效，`interval=0` 表示不刷新
- **AC5** 保存后刷新页面可从后端恢复完整配置；导出 JSON 再导入后配置一致
- **AC6** 预览模式全屏展示，数据更新无需手动刷新
- **AC7** `docker compose up` 后前端可访问，后端 `/api/screens` 与 `/api/mock/*` 正常返回
- **AC8** 非法 JSON 导入被拦截并给出明确提示，不写入 store、不产生脏数据

---

## 附录：示例整屏配置

```json
{
  "id": "scr_20261202_001",
  "name": "销售运营驾驶舱",
  "width": 1920,
  "height": 1080,
  "background": {
    "color": "#0b1a3a",
    "size": "cover"
  },
  "theme": "dark",
  "widgets": [
    {
      "id": "w_title_001",
      "type": "text",
      "x": 0,
      "y": 0,
      "w": 1920,
      "h": 80,
      "z": 1,
      "styleConfig": {
        "backgroundColor": "transparent",
        "color": "#ffffff",
        "fontSize": 36
      },
      "dataConfig": {
        "mode": "demo",
        "source": "json",
        "json": { "content": "销售运营驾驶舱" }
      },
      "locked": true
    },
    {
      "id": "w_bar_001",
      "type": "bar",
      "x": 40,
      "y": 120,
      "w": 900,
      "h": 420,
      "z": 2,
      "styleConfig": {
        "backgroundColor": "rgba(11,26,58,0.6)",
        "borderColor": "#1e4b8f",
        "borderWidth": 1,
        "borderRadius": 8,
        "echarts": {
          "grid": { "left": 48, "right": 24, "top": 40, "bottom": 40 },
          "series": [{ "type": "bar", "itemStyle": { "color": "#2ea7ff" } }]
        }
      },
      "dataConfig": {
        "mode": "demo",
        "source": "builtin",
        "builtinKey": "sales_rank_top10"
      },
      "locked": false
    },
    {
      "id": "w_line_001",
      "type": "line",
      "x": 980,
      "y": 120,
      "w": 900,
      "h": 420,
      "z": 2,
      "styleConfig": {
        "backgroundColor": "rgba(11,26,58,0.6)",
        "borderRadius": 8,
        "echarts": {
          "xAxis": { "type": "category" },
          "yAxis": { "type": "value" }
        }
      },
      "dataConfig": {
        "mode": "rest",
        "url": "/api/mock/sales-trend",
        "method": "GET",
        "refreshInterval": 30,
        "fieldMap": {
          "category": "data.items[].month",
          "value": "data.items[].amount",
          "unit": "万元"
        }
      },
      "locked": false
    }
  ]
}
```
