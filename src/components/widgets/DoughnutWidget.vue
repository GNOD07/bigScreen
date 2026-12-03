<script setup lang="ts">
/**
 * 环形图组件：categories 作为扇区名称，取第一个系列的 values 作为数值。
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
  const first = series[0]
  const unit = first?.unit ?? ''
  const pieData = categories.map((name, index) => ({
    name,
    value: first?.values[index] ?? 0
  }))

  return {
    backgroundColor: 'transparent',
    color: PALETTE,
    tooltip: {
      trigger: 'item',
      valueFormatter: (value: unknown) => `${String(value ?? '')}${unit}`
    },
    legend: {
      bottom: 0,
      left: 'center',
      itemWidth: 9,
      itemHeight: 9,
      textStyle: {
        color: AXIS_COLOR,
        fontSize: scaledFont(props.widget, 11)
      }
    },
    series: [
      {
        type: 'pie' as const,
        name: first?.name ?? '',
        radius: ['46%', '68%'],
        center: ['50%', '44%'],
        data: pieData,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: {
          borderColor: 'rgba(11, 18, 32, 0.85)',
          borderWidth: 2
        },
        emphasis: {
          itemStyle: { shadowBlur: 12, shadowColor: 'rgba(56, 189, 248, 0.45)' }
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
