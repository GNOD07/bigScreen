import { defineStore } from 'pinia'
import type {
  DataConfig,
  ScreenBackground,
  ScreenConfig,
  StyleConfig,
  ThemeMode,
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

/** 后端 /api/screens 列表项（只含元信息，不含整份 config） */
export interface ScreenMeta {
  id: string
  name: string
  updatedAt?: string
}

/**
 * 按组件类型给出默认数据配置，保证新增/预置组件首屏能出图。
 * 只设置默认值，用户仍可在属性面板里自由修改。
 */
const defaultDataConfig = (type: WidgetType): DataConfig => {
  switch (type) {
    case 'bar':
      return { mode: 'demo', source: 'builtin', builtinKey: 'sales_trend' }
    case 'pie':
      return { mode: 'demo', source: 'builtin', builtinKey: 'sales_rank_top10' }
    case 'text':
      return {
        mode: 'demo',
        source: 'json',
        json: { content: '销售运营驾驶舱' }
      }
    case 'table':
      return {
        mode: 'demo',
        source: 'json',
        json: {
          columns: ['区域', '销售额', '同比'],
          rows: [
            ['华东', '320', '+12%'],
            ['华南', '280', '+8%'],
            ['华北', '240', '-3%'],
            ['西南', '190', '+5%']
          ]
        }
      }
    default:
      return { mode: 'demo', source: 'builtin', builtinKey: 'sales_trend' }
  }
}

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
    // 步骤 11 起由 EditorCanvas 按 dataConfig 拉数，默认值保证首屏能出图
    dataConfig: defaultDataConfig(type)
  }
}

/** 画布 store：组件列表与当前选中项 */
export const useScreenStore = defineStore('screen', {
  state: () => ({
    widgets: [] as Widget[],
    selectedId: null as string | null,
    // 画布设计稿尺寸，导入整屏 JSON 或加载后端大屏时更新
    screenWidth: 1920,
    screenHeight: 1080,
    // 当前大屏标识：保存到后端与 localStorage 兜底缓存都用它
    currentScreenId: 'screen_main',
    currentScreenName: '我的大屏',
    // 整屏背景与主题，随 ScreenConfig 一起持久化
    background: { color: '#0b1a3a' } as ScreenBackground,
    theme: 'dark' as ThemeMode,
    // 后端大屏列表（只含 id / name / updatedAt）
    screens: [] as ScreenMeta[]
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
    /** 导入整屏 JSON：替换组件列表、画布尺寸与当前大屏标识 */
    loadScreen(screen: {
      id: string
      name: string
      width: number
      height: number
      widgets: Widget[]
    }) {
      this.widgets = screen.widgets
      this.screenWidth = screen.width
      this.screenHeight = screen.height
      this.currentScreenId = screen.id
      this.currentScreenName = screen.name
      this.selectedId = screen.widgets[0]?.id ?? null
    },
    /**
     * 用后端返回的整屏配置替换当前画布。
     * 结构非法（非对象 / widgets 不是数组）时返回 false 且不改任何状态；
     * 单个组件不合法时由 normalizePersistedWidget 丢弃，避免脏数据打断渲染。
     */
    applyScreenConfig(config: unknown): boolean {
      if (!isRecord(config) || !Array.isArray(config.widgets)) return false

      const widgets = config.widgets
        .map((item, index) => normalizePersistedWidget(item, index))
        .filter((item): item is Widget => item !== null)

      const id =
        typeof config.id === 'string' && config.id.trim()
          ? config.id
          : this.currentScreenId
      const name =
        typeof config.name === 'string' && config.name.trim()
          ? config.name
          : id
      const width =
        typeof config.width === 'number' &&
        Number.isFinite(config.width) &&
        config.width > 0
          ? config.width
          : this.screenWidth
      const height =
        typeof config.height === 'number' &&
        Number.isFinite(config.height) &&
        config.height > 0
          ? config.height
          : this.screenHeight

      let background: ScreenBackground = { ...this.background }
      const rawBackground = config.background
      if (
        isRecord(rawBackground) &&
        typeof rawBackground.color === 'string' &&
        rawBackground.color
      ) {
        const next: ScreenBackground = { color: rawBackground.color }
        if (typeof rawBackground.image === 'string') {
          next.image = rawBackground.image
        }
        const size = rawBackground.size
        if (size === 'cover' || size === 'contain' || size === 'auto') {
          next.size = size
        }
        background = next
      }

      const theme: ThemeMode =
        config.theme === 'light' || config.theme === 'dark'
          ? config.theme
          : this.theme

      this.widgets = widgets
      this.screenWidth = width
      this.screenHeight = height
      this.background = background
      this.theme = theme
      this.currentScreenId = id
      this.currentScreenName = name
      this.selectedId = widgets[0]?.id ?? null
      return true
    },
    /** 组装当前画布的 ScreenConfig，供 POST /api/screens 使用 */
    buildScreenConfig(): ScreenConfig {
      return {
        id: this.currentScreenId,
        name: this.currentScreenName,
        width: this.screenWidth,
        height: this.screenHeight,
        background: { ...this.background },
        theme: this.theme,
        widgets: this.widgets,
        updatedAt: new Date().toISOString()
      }
    },
    /** 拉取大屏列表；接口失败返回 false，调用方保留 localStorage 缓存 */
    async refreshScreens(): Promise<boolean> {
      try {
        const response = await fetch('/api/screens')
        if (!response.ok) return false
        const payload: unknown = await response.json()
        if (!isRecord(payload) || !Array.isArray(payload.items)) return false

        const items: ScreenMeta[] = []
        for (const item of payload.items) {
          if (!isRecord(item)) continue
          const itemId = item.id
          if (typeof itemId !== 'string' || !itemId) continue
          items.push({
            id: itemId,
            name:
              typeof item.name === 'string' && item.name ? item.name : itemId,
            updatedAt:
              typeof item.updatedAt === 'string' ? item.updatedAt : undefined
          })
        }
        this.screens = items
        return true
      } catch {
        // 网络错误 / 非 JSON 响应：由调用方回退本地缓存
        return false
      }
    },
    /** 按 id 加载整屏配置；失败返回 false，画布保持原样 */
    async loadScreenById(id: string): Promise<boolean> {
      if (!id) return false
      try {
        const response = await fetch(`/api/screens/${encodeURIComponent(id)}`)
        if (!response.ok) return false
        const payload: unknown = await response.json()
        return this.applyScreenConfig(payload)
      } catch {
        return false
      }
    },
    /** 保存当前画布到后端；成功后同步更新列表元信息 */
    async saveScreen(): Promise<boolean> {
      try {
        const response = await fetch('/api/screens', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.buildScreenConfig())
        })
        if (!response.ok) return false

        const payload: unknown = await response.json().catch(() => null)
        const updatedAt =
          isRecord(payload) && typeof payload.updatedAt === 'string'
            ? payload.updatedAt
            : new Date().toISOString()
        const meta: ScreenMeta = {
          id: this.currentScreenId,
          name: this.currentScreenName,
          updatedAt
        }
        this.screens = [
          meta,
          ...this.screens.filter((item) => item.id !== meta.id)
        ]
        return true
      } catch {
        return false
      }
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
        const persistedScreenId = parsed.currentScreenId
        const persistedScreenName = parsed.currentScreenName
        const persistedBackground = parsed.background
        const persistedTheme = parsed.theme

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
        const currentScreenId =
          typeof persistedScreenId === 'string' && persistedScreenId
            ? persistedScreenId
            : store.currentScreenId
        const currentScreenName =
          typeof persistedScreenName === 'string' && persistedScreenName
            ? persistedScreenName
            : store.currentScreenName
        const background: ScreenBackground =
          isRecord(persistedBackground) &&
          typeof persistedBackground.color === 'string' &&
          persistedBackground.color
            ? (persistedBackground as unknown as ScreenBackground)
            : store.background
        const theme: ThemeMode =
          persistedTheme === 'light' || persistedTheme === 'dark'
            ? persistedTheme
            : store.theme

        // 用回调式 $patch：Widget.styleConfig 含 Record<string, unknown>，
        // 对象式 $patch 的 DeepPartial 推导会与 unknown 冲突
        store.$patch((state) => {
          state.widgets = widgets
          state.screenWidth = screenWidth
          state.screenHeight = screenHeight
          state.selectedId = selectedId
          state.currentScreenId = currentScreenId
          state.currentScreenName = currentScreenName
          state.background = background
          state.theme = theme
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
              selectedId: state.selectedId,
              currentScreenId: state.currentScreenId,
              currentScreenName: state.currentScreenName,
              background: state.background,
              theme: state.theme
            })
          )
        } catch {
          // 隐私模式或配额不足：忽略写盘失败
        }
      }, 200)
    },
    { detached: true }
  )

  // 后端为主：先拉列表，再加载当前屏；接口失败时保留上面的 localStorage 缓存
  void bootstrapFromServer(store)
}

/**
 * 后端可用时加载当前大屏。
 * 列表为空（首次使用）或接口失败时保持本地状态，不白屏。
 */
async function bootstrapFromServer(
  store: ReturnType<typeof useScreenStore>
): Promise<void> {
  const listReady = await store.refreshScreens()
  if (!listReady || store.screens.length === 0) return

  const target =
    store.screens.find((item) => item.id === store.currentScreenId) ??
    store.screens[0]
  await store.loadScreenById(target.id)
}
