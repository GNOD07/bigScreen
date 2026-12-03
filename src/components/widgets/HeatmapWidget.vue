<script setup lang="ts">
/**
 * 热力图组件：x 轴为 categories，y 轴为 series 名称，
 * 每个单元格取对应 series.values[categoryIndex]。
 */
import { computed, ref } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { useEChart } from '../../composables/useEChart'
import { scaledFont } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'
import type { EChartsOption } from '../../config/echarts'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const chartRef = ref<HTMLDivElement | null>(null)

const AXIS_COLOR = 'rgba(148, 163, 184, 0.9)'
const AXIS_LINE_COLOR = 'rgba(148, 163, 184, 0.25)'

const option = computed<EChartsOption>(() => {
  const { categories, series } = props.data.normalized
  const unit = series[0]?.unit ?? ''
  const seriesNames = series.map((item) => item.name)
  const heatData = series.flatMap((item, seriesIndex) =>
    item.values.map((value, categoryIndex) => [categoryIndex, seriesIndex, value])
  )
  const allValues = series.flatMap((item) => item.values)
  const min = allValues.length > 0 ? Math.min(...allValues) : 0
  const maxRaw = allValues.length > 0 ? Math.max(...allValues) : 1
  const max = maxRaw > min ? maxRaw : min + 1

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const item = params as { value?: [number, number, number] }
        const value = Array.isArray(item.value) ? item.value : [0, 0, 0]
        const category = categories[value[0]] ?? ''
        const name = seriesNames[value[1]] ?? ''
        return `${category} / ${name}<br/>${value[2]}${unit}`
      }
    },
    grid: { left: 8, right: 16, top: 16, bottom: 52, containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      splitArea: { show: true },
      axisLabel: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 12)
      },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS_LINE_COLOR } }
    },
    yAxis: {
      type: 'category',
      data: seriesNames,
      splitArea: { show: true },
      axisLabel: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 12)
      },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS_LINE_COLOR } }
    },
    visualMap: {
      min,
      max,
      calculable: false,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemWidth: 10,
      itemHeight: 90,
      inRange: {
        color: ['#0d1b3a', '#1d4ed8', '#38bdf8', '#fbbf24']
      },
      textStyle: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 10)
      }
    },
    series: [
      {
        type: 'heatmap' as const,
        data: heatData,
        label: { show: false },
        itemStyle: {
          borderColor: 'rgba(11, 18, 32, 0.75)',
          borderWidth: 1
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(56, 189, 248, 0.5)'
          }
        }
      }
    ]
  }
})

useEChart(option, chartRef)
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="widget-chart">
      <div ref="chartRef" class="widget-chart__canvas"></div>
    </div>
  </WidgetShell>
</template>

<style scoped>
.widget-chart {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px;
}

.widget-chart__canvas {
  width: 100%;
  height: 100%;
}
</style>
