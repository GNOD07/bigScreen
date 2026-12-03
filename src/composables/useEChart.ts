/**
 * ECharts 通用封装。
 * 负责实例的 init / setOption / dispose，处理容器尺寸变化与 option 更新。
 * 注意：导入 src/config/echarts.ts 会执行按需注册，图表类型未注册时渲染会失败，
 * 因此本文件必须从该配置导入 echarts。
 */
import {
  onBeforeUnmount,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref
} from 'vue'
import type { ECharts } from 'echarts/core'
import echarts, { type EChartsOption } from '../config/echarts'

// 容器尺寸变化节流间隔（毫秒）
const RESIZE_THROTTLE_MS = 100

export function useEChart(
  optionSource: MaybeRefOrGetter<EChartsOption>,
  containerRef: Ref<HTMLElement | null>
) {
  let chart: ECharts | null = null
  let resizeObserver: ResizeObserver | null = null
  let resizeTimer: number | null = null
  let lastResizeAt = 0

  // 统一成 getter，避免 watch 对 MaybeRefOrGetter 的泛型推断歧义
  const getOption = (): EChartsOption => toValue(optionSource)

  const clearResizeTimer = () => {
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer)
      resizeTimer = null
    }
  }

  // 释放图表与观察者，可重复调用
  const disposeChart = () => {
    clearResizeTimer()
    if (resizeObserver) {
      resizeObserver.disconnect()
      resizeObserver = null
    }
    if (chart) {
      chart.dispose()
      chart = null
    }
    lastResizeAt = 0
  }

  const resizeChart = () => {
    resizeTimer = null
    lastResizeAt = performance.now()
    chart?.resize()
  }

  // 尾随节流：100ms 内连续触发的尺寸变化合并为一次 resize
  const scheduleResize = () => {
    if (resizeTimer !== null) return
    const elapsed = performance.now() - lastResizeAt
    const delay = Math.max(0, RESIZE_THROTTLE_MS - elapsed)
    resizeTimer = window.setTimeout(resizeChart, delay)
  }

  const applyOption = (next: EChartsOption) => {
    if (!chart) return
    // notMerge 保证切换 option 时旧系列/组件被完全替换
    chart.setOption(next, { notMerge: true })
  }

  const initChart = (el: HTMLElement) => {
    disposeChart()
    chart = echarts.init(el)
    chart.setOption(getOption(), { notMerge: true })
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleResize)
      resizeObserver.observe(el)
    }
  }

  // 容器 ref 挂载后才可用；容器被替换或卸载时同步重建/释放实例
  const stopContainerWatch = watch(
    containerRef,
    (el) => {
      if (el) {
        if (!chart || chart.getDom() !== el) initChart(el)
      } else {
        disposeChart()
      }
    },
    { immediate: true, flush: 'post' }
  )

  // 深度监听 option：兼容整体替换与嵌套字段/数组的局部修改
  const stopOptionWatch = watch(
    getOption,
    (next) => applyOption(next),
    { deep: true }
  )

  onBeforeUnmount(() => {
    stopContainerWatch()
    stopOptionWatch()
    disposeChart()
  })
}
