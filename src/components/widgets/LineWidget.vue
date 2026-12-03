<script setup lang="ts">
/**
 * 折线图组件：只读 widget / data，从 data.normalized 组装 option。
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

// 图表调色板与坐标轴配色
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
      trigger: 'axis',
      valueFormatter: (value: unknown) => `${String(value ?? '')}${unit}`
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
      boundaryGap: false,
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
      type: 'line' as const,
      smooth: true,
      showSymbol: false,
      symbol: 'circle',
      symbolSize: 6,
      emphasis: { focus: 'series' as const },
      lineStyle: { width: 2 },
      data: item.values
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
