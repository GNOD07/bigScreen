import { defineStore } from 'pinia'
import type { StyleConfig, Widget, WidgetType } from '../types/schema'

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
    selectedId: null as string | null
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
    }
  }
})
