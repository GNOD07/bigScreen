import interact from 'interactjs'
import {
  onBeforeUnmount,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref
} from 'vue'

/** 画布上组件的逻辑坐标与尺寸 */
export interface WidgetRect {
  x: number
  y: number
  w: number
  h: number
}

/** useWidgetDrag 配置 */
export interface UseWidgetDragOptions {
  /** 被操作的组件元素 */
  targetRef: Ref<HTMLElement | null>
  /** 组件逻辑坐标与尺寸，由本 composable 直接修改 */
  rect: WidgetRect
  /** 画布当前缩放比例，来自 useCanvasScale */
  scale: MaybeRefOrGetter<number>
  /** 设计稿逻辑宽度 */
  designWidth: MaybeRefOrGetter<number>
  /** 设计稿逻辑高度 */
  designHeight: MaybeRefOrGetter<number>
  /** 锁定后忽略拖拽与缩放 */
  locked?: MaybeRefOrGetter<boolean>
}

/** interact.js 拖拽回调中本文件用到的字段 */
interface DragMovePayload {
  dx: number
  dy: number
}

interface ResizeDeltaRect {
  left: number
  right: number
  top: number
  bottom: number
}

/** interact.js 缩放回调中本文件用到的字段 */
interface ResizeMovePayload {
  deltaRect?: Partial<ResizeDeltaRect>
  edges?: {
    left?: boolean
    right?: boolean
    top?: boolean
    bottom?: boolean
  }
}

/** 网格吸附步长（逻辑 px） */
const GRID_SIZE = 10

/** 缩放允许的最小逻辑尺寸 */
const MIN_SIZE = GRID_SIZE

const snap = (value: number) => Math.round(value / GRID_SIZE) * GRID_SIZE

const clamp = (value: number, min: number, max: number) => {
  const upper = Math.max(min, max)
  return Math.min(Math.max(value, min), upper)
}

/**
 * 基于 interact.js 的组件拖拽与 8 点缩放。
 * interact.js 的 dx/dy 与 deltaRect 是物理像素，统一除以 scale 转为逻辑坐标；
 * 吸附与边界限制在回调内手写，不使用按物理像素计算的 modifiers。
 */
export function useWidgetDrag(options: UseWidgetDragOptions): void {
  const { targetRef, rect, scale, designWidth, designHeight, locked } = options

  const isLocked = () => (locked ? toValue(locked) : false)

  // 手势期间累计未吸附的逻辑坐标，避免小位移被反复吸附吞掉
  let dragRawX = 0
  let dragRawY = 0

  let resizeRawLeft = 0
  let resizeRawTop = 0
  let resizeRawRight = 0
  let resizeRawBottom = 0

  let interactable: ReturnType<typeof interact> | null = null

  const onDragStart = () => {
    if (isLocked()) return
    dragRawX = rect.x
    dragRawY = rect.y
  }

  const onDragMove = (event: DragMovePayload) => {
    if (isLocked()) return

    const currentScale = toValue(scale)
    if (currentScale <= 0) return

    const designW = toValue(designWidth)
    const designH = toValue(designHeight)

    // dx/dy 是物理像素，除以 scale 后才得到设计稿逻辑位移
    dragRawX += event.dx / currentScale
    dragRawY += event.dy / currentScale
    dragRawX = clamp(dragRawX, 0, designW - rect.w)
    dragRawY = clamp(dragRawY, 0, designH - rect.h)

    rect.x = snap(dragRawX)
    rect.y = snap(dragRawY)
  }

  const onResizeStart = () => {
    if (isLocked()) return
    resizeRawLeft = rect.x
    resizeRawTop = rect.y
    resizeRawRight = rect.x + rect.w
    resizeRawBottom = rect.y + rect.h
  }

  const onResizeMove = (event: ResizeMovePayload) => {
    if (isLocked()) return

    const currentScale = toValue(scale)
    if (currentScale <= 0) return

    const designW = toValue(designWidth)
    const designH = toValue(designHeight)
    const delta = event.deltaRect
    const edges = event.edges ?? {}

    // deltaRect 是物理像素，逐边除以 scale 转为逻辑增量
    if (edges.left) resizeRawLeft += (delta?.left ?? 0) / currentScale
    if (edges.right) resizeRawRight += (delta?.right ?? 0) / currentScale
    if (edges.top) resizeRawTop += (delta?.top ?? 0) / currentScale
    if (edges.bottom) resizeRawBottom += (delta?.bottom ?? 0) / currentScale

    // 先限制未吸附的原值，保证拖回边界时立即响应
    if (edges.left) {
      resizeRawLeft = clamp(resizeRawLeft, 0, resizeRawRight - MIN_SIZE)
    }
    if (edges.right) {
      resizeRawRight = clamp(resizeRawRight, resizeRawLeft + MIN_SIZE, designW)
    }
    if (edges.top) {
      resizeRawTop = clamp(resizeRawTop, 0, resizeRawBottom - MIN_SIZE)
    }
    if (edges.bottom) {
      resizeRawBottom = clamp(resizeRawBottom, resizeRawTop + MIN_SIZE, designH)
    }

    // 只吸附发生移动的边，再夹紧一次，避免吸附后越界
    let left = resizeRawLeft
    let top = resizeRawTop
    let right = resizeRawRight
    let bottom = resizeRawBottom

    if (edges.left) left = clamp(snap(left), 0, right - MIN_SIZE)
    if (edges.right) right = clamp(snap(right), left + MIN_SIZE, designW)
    if (edges.top) top = clamp(snap(top), 0, bottom - MIN_SIZE)
    if (edges.bottom) bottom = clamp(snap(bottom), top + MIN_SIZE, designH)

    rect.x = left
    rect.y = top
    rect.w = right - left
    rect.h = bottom - top
  }

  const destroy = () => {
    interactable?.unset()
    interactable = null
  }

  const setup = (element: HTMLElement | null) => {
    destroy()
    if (!element) return

    interactable = interact(element)
      .draggable({
        listeners: {
          start: onDragStart,
          move: onDragMove
        }
      })
      .resizable({
        // 四边全开，interact.js 会自动覆盖四条边与四个角
        edges: { left: true, right: true, top: true, bottom: true },
        listeners: {
          start: onResizeStart,
          move: onResizeMove
        }
      })
  }

  // 目标元素可能在挂载后才绑定，元素变化时重新绑定 interact
  watch(
    targetRef,
    (element) => {
      setup(element)
    },
    { immediate: true, flush: 'post' }
  )

  onBeforeUnmount(destroy)
}
