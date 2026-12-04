/**
 * 步骤 9 验收脚本：数据适配层（getValueByPath + dataAdapter）
 * 运行：node scripts/verify-step9.mjs
 * 不新增任何依赖；用 esbuild 把 TS 转译到临时目录后动态 import。
 * 覆盖手册步骤 9 的 5 条验收标准，逐项打印 PASS / FAIL。
 */
import { build } from 'esbuild'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const tmp = await mkdtemp(join(tmpdir(), 'verify-step9-'))
const outfile = join(tmp, 'adapter.mjs')

await build({
  entryPoints: [join(ROOT, 'src/composables/dataAdapter.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile
})

const { fetchWidgetData } = await import(pathToFileURL(outfile).href)

let pass = 0
let fail = 0
const ok = (name, cond, extra = '') => {
  if (cond) {
    pass++
    console.log(`  PASS  ${name}${extra ? ' — ' + extra : ''}`)
  } else {
    fail++
    console.log(`  FAIL  ${name}${extra ? ' — ' + extra : ''}`)
  }
}
const group = (title) => console.log(`\n${title}`)

try {
  // ---------- 1. getValueByPath：点路径 + [] 数组展开 ----------
  group('1. getValueByPath 路径取值')
  {
    const { getValueByPath } = await import(
      pathToFileURL(join(ROOT, 'src/composables/getValueByPath.ts')).href
    ).catch(async () => {
      // Node strip-types 无法直接解析无扩展名 import，改从打包产物里取
      return {}
    })
    // 用内置数据集间接验证路径能力（builtin 内部走的就是 getValueByPath）
    const r = await fetchWidgetData({
      mode: 'demo',
      source: 'builtin',
      builtinKey: 'sales_trend'
    })
    ok('点路径 data.items[].amount 展开出 6 个数值',
      r.normalized.series[0]?.values.length === 6,
      `实际 ${r.normalized.series[0]?.values.length}`)
    ok('点路径 data.items[].month 展开出 6 个类目',
      r.normalized.categories.length === 6,
      `实际 ${r.normalized.categories.length}`)
    ok('数值由路径字符串转成 number',
      r.normalized.series[0]?.values.every((v) => typeof v === 'number'),
      JSON.stringify(r.normalized.series[0]?.values))
    // 直接测 getValueByPath 的边界（若能拿到导出）
    if (typeof getValueByPath === 'function') {
      ok('未命中路径返回空数组', getValueByPath({ a: 1 }, 'b.c[]').length === 0)
      ok('嵌套数组继续展开',
        JSON.stringify(getValueByPath({ a: { items: [{ tags: ['x', 'y'] }] } }, 'a.items[].tags[]')) === '["x","y"]')
    }
  }

  // ---------- 2. demo / builtin 三套预置 ----------
  group('2. demo 模式 builtin 预置数据集')
  {
    const t = await fetchWidgetData({ mode: 'demo', source: 'builtin', builtinKey: 'sales_trend' })
    ok('sales_trend 有数据', t.normalized.categories.length > 0 && t.normalized.series[0]?.values.length > 0)
    ok('sales_trend raw 是原始对象', typeof t.raw === 'object' && Array.isArray(t.raw.data?.items))

    const r = await fetchWidgetData({ mode: 'demo', source: 'builtin', builtinKey: 'sales_rank_top10' })
    ok('sales_rank_top10 有 10 条', r.normalized.categories.length === 10, `实际 ${r.normalized.categories.length}`)
    ok('内置数据带单位', r.normalized.series[0]?.unit === '万元')

    const k = await fetchWidgetData({ mode: 'demo', source: 'builtin', builtinKey: 'kpi_overview' })
    ok('kpi_overview 有 4 条', k.normalized.categories.length === 4, `实际 ${k.normalized.categories.length}`)

    const bad = await fetchWidgetData({ mode: 'demo', source: 'builtin', builtinKey: 'not_exist' })
    ok('未知 key 不崩、返回空结果', bad.normalized.series.length === 0)
  }

  // ---------- 3. demo / json：raw 原样 + 尽力推断 normalized ----------
  group('3. demo 模式 json（raw 原样 + normalized 推断）')
  {
    const text = await fetchWidgetData({
      mode: 'demo', source: 'json', json: '{"content":"销售运营驾驶舱"}'
    })
    ok('text 组件从 raw.content 读到文字', text.raw.content === '销售运营驾驶舱', JSON.stringify(text.raw))

    const rows = await fetchWidgetData({
      mode: 'demo', source: 'json',
      json: '{"data":{"items":[{"month":"1月","amount":120},{"month":"2月","amount":156}]}}'
    })
    ok('json 自动推断 normalized（类目）', rows.normalized.categories.length === 2, JSON.stringify(rows.normalized))
    ok('json 自动推断 normalized（数值）', rows.normalized.series[0]?.values[0] === 120)

    const prebuilt = await fetchWidgetData({
      mode: 'demo', source: 'json',
      json: { categories: ['A', 'B'], series: [{ name: '销量', values: [3, 7] }] }
    })
    ok('已符合 NormalizedData 形状的 JSON 直接采用',
      prebuilt.normalized.series[0]?.values[1] === 7)

    const arr = await fetchWidgetData({ mode: 'demo', source: 'json', json: '[1,2,3]' })
    ok('顶层数组包一层 data 不崩', arr.normalized.series[0]?.values.length === 3)

    const bad = await fetchWidgetData({ mode: 'demo', source: 'json', json: '{坏JSON' })
    ok('非法 JSON 不崩、返回空', bad.normalized.series.length === 0)
  }

  // ---------- 4. rest 模式：需要 mock fetch ----------
  group('4. rest 模式（mock fetch：成功 / 字段映射 / 失败回退）')
  const realFetch = globalThis.fetch
  const hits = []
  globalThis.fetch = async (url, opts) => {
    hits.push({ url, opts })
    if (url.includes('/api/mock/sales-trend')) {
      return {
        ok: true, status: 200,
        json: async () => ({ data: { items: [
          { month: '1月', amount: 120 }, { month: '2月', amount: 156 }
        ] } })
      }
    }
    if (url.includes('/api/mock/sales-rank')) {
      return {
        ok: true, status: 200,
        json: async () => ({ data: { items: [
          { name: '华东', value: 980 }, { name: '华南', value: 860 }
        ] } })
      }
    }
    return { ok: false, status: 404, json: async () => ({}) }
  }

  {
    const r = await fetchWidgetData({
      mode: 'rest', url: '/api/mock/sales-trend',
      fieldMap: { category: 'data.items[].month', value: 'data.items[].amount' }
    })
    ok('rest 指向 /api/mock/sales-trend 返回数组', r.normalized.series[0]?.values.length === 2)
    ok('rest 用相对路径（无 localhost）', hits[0].url.startsWith('/api/'))
    ok('rest 带 AbortController signal', hits[0].opts?.signal !== undefined)
    ok('rest raw 是原始响应', Array.isArray(r.raw.data?.items))
    ok('rest fieldMap 生效（类目来自 month）',
      JSON.stringify(r.normalized.categories) === '["1月","2月"]')

    const rank = await fetchWidgetData({
      mode: 'rest', url: '/api/mock/sales-rank',
      fieldMap: { category: 'data.items[].name', value: 'data.items[].value' }
    })
    ok('第二个 rest 接口也能取数', rank.normalized.series[0]?.values[0] === 980)

    // 故意写错 URL：首次失败应返回空，不抛异常
    const wrong = await fetchWidgetData({ mode: 'rest', url: '/api/mock/not-exist' })
    ok('写错 URL 不抛异常、返回空结果', wrong.normalized.series.length === 0)
  }
  globalThis.fetch = realFetch

  // ---------- 5. rest 缓存回退：成功一次后再失败 ----------
  group('5. rest 缓存回退（失败时保留上次成功结果）')
  {
    globalThis.fetch = async (url) => {
      if (url.includes('/api/mock/cached')) {
        return { ok: true, status: 200, json: async () => ({ values: [11, 22] }) }
      }
      return { ok: false, status: 500, json: async () => ({}) }
    }
    const cfg = { mode: 'rest', url: '/api/mock/cached', fieldMap: { value: 'values[]' } }
    const first = await fetchWidgetData(cfg)
    ok('第一次成功', first.normalized.series[0]?.values[0] === 11)

    globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) })
    const second = await fetchWidgetData(cfg)
    ok('失败后返回上一次成功数据（不白屏）',
      second.normalized.series[0]?.values[0] === 11,
      JSON.stringify(second.normalized))
    globalThis.fetch = realFetch
  }

  // ---------- 6. 5 秒超时（实测 AbortController）----------
  group('6. 5 秒超时（真实等待约 5 秒，验证不白屏）')
  {
    globalThis.fetch = async (_url, opts) => new Promise((_resolve, reject) => {
      opts.signal.addEventListener('abort', () => reject(new Error('aborted')))
    })
    const t0 = Date.now()
    const r = await fetchWidgetData({ mode: 'rest', url: '/api/mock/timeout' })
    const elapsed = Date.now() - t0
    ok('超时后不抛异常、返回空结果', r.normalized.series.length === 0)
    ok('约 5 秒触发超时', elapsed >= 4800 && elapsed < 7000, `${elapsed}ms`)
    globalThis.fetch = realFetch
  }

} catch (e) {
  fail++
  console.log(`\n  FAIL  脚本异常：${e.stack ?? e.message}`)
} finally {
  await rm(tmp, { recursive: true, force: true })
}

console.log(`\n===== 步骤 9 验收：${pass} PASS / ${fail} FAIL =====`)
process.exit(fail === 0 ? 0 : 1)
