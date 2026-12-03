<script setup lang="ts">
/**
 * 雷达图组件：categories 作为指标名，每个 series 绘制一条雷达线，
 * 指标上限按所有数值的最大值向上取整。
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

const option = computed<EChartsOption>(() => {
  const { categories, series } = props.data.normalized
  const allValues = series.flatMap((item) => item.values)
  const maxValue = allValues.length > 0 ? Math.max(...allValues) : 100
  const indicatorMax = Math.max(100, Math.ceil((maxValue * 1.15) / 10) * 10)
  const hasLegend = series.length > 1

  return {
    backgroundColor: 'transparent',
    color: PALETTE,
    tooltip: { trigger: 'item' },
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
    radar: {
      center: ['50%', '55%'],
      radius: '60%',
      indicator: categories.map((name) => ({ name, max: indicatorMax })),
      axisName: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 11)
      },
      axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.25)' } },
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
      splitArea: {
        areaStyle: { color: ['rgba(56, 189, 248, 0.03)', 'rgba(56, 189, 248, 0.08)'] }
      }
    },
    series: [
      {
        type: 'radar' as const,
        symbolSize: 4,
        data: series.map((item) => ({
          name: item.name,
          value: item.values,
          areaStyle: { opacity: 0.15 }
        }))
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
