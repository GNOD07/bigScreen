/**
 * 字段路径取值：支持点路径与 [] 数组展开。
 * 例：
 *   getValueByPath(raw, 'data.total')          // ['123']
 *   getValueByPath(raw, 'data.items[].name')   // ['华东', '华南']
 *   getValueByPath(raw, 'data.items[].tags[]') // 嵌套数组继续展开
 *
 * 只收集可转为文本的叶子值（string / number / boolean），
 * null、undefined、对象与数组一律忽略；未命中的路径返回空数组。
 */

interface PathSegment {
  key: string
  expand: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 把路径拆成段；'items[]' 表示取到数组后展开为多个节点 */
const parsePath = (path: string): PathSegment[] =>
  path
    .split('.')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part.endsWith('[]')) {
        return { key: part.slice(0, -2), expand: true }
      }
      return { key: part, expand: false }
    })
    .filter((segment) => segment.key.length > 0)

const toText = (value: unknown): string | null => {
  if (typeof value === 'string') return value
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : null
  }
  if (typeof value === 'boolean') return String(value)
  return null
}

export function getValueByPath(raw: unknown, path: string): string[] {
  if (typeof path !== 'string' || !path.trim()) return []

  const segments = parsePath(path)
  if (segments.length === 0) return []

  let nodes: unknown[] = [raw]

  for (const segment of segments) {
    const next: unknown[] = []
    for (const node of nodes) {
      if (!isRecord(node)) continue
      const value = node[segment.key]
      if (value === undefined || value === null) continue

      if (segment.expand) {
        if (Array.isArray(value)) {
          for (const item of value) next.push(item)
        }
        continue
      }

      next.push(value)
    }

    nodes = next
    if (nodes.length === 0) return []
  }

  const result: string[] = []
  for (const node of nodes) {
    const text = toText(node)
    if (text !== null) result.push(text)
  }
  return result
}
