<script setup lang="ts">
/**
 * 矩形树图组件：categories 作为叶子名称，取第一个系列的 values 作为面积。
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

const PALETTE = ['#2ea7ff', '#38bdf8', '#a78bfa', '#fbbf24', '#34d399', '#f472b6']

const option = computed<EChartsOption>(() => {
  const { categories, series } = props.data.normalized
  const first = series[0]
  const unit = first?.unit ?? ''
  const treeData = categories.map((name, index) => ({
    name,
    value: first?.values[index] ?? 0
  }))

  return {
    backgroundColor: 'transparent',
    color: PALETTE,
    tooltip: {
      formatter: (params: unknown) => {
        const item = params as { name?: string; value?: number }
        return `${item.name ?? ''}<br/>${item.value ?? 0}${unit}`
      }
    },
    series: [
      {
        type: 'treemap' as const,
        top: 8,
        left: 8,
        right: 8,
        bottom: 8,
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        label: {
          show: true,
          color: '#e2e8f0',
          fontSize: scaledFont(props.widget, 11),
          formatter: '{b}'
        },
        itemStyle: {
          borderColor: 'rgba(11, 18, 32, 0.85)',
          borderWidth: 2,
          gapWidth: 2
        },
        emphasis: {
          label: { color: '#ffffff', fontWeight: 'bold' },
          itemStyle: { borderColor: '#7dd3fc' }
        },
        data: treeData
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
