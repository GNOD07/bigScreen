<script setup lang="ts">
/**
 * 仪表盘组件：取第一个系列的最后一个值作为指针值，上限按数据最大值自适应。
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

const option = computed<EChartsOption>(() => {
  const { series } = props.data.normalized
  const first = series[0]
  const values = series.flatMap((item) => item.values)
  const maxValue = values.length > 0 ? Math.max(...values) : 100
  // 上限向上取整到 10，并预留 25% 余量
  const axisMax = Math.max(100, Math.ceil((maxValue * 1.25) / 10) * 10)
  const value = first?.values[first.values.length - 1] ?? 0
  const unit = first?.unit ?? ''

  return {
    backgroundColor: 'transparent',
    series: [
      {
        type: 'gauge' as const,
        min: 0,
        max: axisMax,
        startAngle: 210,
        endAngle: -30,
        progress: {
          show: true,
          width: 12,
          itemStyle: { color: '#38bdf8' }
        },
        axisLine: {
          lineStyle: {
            width: 12,
            color: [[1, 'rgba(148, 163, 184, 0.18)']]
          }
        },
        axisTick: { show: false },
        splitLine: {
          length: 8,
          lineStyle: { color: 'rgba(148, 163, 184, 0.45)' }
        },
        axisLabel: {
          color: AXIS_COLOR,
          distance: 18,
          fontSize: scaledFont(props.widget, 10)
        },
        pointer: { width: 4, itemStyle: { color: '#7dd3fc' } },
        anchor: { show: true, size: 8, itemStyle: { color: '#7dd3fc' } },
        title: {
          show: true,
          offsetCenter: [0, '72%'],
          color: AXIS_COLOR,
          fontSize: scaledFont(props.widget, 12)
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '46%'],
          color: '#e0f2fe',
          fontSize: scaledFont(props.widget, 24),
          formatter: `{value}${unit}`
        },
        data: [{ value, name: first?.name ?? '指标' }]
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
