<script setup lang="ts">
/**
 * 散点图组件：x 轴使用类目索引，y 轴为数值，series 提供多组散点。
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

const PALETTE = ['#38bdf8', '#a78bfa', '#fbbf24', '#34d399', '#f472b6', '#fb923c']
const AXIS_COLOR = 'rgba(148, 163, 184, 0.9)'
const AXIS_LINE_COLOR = 'rgba(148, 163, 184, 0.35)'
const SPLIT_LINE_COLOR = 'rgba(148, 163, 184, 0.16)'

const option = computed<EChartsOption>(() => {
  const { categories, series } = props.data.normalized
  const unit = series[0]?.unit ?? ''
  const hasLegend = series.length > 1

  return {
    backgroundColor: 'transparent',
    color: PALETTE,
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const item = params as {
          value?: [number, number]
          seriesName?: string
        }
        const value = Array.isArray(item.value) ? item.value : [0, 0]
        const category = categories[value[0]] ?? ''
        return `${category}<br/>${item.seriesName ?? ''}：${value[1]}${unit}`
      }
    },
    legend: hasLegend
      ? {
          top: 0,
          right: 8,
          textStyle: {
            color: AXIS_COLOR,
            fontSize: scaledFont(props.widget, 12)
          }
        }
      : undefined,
    grid: {
      left: 8,
      right: 16,
      top: hasLegend ? 40 : 20,
      bottom: 8,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 12)
      },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS_LINE_COLOR } }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 12)
      },
      splitLine: { lineStyle: { color: SPLIT_LINE_COLOR } }
    },
    series: series.map((item) => ({
      name: item.name,
      type: 'scatter' as const,
      symbolSize: 10,
      itemStyle: { opacity: 0.85 },
      emphasis: { focus: 'series' as const },
      data: item.values.map((value, index) => [index, value])
    }))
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
