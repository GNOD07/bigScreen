import { defineStore } from 'pinia'
import type {
  DataConfig,
  StyleConfig,
  Widget,
  WidgetType
} from '../types/schema'

/** 新增组件的默认样式 */
const DEFAULT_STYLE: StyleConfig = {
  backgroundColor: 'rgba(15, 23, 42, 0.86)',
  borderColor: '#1e4b8f',
  borderWidth: 1,
  borderRadius: 8,
  opacity: 1,
  color: '#e0f2fe',
  fontSize: 13
}

/** 新组件的默认逻辑尺寸 */
const DEFAULT_W = 560
const DEFAULT_H = 320

/** localStorage 键名：只保存编辑器状态，不保存示例数据 */
const STORAGE_KEY = 'bigscreen-editor-state'

/** 自增序号，配合时间戳保证 id 唯一 */
let widgetSeq = 0

/**
 * 按新增顺序做 3 列简单排布：
 * 1920x1080 下前 6 个组件互不重叠，超过后循环覆盖，后续可由用户手动拖动。
 */
const nextRect = (index: number) => ({
  x: 80 + (index % 3) * 620,
  y: 80 + (Math.floor(index / 3) % 2) * 420
})

const createWidget = (type: WidgetType, index: number): Widget => {
  const rect = nextRect(index)
  return {
    id: `widget_${Date.now()}_${widgetSeq++}`,
    type,
    x: rect.x,
    y: rect.y,
    w: DEFAULT_W,
    h: DEFAULT_H,
    z: index + 1,
    locked: false,
    styleConfig: { ...DEFAULT_STYLE },
    // 步骤 7 只做画布集成，数据由 EditorCanvas 的示例数据提供
    dataConfig: { mode: 'demo', source: 'builtin', builtinKey: 'sales_trend' }
  }
}

/** 画布 store：组件列表与当前选中项 */
export const useScreenStore = defineStore('screen', {
  state: () => ({
    widgets: [] as Widget[],
    selectedId: null as string | null,
    // 画布设计稿尺寸，导入整屏 JSON 时更新
    screenWidth: 1920,
    screenHeight: 1080
  }),
  actions: {
    /** 按类型新增组件，返回新组件实例 */
    addWidget(type: WidgetType): Widget {
      const widget = createWidget(type, this.widgets.length)
      this.widgets.push(widget)
      return widget
    },
    /** 拖拽/缩放结束后写回位置与尺寸 */
    updateWidgetRect(
      id: string,
      rect: { x: number; y: number; w: number; h: number }
    ) {
      const widget = this.widgets.find((item) => item.id === id)
      if (!widget) return
      widget.x = rect.x
      widget.y = rect.y
      widget.w = rect.w
      widget.h = rect.h
    },
    /** 选中组件；id 不存在时清空选中 */
    selectWidget(id: string) {
      this.selectedId = this.widgets.some((item) => item.id === id) ? id : null
    },
    /** 切换组件锁定状态；锁定后 useWidgetDrag 忽略拖拽与缩放 */
    toggleLocked(id: string) {
      const widget = this.widgets.find((item) => item.id === id)
      if (!widget) return
      widget.locked = !widget.locked
    },
    /** 更新层级 */
    updateWidgetZ(id: string, z: number) {
      const widget = this.widgets.find((item) => item.id === id)
      if (!widget) return
      widget.z = z
    },
    /** 浅合并 styleConfig 通用字段 */
    updateWidgetStyle(id: string, patch: Partial<StyleConfig>) {
      const widget = this.widgets.find((item) => item.id === id)
      if (!widget) return
      widget.styleConfig = { ...widget.styleConfig, ...patch }
    },
    /** 合并 styleConfig.private 扩展字段（title / 背景图 / 九宫格边框 / 字体等） */
    updateWidgetPrivate(id: string, patch: Record<string, unknown>) {
      const widget = this.widgets.find((item) => item.id === id)
      if (!widget) return
      widget.styleConfig = {
        ...widget.styleConfig,
        private: { ...(widget.styleConfig.private ?? {}), ...patch }
      }
    },
    /** 整体替换数据配置 */
    updateWidgetDataConfig(id: string, dataConfig: DataConfig) {
      const widget = this.widgets.find((item) => item.id === id)
      if (!widget) return
      widget.dataConfig = dataConfig
    },
    /** 导入整屏 JSON：替换组件列表并更新画布尺寸 */
    loadScreen(screen: {
      width: number
      height: number
      widgets: Widget[]
    }) {
      this.widgets = screen.widgets
      this.screenWidth = screen.width
      this.screenHeight = screen.height
      this.selectedId = screen.widgets[0]?.id ?? null
    }
  }
})

/** 判断是否为普通对象（排除 null 与数组） */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * 恢复持久化组件的最小校验：id / type / x / y / w / h 缺一不可，非法项直接丢弃；
 * styleConfig / dataConfig 等结构缺失时补默认值，避免渲染时读取 undefined。
 */
const normalizePersistedWidget = (
  value: unknown,
  index: number
): Widget | null => {
  if (!isRecord(value)) return null

  const { id, type, x, y, w, h } = value
  if (typeof id !== 'string' || !id) return null
  if (typeof type !== 'string' || !type) return null
  if (typeof x !== 'number' || !Number.isFinite(x)) return null
  if (typeof y !== 'number' || !Number.isFinite(y)) return null
  if (typeof w !== 'number' || !Number.isFinite(w)) return null
  if (typeof h !== 'number' || !Number.isFinite(h)) return null

  const styleConfig: StyleConfig = isRecord(value.styleConfig)
    ? (value.styleConfig as unknown as StyleConfig)
    : { ...DEFAULT_STYLE }

  const rawDataConfig = value.dataConfig
  const dataConfig: DataConfig =
    isRecord(rawDataConfig) &&
    (rawDataConfig.mode === 'demo' || rawDataConfig.mode === 'rest')
      ? (rawDataConfig as unknown as DataConfig)
      : { mode: 'demo', source: 'builtin', builtinKey: 'sales_trend' }

  return {
    id,
    type: type as WidgetType,
    x,
    y,
    w,
    h,
    z:
      typeof value.z === 'number' && Number.isFinite(value.z)
        ? value.z
        : index + 1,
    locked: value.locked === true,
    styleConfig,
    dataConfig
  }
}

/**
 * 初始化编辑器状态持久化。
 * 必须在 main.ts 的 app.use(pinia) 之后、app.mount('#app') 之前调用：
 * 先 hydrate 再挂载，App.vue 的“widgets 为空才预置”守卫才不会重复添加组件。
 */
export function initScreenPersistence(): void {
  const store = useScreenStore()
  if (typeof localStorage === 'undefined') return
  const storage = localStorage

  // ---- 先恢复：解析失败或 widgets 不是数组时忽略 ----
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isRecord(parsed) && Array.isArray(parsed.widgets)) {
        const widgets = parsed.widgets
          .map((item, index) => normalizePersistedWidget(item, index))
          .filter((item): item is Widget => item !== null)

        const persistedWidth = parsed.screenWidth
        const persistedHeight = parsed.screenHeight
        const persistedSelectedId = parsed.selectedId

        const screenWidth =
          typeof persistedWidth === 'number' &&
          Number.isFinite(persistedWidth) &&
          persistedWidth > 0
            ? persistedWidth
            : store.screenWidth
        const screenHeight =
          typeof persistedHeight === 'number' &&
          Number.isFinite(persistedHeight) &&
          persistedHeight > 0
            ? persistedHeight
            : store.screenHeight
        const selectedId =
          typeof persistedSelectedId === 'string' &&
          widgets.some((item) => item.id === persistedSelectedId)
            ? persistedSelectedId
            : null

        // 用回调式 $patch：Widget.styleConfig 含 Record<string, unknown>，
        // 对象式 $patch 的 DeepPartial 推导会与 unknown 冲突
        store.$patch((state) => {
          state.widgets = widgets
          state.screenWidth = screenWidth
          state.screenHeight = screenHeight
          state.selectedId = selectedId
        })
      }
    }
  } catch {
    // 解析失败时保持默认空状态，后续由 App 预置并重新写盘
  }

  // ---- 再订阅：200ms 防抖，避免拖拽 dragmove 每帧写盘 ----
  let writeTimer: ReturnType<typeof setTimeout> | null = null
  store.$subscribe(
    (_mutation, state) => {
      if (writeTimer !== null) clearTimeout(writeTimer)
      writeTimer = setTimeout(() => {
        writeTimer = null
        try {
          storage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              widgets: state.widgets,
              screenWidth: state.screenWidth,
              screenHeight: state.screenHeight,
              selectedId: state.selectedId
            })
          )
        } catch {
          // 隐私模式或配额不足：忽略写盘失败
        }
      }, 200)
    },
    { detached: true }
  )
}
