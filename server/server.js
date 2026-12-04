/**
 * 大屏可视化编辑器最小后端。
 * 职责：
 * 1. screens 表 CRUD（整屏配置的保存 / 读取 / 删除）；
 * 2. 3 个固定 mock 接口，供编辑器接入 rest 数据源；
 * 3. 托管前端构建产物 dist（生产单进程部署）。
 *
 * 启动：cd server && npm install && npm start
 * 默认端口 3001，可用环境变量 PORT 覆盖。
 */
const fs = require('node:fs')
const path = require('node:path')
const express = require('express')
const Database = require('better-sqlite3')

const app = express()
const PORT = Number(process.env.PORT) || 3001

// ---------------------------------------------------------------------------
// 数据库初始化
// ---------------------------------------------------------------------------

// 数据库文件与 server.js 同级，首次启动自动创建
const dbFile = path.join(__dirname, 'screens.sqlite')
const db = new Database(dbFile)

// schema.sql 内是固定建表语句（CREATE TABLE IF NOT EXISTS），不含任何用户输入，
// 因此这里用 db.exec 直接整段执行是安全的，不涉及参数化问题。
// 真正接收用户输入的增删改查都会在下方用 prepare + ? 参数化。
const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
db.exec(schemaSql)

// ---------------------------------------------------------------------------
// SQL 参数化说明（所有用户输入都走绑定参数）
// ---------------------------------------------------------------------------
// 下面每条 SQL 都用 ? 占位符，再通过 .get(id) / .run(id, ...) 绑定真实值。
// 原因：
// 1. 防止 SQL 注入：id、name、config_json 等来自 HTTP 请求，若用字符串拼接，
//    攻击者可构造 "'; DROP TABLE screens; --" 之类的值改变 SQL 语义；
//    参数化后这些内容只会被当作纯数据，不会被当作 SQL 代码执行。
// 2. 避免引号与转义错误：配置 JSON 里常有单/双引号、换行，手写拼接极易出错。
// 3. 类型由驱动负责：数字、字符串、null 按 SQLite 规则安全绑定。
// 4. 预编译复用：prepare 只编译一次，执行时只传数据，性能更好。
// ---------------------------------------------------------------------------

// 列表查询不接收用户输入，同样保持 prepare 结构，后续加筛选条件时沿用 ? 绑定。
const listScreens = db.prepare(
  'SELECT id, name, updated_at AS updatedAt FROM screens ORDER BY updated_at DESC'
)

// WHERE id = ?：路由参数 id 通过 .get(req.params.id) 绑定，
// 即使 id 是 "x' OR '1'='1" 也只会被当作一个普通字符串去匹配主键。
const getScreenById = db.prepare(
  'SELECT id, name, config_json, updated_at AS updatedAt FROM screens WHERE id = ?'
)

// INSERT 的 4 个 ? 依次绑定 id / name / config_json / updated_at；
// 冲突时更新同样使用 excluded 列（SQLite 已安全处理的值），不做字符串拼接。
// 因此 config_json 里无论包含什么引号、分号或 SQL 关键字，都不会改变语句结构。
const upsertScreen = db.prepare(`
  INSERT INTO screens (id, name, config_json, updated_at)
  VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    config_json = excluded.config_json,
    updated_at = excluded.updated_at
`)

// DELETE 只绑定一个 ?：请求里的 id 只作为数据参与匹配，无法注入额外语句。
const deleteScreen = db.prepare('DELETE FROM screens WHERE id = ?')

// ---------------------------------------------------------------------------
// 通用中间件
// ---------------------------------------------------------------------------

// 允许本地跨域：不启用登录/凭证，使用 * 即可；生产若需收紧可改为白名单。
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  next()
})

// 解析 JSON 请求体；限制 2MB，避免超大配置占满内存
app.use(express.json({ limit: '2mb' }))

/** 判断是否为普通对象（用于校验请求体 / 已存配置） */
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// ---------------------------------------------------------------------------
// screens CRUD
// ---------------------------------------------------------------------------

// 大屏列表：只返回元信息，不返回整份 config_json，避免列表过重
app.get('/api/screens', (req, res) => {
  const rows = listScreens.all()
  res.json({ items: rows })
})

// 大屏详情：返回保存时的 ScreenConfig（展开 config_json），并覆盖数据库中的权威元信息
app.get('/api/screens/:id', (req, res) => {
  // req.params.id 只作为 ? 的绑定值传入，绝不拼进 SQL
  const row = getScreenById.get(req.params.id)
  if (!row) {
    res.status(404).json({ error: 'screen not found' })
    return
  }

  try {
    const config = JSON.parse(row.config_json)
    const payload = isPlainObject(config) ? config : {}
    res.json({
      ...payload,
      id: row.id,
      name: row.name,
      updatedAt: row.updatedAt
    })
  } catch {
    // 数据库里的 config_json 不是合法 JSON：属于服务端数据问题，返回 500
    res.status(500).json({ error: 'stored config is not valid JSON' })
  }
})

// 新建或覆盖整屏配置（upsert）
app.post('/api/screens', (req, res) => {
  const body = req.body
  if (!isPlainObject(body)) {
    res.status(400).json({ error: 'request body must be a JSON object' })
    return
  }

  const id = body.id
  if (typeof id !== 'string' || id.trim().length === 0) {
    res.status(400).json({ error: 'id is required and must be a non-empty string' })
    return
  }

  // name 缺失或为空时回退到 id，保证列表可读
  const name =
    typeof body.name === 'string' && body.name.trim().length > 0
      ? body.name
      : id
  const configJson = JSON.stringify(body)
  const updatedAt = new Date().toISOString()

  // 这里 4 个值全部走绑定参数：id / name / configJson / updatedAt。
  // JSON.stringify 的结果即使包含引号或恶意 SQL 片段，也只会被当作字符串存储。
  upsertScreen.run(id, name, configJson, updatedAt)

  res.json({ ok: true, id, name, updatedAt })
})

// 删除整屏配置
app.delete('/api/screens/:id', (req, res) => {
  // 同样只绑定一个 ?；不存在的 id 返回 404，便于前端提示
  const info = deleteScreen.run(req.params.id)
  if (info.changes === 0) {
    res.status(404).json({ error: 'screen not found' })
    return
  }
  res.json({ ok: true, deleted: req.params.id })
})

// ---------------------------------------------------------------------------
// mock 数据接口：响应结构与前端 dataAdapter / PRD 约定一致
// ---------------------------------------------------------------------------

app.get('/api/mock/sales-trend', (req, res) => {
  res.json({ data: { items: [{ month: '1月', amount: 120 }] } })
})

app.get('/api/mock/sales-rank', (req, res) => {
  res.json({ data: { items: [{ name: 'A', value: 98 }] } })
})

app.get('/api/mock/kpi', (req, res) => {
  res.json({ data: { items: [{ label: '营收', value: 1234 }] } })
})

// 未匹配的 /api 路由统一返回 JSON 404，避免被静态资源兜底成 HTML
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'not found' })
})

// ---------------------------------------------------------------------------
// 静态托管前端构建产物
// ---------------------------------------------------------------------------

// dist 位于项目根目录（server 的上一级）；API 路由注册在静态资源之前，
// 因此 /api/* 不会被静态文件或 index.html 拦截。
const distDir = path.resolve(__dirname, '..', 'dist')
app.use(express.static(distDir))

// 统一错误处理：同步抛错（含 better-sqlite3 异常）转成 500 JSON
app.use((err, req, res, next) => {
  console.error(err)
  if (res.headersSent) {
    next(err)
    return
  }
  res.status(500).json({ error: 'internal server error' })
})

// ---------------------------------------------------------------------------
// 启动
// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`[bigscreen-server] listening on port ${PORT}`)
  console.log(`[bigscreen-server] sqlite file: ${dbFile}`)
  console.log(`[bigscreen-server] static dist: ${distDir}`)
})
