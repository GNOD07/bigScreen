<script setup lang="ts">
/**
 * 漏斗图组件：categories 作为层级名称，取第一个系列的 values 作为数值。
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

const PALETTE = ['#38bdf8', '#60a5fa', '#a78bfa', '#fbbf24', '#34d399', '#f472b6']
const AXIS_COLOR = 'rgba(148, 163, 184, 0.9)'

const option = computed<EChartsOption>(() => {
  const { categories, series } = props.data.normalized
  const first = series[0]
  const unit = first?.unit ?? ''
  const funnelData = categories.map((name, index) => ({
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
    series: [
      {
        type: 'funnel' as const,
        name: first?.name ?? '',
        left: '12%',
        right: '12%',
        top: 16,
        bottom: 16,
        sort: 'descending',
        gap: 2,
        minSize: '12%',
        data: funnelData,
        label: {
          show: true,
          position: 'inside',
          color: '#0b1220',
          fontSize: scaledFont(props.widget, 11),
          formatter: '{b} {c}'
        },
        itemStyle: {
          borderColor: 'rgba(11, 18, 32, 0.6)',
          borderWidth: 1
        },
        emphasis: {
          label: { color: '#0b1220' },
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(56, 189, 248, 0.4)' }
        }
      }
    ],
    textStyle: { color: AXIS_COLOR }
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
