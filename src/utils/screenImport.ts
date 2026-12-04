import type {
  DataConfig,
  DemoDataConfig,
  FieldMap,
  StyleConfig,
  Widget,
  WidgetType
} from '../types/schema'

/** 通过校验的整屏数据（只保留画布需要的字段） */
export interface ImportedScreen {
  id: string
  name: string
  width: number
  height: number
  widgets: Widget[]
}

export type ScreenParseResult =
  | { ok: true; screen: ImportedScreen }
  | { ok: false; errors: string[] }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/** 补全可选字段，保证写入 store 的 DataConfig 结构完整 */
const normalizeDataConfig = (value: Record<string, unknown>): DataConfig => {
  if (value.mode === 'rest') {
    const refreshInterval =
      isFiniteNumber(value.refreshInterval) && value.refreshInterval > 0
        ? value.refreshInterval
        : 0
    return {
      mode: 'rest',
      url:
        typeof value.url === 'string' && value.url
          ? value.url
          : '/api/mock/sales-trend',
      method: value.method === 'POST' ? 'POST' : 'GET',
      refreshInterval,
      fieldMap: isRecord(value.fieldMap) ? (value.fieldMap as FieldMap) : {}
    }
  }

  const demo: DemoDataConfig = {
    mode: 'demo',
    source: value.source === 'builtin' ? 'builtin' : 'json'
  }
  if (typeof value.builtinKey === 'string') {
    demo.builtinKey = value.builtinKey
  }
  if (typeof value.json === 'string' || isRecord(value.json)) {
    demo.json = value.json as string | Record<string, unknown>
  }
  return demo
}

/**
 * 轻量运行时校验整屏 JSON。
 * 校验项：id / name / width / height 存在且合法、widgets 为数组、
 * 每个组件有 type / x / y / w / h 且 dataConfig.mode 为 demo 或 rest。
 * 校验失败返回逐条错误信息，调用方不得写入 store。
 */
export function parseScreenJson(text: string): ScreenParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    return {
      ok: false,
      errors: [`JSON 解析失败：${(error as Error).message}`]
    }
  }

  if (!isRecord(raw)) {
    return { ok: false, errors: ['根节点必须是 JSON 对象'] }
  }

  const errors: string[] = []

  if (typeof raw.id !== 'string' || !raw.id) {
    errors.push('缺少字段 id（非空字符串）')
  }
  if (typeof raw.name !== 'string' || !raw.name) {
    errors.push('缺少字段 name（非空字符串）')
  }
  if (!isFiniteNumber(raw.width) || raw.width <= 0) {
    errors.push('缺少字段 width（正数）')
  }
  if (!isFiniteNumber(raw.height) || raw.height <= 0) {
    errors.push('缺少字段 height（正数）')
  }

  if (!Array.isArray(raw.widgets)) {
    errors.push('widgets 必须是数组')
    return { ok: false, errors }
  }

  raw.widgets.forEach((item, index) => {
    const label = `widgets[${index}]`
    if (!isRecord(item)) {
      errors.push(`${label} 必须是对象`)
      return
    }
    if (typeof item.type !== 'string' || !item.type) {
      errors.push(`${label}.type 缺失（字符串）`)
    }
    for (const key of ['x', 'y', 'w', 'h'] as const) {
      if (!isFiniteNumber(item[key])) {
        errors.push(`${label}.${key} 缺失（数字）`)
      }
    }
    if (
      !isRecord(item.dataConfig) ||
      (item.dataConfig.mode !== 'demo' && item.dataConfig.mode !== 'rest')
    ) {
      errors.push(`${label}.dataConfig.mode 必须为 demo 或 rest`)
    }
  })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const usedIds = new Set<string>()
  const widgets = (raw.widgets as Record<string, unknown>[]).map(
    (item, index): Widget => {
      const rawId = typeof item.id === 'string' && item.id ? item.id : ''
      let id = rawId || `import_${Date.now()}_${index}`
      while (usedIds.has(id)) {
        id = `${id}_${index}`
      }
      usedIds.add(id)

      const styleConfig = isRecord(item.styleConfig)
        ? ({ ...item.styleConfig } as StyleConfig)
        : {}

      return {
        id,
        type: item.type as WidgetType,
        x: item.x as number,
        y: item.y as number,
        w: item.w as number,
        h: item.h as number,
        z: isFiniteNumber(item.z) ? item.z : index + 1,
        locked: item.locked === true,
        styleConfig,
        dataConfig: normalizeDataConfig(item.dataConfig as Record<string, unknown>)
      }
    }
  )

  return {
    ok: true,
    screen: {
      id: raw.id as string,
      name: raw.name as string,
      width: raw.width as number,
      height: raw.height as number,
      widgets
    }
  }
}
