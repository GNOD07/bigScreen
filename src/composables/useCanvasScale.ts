import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type CSSProperties,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref
} from 'vue'

/** 设计稿逻辑宽度 */
export const DESIGN_WIDTH = 1920

/** 设计稿逻辑高度 */
export const DESIGN_HEIGHT = 1080

/** 设计稿坐标系中的点 */
export interface DesignPoint {
  x: number
  y: number
}

/** useCanvasScale 返回值 */
export interface UseCanvasScaleReturn {
  /** 当前缩放比例 */
  scale: ComputedRef<number>
  /** 应用到 1920x1080 画布元素的样式；容器需设置 position: relative */
  screenStyle: ComputedRef<CSSProperties>
  /** 屏幕坐标（clientX/clientY）转设计稿坐标 */
  screenToDesign: (clientX: number, clientY: number) => DesignPoint
}

/**
 * 设计稿自适应缩放，默认设计稿尺寸为 1920x1080。
 * designWidth / designHeight 支持 number、Ref 或 getter，变化时自动重算。
 * 画布通过 screenStyle 绝对定位并居中于容器，缩放以画布中心为原点，
 * 因此 screenToDesign 以容器中心为基准换算设计稿坐标。
 */
export function useCanvasScale(
  containerRef: Ref<HTMLElement | null>,
  designWidth: MaybeRefOrGetter<number> = DESIGN_WIDTH,
  designHeight: MaybeRefOrGetter<number> = DESIGN_HEIGHT
): UseCanvasScaleReturn {
  const containerWidth = ref(0)
  const containerHeight = ref(0)

  const scale = computed(() => {
    const width = containerWidth.value
    const height = containerHeight.value
    // 容器尚未测量时回退为 1，避免 scale(0) 导致画布不可见
    if (width <= 0 || height <= 0) {
      return 1
    }
    return Math.min(width / toValue(designWidth), height / toValue(designHeight))
  })

  const screenStyle = computed<CSSProperties>(() => ({
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: `${toValue(designWidth)}px`,
    height: `${toValue(designHeight)}px`,
    transform: `translate(-50%, -50%) scale(${scale.value})`,
    transformOrigin: 'center center'
  }))

  const screenToDesign = (clientX: number, clientY: number): DesignPoint => {
    const container = containerRef.value
    if (!container) {
      return { x: 0, y: 0 }
    }

    const rect = container.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const currentDesignWidth = toValue(designWidth)
    const currentDesignHeight = toValue(designHeight)

    return {
      x: currentDesignWidth / 2 + (clientX - centerX) / scale.value,
      y: currentDesignHeight / 2 + (clientY - centerY) / scale.value
    }
  }

  const measure = () => {
    const container = containerRef.value
    if (!container) {
      return
    }
    containerWidth.value = container.clientWidth
    containerHeight.value = container.clientHeight
  }

  let observer: ResizeObserver | null = null

  const observe = (element: HTMLElement | null) => {
    if (!observer || !element) {
      return
    }
    observer.observe(element)
  }

  onMounted(() => {
    observer = new ResizeObserver(() => {
      measure()
    })
    measure()
    observe(containerRef.value)
  })

  // 容器元素可能在挂载后才绑定（如条件渲染），切换时重新监听
  watch(
    containerRef,
    (element, previous) => {
      if (previous && observer) {
        observer.unobserve(previous)
      }
      measure()
      observe(element)
    },
    { flush: 'post' }
  )

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })

  return { scale, screenStyle, screenToDesign }
}
