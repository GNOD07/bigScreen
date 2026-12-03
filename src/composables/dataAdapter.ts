/**
 * 数据适配器：把 demo / rest 配置统一转换成 AdapterResult。
 * - 图表组件消费 normalized；信息类组件消费 raw。
 * - rest 请求失败（超时 / 网络错误 / HTTP 非 2xx / JSON 解析失败）时，
 *   返回该接口上一次成功的结果；从未成功过则返回空结果。
 * - 不引入 fetch 库或校验库，只使用浏览器原生 fetch + AbortController。
 */
import type {
  AdapterResult,
  DataConfig,
  DemoDataConfig,
  FieldMap,
  NormalizedData,
  RestDataConfig
} from '../types/schema'
import { getValueByPath } from './getValueByPath'

type SeriesData = NormalizedData['series'][number]

/** rest 请求超时时间（毫秒） */
const REQUEST_TIMEOUT_MS = 5000

/** rest 成功结果的进程内缓存：key = method + url */
const restCache = new Map<string, AdapterResult>()

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const emptyNormalized = (): NormalizedData => ({ categories: [], series: [] })
const emptyResult = (): AdapterResult => ({ normalized: emptyNormalized(), raw: {} })

const makeSeries = (
  name: string,
  values: number[],
  unit?: string
): SeriesData => (unit ? { name, values, unit } : { name, values })

const toNumber = (text: string): number => {
  const value = Number(text)
  return Number.isFinite(value) ? value : 0
}

const toNumericValue = (value: unknown): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'string') return toNumber(value)
  return 0
}

/** 把 fieldMap.value 统一成路径数组 */
const toPathList = (value: FieldMap['value']): string[] => {
  if (typeof value === 'string' && value.trim()) return [value]
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0
    )
  }
  return []
}

/** 从路径末段生成默认系列名：data.items[].amount → amount */
const seriesNameFromPath = (path: string): string => {
  const parts = path.split('.').filter((part) => part.length > 0)
  const last = parts[parts.length - 1] ?? path
  return last.endsWith('[]') ? last.slice(0, -2) : last
}

// ---------------- 内置演示数据集 ----------------

interface BuiltinDataset {
  raw: Record<string, unknown>
  fieldMap: FieldMap
  unit?: string
}

const BUILTIN_DATASETS: Record<string, BuiltinDataset> = {
  sales_rank_top10: {
    raw: {
      data: {
        items: [
          { name: '华东', value: 980 },
          { name: '华南', value: 860 },
          { name: '华北', value: 760 },
          { name: '西南', value: 690 },
          { name: '华中', value: 610 },
          { name: '东北', value: 540 },
          { name: '西北', value: 480 },
          { name: '中原', value: 430 },
          { name: '粤港澳', value: 380 },
          { name: '海外', value: 320 }
        ]
      }
    },
    fieldMap: {
      category: 'data.items[].name',
      value: 'data.items[].value'
    },
    unit: '万元'
  },
  sales_trend: {
    raw: {
      data: {
        items: [
          { month: '1月', amount: 120 },
          { month: '2月', amount: 156 },
          { month: '3月', amount: 138 },
          { month: '4月', amount: 190 },
          { month: '5月', amount: 172 },
          { month: '6月', amount: 210 }
        ]
      }
    },
    fieldMap: {
      category: 'data.items[].month',
      value: 'data.items[].amount'
    },
    unit: '万元'
  },
  kpi_overview: {
    raw: {
      data: {
        items: [
          { label: '营收', value: 1234 },
          { label: '订单', value: 860 },
          { label: '客户', value: 320 },
          { label: '完成率', value: 92 }
        ]
      }
    },
    fieldMap: {
      category: 'data.items[].label',
      value: 'data.items[].value'
    }
  }
}

// ---------------- normalized 生成 ----------------

/**
 * 分组透视：category / series 两个平行数组 + 单列数值。
 * 同一类目 + 同一分组的多行数值累加，类目与分组均按首次出现顺序输出。
 */
const buildPivot = (
  categories: string[],
  groups: string[],
  values: number[],
  unit?: string
): NormalizedData | null => {
  const rowCount = Math.min(categories.length, groups.length, values.length)
  if (rowCount === 0) return null

  const categoryOrder: string[] = []
  const categoryIndex = new Map<string, number>()
  const groupOrder: string[] = []

  for (let i = 0; i < rowCount; i++) {
    const category = categories[i]
    const group = groups[i]
    if (!categoryIndex.has(category)) {
      categoryIndex.set(category, categoryOrder.length)
      categoryOrder.push(category)
    }
    if (!groupOrder.includes(group)) groupOrder.push(group)
  }

  const sums = new Map<string, number[]>()
  for (const group of groupOrder) {
    sums.set(group, new Array(categoryOrder.length).fill(0))
  }
  for (let i = 0; i < rowCount; i++) {
    const categoryPosition = categoryIndex.get(categories[i])
    const target = sums.get(groups[i])
    if (categoryPosition !== undefined && target) {
      target[categoryPosition] += values[i]
    }
  }

  return {
    categories: categoryOrder,
    series: groupOrder.map((group) =>
      makeSeries(group, sums.get(group) ?? [], unit)
    )
  }
}

/**
 * 按 fieldMap + getValueByPath 生成 normalized。
 * 未配置 value 路径时返回 null，由调用方回退到自动推断。
 */
const normalizeWithFieldMap = (
  raw: Record<string, unknown>,
  fieldMap: FieldMap,
  defaultUnit?: string
): NormalizedData | null => {
  const valuePaths = toPathList(fieldMap.value)
  if (valuePaths.length === 0) return null

  const categoryPath =
    typeof fieldMap.category === 'string' ? fieldMap.category : ''
  const seriesPath = typeof fieldMap.series === 'string' ? fieldMap.series : ''
  const unitPath = Array.isArray(fieldMap.unit) ? fieldMap.unit[0] : fieldMap.unit
  const mappedUnit = unitPath ? getValueByPath(raw, unitPath)[0] : undefined
  const unit = mappedUnit ?? defaultUnit

  const categories = categoryPath ? getValueByPath(raw, categoryPath) : []
  const columns = valuePaths.map((path) => ({
    name: seriesNameFromPath(path),
    values: getValueByPath(raw, path).map(toNumber)
  }))

  // category + series + 单数值字段：按分组字段透视成多系列
  if (categoryPath && seriesPath && columns.length === 1) {
    const pivot = buildPivot(
      categories,
      getValueByPath(raw, seriesPath),
      columns[0].values,
      unit
    )
    if (pivot) return pivot
  }

  const maxLength = Math.max(
    categories.length,
    ...columns.map((column) => column.values.length)
  )
  if (maxLength === 0) return emptyNormalized()

  const finalCategories =
    categories.length > 0
      ? [...categories]
      : Array.from({ length: maxLength }, (_, index) => String(index + 1))
  while (finalCategories.length < maxLength) {
    finalCategories.push(String(finalCategories.length + 1))
  }

  return {
    categories: finalCategories,
    series: columns.map((column) => makeSeries(column.name, column.values, unit))
  }
}

// ---------------- 自动推断（demo JSON / 未配置 fieldMap 时尽力生成） ----------------

const CATEGORY_KEYS = ['name', 'month', 'label', 'category', 'type']
const VALUE_KEYS = ['value', 'amount', 'count', 'total', 'num']

/** 推断数值列时同时接受数字与可转数字的字符串（如 '12'） */
const isNumericLike = (value: unknown): boolean => {
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') {
    return value.trim().length > 0 && Number.isFinite(Number(value))
  }
  return false
}

const getRecordRows = (value: unknown): Record<string, unknown>[] | null => {
  if (!Array.isArray(value) || value.length === 0) return null
  const rows = value.filter(isRecord)
  return rows.length > 0 ? rows : null
}

/** 常见响应结构：data.items / items / list / rows / data（数组） */
const findRecordRows = (
  raw: Record<string, unknown>
): Record<string, unknown>[] | null => {
  const data = raw.data
  if (isRecord(data)) {
    const rows = getRecordRows(data.items)
    if (rows) return rows
  }
  for (const candidate of [raw.items, raw.list, raw.rows, raw.data]) {
    const rows = getRecordRows(candidate)
    if (rows) return rows
  }
  return null
}

const inferFromRows = (rows: Record<string, unknown>[]): NormalizedData => {
  const first = rows[0]
  const keys = Object.keys(first)
  const categoryKey =
    CATEGORY_KEYS.find((key) => typeof first[key] === 'string') ??
    keys.find((key) => typeof first[key] === 'string')
  const valueKey =
    VALUE_KEYS.find((key) => isNumericLike(first[key])) ??
    keys.find((key) => isNumericLike(first[key]))

  if (!valueKey) return emptyNormalized()

  const categories = rows.map((row, index) => {
    if (categoryKey) {
      const value = row[categoryKey]
      if (typeof value === 'string') return value
      if (typeof value === 'number' && Number.isFinite(value)) return String(value)
    }
    return String(index + 1)
  })
  const values = rows.map((row) => toNumericValue(row[valueKey]))
  const unit =
    typeof first.unit === 'string' && first.unit ? first.unit : undefined

  return { categories, series: [makeSeries(valueKey, values, unit)] }
}

const getNumericArray = (value: unknown): number[] | null => {
  if (!Array.isArray(value) || value.length === 0) return null
  const numbers: number[] = []
  for (const item of value) {
    const number =
      typeof item === 'number'
        ? item
        : typeof item === 'string'
          ? Number(item)
          : Number.NaN
    if (!Number.isFinite(number)) return null
    numbers.push(number)
  }
  return numbers
}

const findNumericArray = (raw: Record<string, unknown>): number[] | null => {
  const data = raw.data
  if (isRecord(data)) {
    const fromDataValues = getNumericArray(data.values)
    if (fromDataValues) return fromDataValues
  }
  return (
    getNumericArray(raw.values) ??
    getNumericArray(raw.data) ??
    getNumericArray(raw.items) ??
    null
  )
}

/** 已经是 NormalizedData 形状的 JSON 直接采用 */
const readPrebuiltNormalized = (
  raw: Record<string, unknown>
): NormalizedData | null => {
  const rawCategories = raw.categories
  const rawSeries = raw.series
  if (!Array.isArray(rawCategories) || !Array.isArray(rawSeries)) return null
  if (rawCategories.length === 0 || rawSeries.length === 0) return null

  const categories: string[] = []
  for (const item of rawCategories) {
    if (typeof item === 'string') {
      categories.push(item)
    } else if (typeof item === 'number' && Number.isFinite(item)) {
      categories.push(String(item))
    } else {
      return null
    }
  }

  const series: SeriesData[] = []
  for (const item of rawSeries) {
    if (!isRecord(item)) return null
    if (typeof item.name !== 'string' || !Array.isArray(item.values)) return null
    const unit = typeof item.unit === 'string' ? item.unit : undefined
    series.push(
      makeSeries(item.name, item.values.map(toNumericValue), unit)
    )
  }

  return { categories, series }
}

const inferNormalized = (
  raw: Record<string, unknown>
): NormalizedData => {
  const prebuilt = readPrebuiltNormalized(raw)
  if (prebuilt) return prebuilt

  const rows = findRecordRows(raw)
  if (rows) return inferFromRows(rows)

  const numbers = findNumericArray(raw)
  if (numbers) {
    return {
      categories: numbers.map((_, index) => String(index + 1)),
      series: [makeSeries('数值', numbers)]
    }
  }

  return emptyNormalized()
}

// ---------------- demo / rest 分支 ----------------

/** JSON 顶层不是对象时（如数组），包一层 data 以满足 AdapterResult.raw 的类型 */
const toRawRecord = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : { data: value }

const parseDemoJson = (json: DemoDataConfig['json']): unknown => {
  if (typeof json === 'string') {
    if (!json.trim()) return undefined
    try {
      return JSON.parse(json) as unknown
    } catch {
      return undefined
    }
  }
  return json
}

const resolveDemo = (config: DemoDataConfig): AdapterResult => {
  if (config.source === 'builtin') {
    const key = config.builtinKey ?? ''
    const dataset: BuiltinDataset | undefined = BUILTIN_DATASETS[key]
    if (!dataset) return emptyResult()

    const normalized =
      normalizeWithFieldMap(dataset.raw, dataset.fieldMap, dataset.unit) ??
      emptyNormalized()
    return { normalized, raw: dataset.raw }
  }

  const parsed = parseDemoJson(config.json)
  if (parsed === undefined) return emptyResult()

  const raw = toRawRecord(parsed)
  return { normalized: inferNormalized(raw), raw }
}

const resolveRest = async (config: RestDataConfig): Promise<AdapterResult> => {
  const method = config.method ?? 'GET'
  const cacheKey = `${method} ${config.url}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(config.url, {
      method,
      headers: config.headers,
      signal: controller.signal
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const payload: unknown = await response.json()
    const raw = toRawRecord(payload)
    const result: AdapterResult = {
      normalized:
        normalizeWithFieldMap(raw, config.fieldMap) ?? inferNormalized(raw),
      raw
    }
    restCache.set(cacheKey, result)
    return result
  } catch {
    // 超时 / 网络 / HTTP 错误 / JSON 解析失败：回退到上一次成功结果
    return restCache.get(cacheKey) ?? emptyResult()
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 统一入口：按 dataConfig.mode 分发到 demo / rest。
 * demo 为同步逻辑，但保持 Promise 返回以匹配后续轮询与异步调用方。
 */
export async function fetchWidgetData(
  dataConfig: DataConfig
): Promise<AdapterResult> {
  if (dataConfig.mode === 'rest') return resolveRest(dataConfig)
  return resolveDemo(dataConfig)
}
