<script setup lang="ts">
// 步骤 6a 验收用：验证 useEChart 的渲染、自适应与 option 更新
import { computed, ref } from 'vue'
import { useEChart } from './useEChart'
import type { EChartsOption } from '../config/echarts'

type OptionVariant = 'A' | 'B'

const createOption = (
  variant: OptionVariant,
  lastBarValue: number | null
): EChartsOption => {
  const isA = variant === 'A'
  const barColor = isA ? '#38bdf8' : '#fbbf24'
  const data = isA
    ? [120, 200, 150, 80, 170, 110, 130]
    : [90, 140, 180, 230, 120, 190, 150]

  if (lastBarValue !== null) {
    data[data.length - 1] = lastBarValue
  }

  return {
    backgroundColor: 'transparent',
    title: {
      text: isA ? '月度销售额（方案 A）' : '月度销售额（方案 B）',
      left: 'center',
      textStyle: { color: '#e0f2fe', fontSize: 18, fontWeight: 'normal' }
    },
    tooltip: { trigger: 'axis' },
    grid: { left: 64, right: 40, top: 72, bottom: 48 },
    xAxis: {
      type: 'category',
      data: ['一月', '二月', '三月', '四月', '五月', '六月', '七月'],
      axisLabel: { color: '#94a3b8' },
      axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.4)' } }
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } }
    },
    series: [
      {
        type: 'bar',
        name: '销售额',
        data,
        barWidth: '46%',
        itemStyle: { color: barColor, borderRadius: [6, 6, 0, 0] }
      }
    ]
  }
}

const chartRef = ref<HTMLDivElement | null>(null)
const variant = ref<OptionVariant>('A')
const lastBarValue = ref<number | null>(null)

// computed 每次返回新 option，触发 useEChart 内的深度 watch
const option = computed<EChartsOption>(() =>
  createOption(variant.value, lastBarValue.value)
)

useEChart(option, chartRef)

// 切换整套 option：验证 setOption 生效
const switchOption = () => {
  variant.value = variant.value === 'A' ? 'B' : 'A'
  lastBarValue.value = null
}

// 修改一个数据点：验证 option 局部变化也能触发更新
const updateLastBar = () => {
  lastBarValue.value = Math.round(40 + Math.random() * 160)
}
</script>

<template>
  <div class="demo-page">
    <header class="demo-toolbar">
      <div class="demo-title">
        <h1>useEChart 验收</h1>
        <p>柱状图渲染 / 窗口缩放自适应 / option 切换与更新</p>
      </div>
      <div class="demo-actions">
        <span class="demo-state">当前方案：{{ variant }}</span>
        <button type="button" @click="switchOption">切换 option</button>
        <button type="button" @click="updateLastBar">修改最后一根柱子</button>
      </div>
    </header>

    <main class="demo-chart-wrap">
      <div ref="chartRef" class="demo-chart"></div>
    </main>
  </div>
</template>

<style scoped>
.demo-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  color: #e5e7eb;
  background: #0b1220;
}

.demo-toolbar {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: #111827;
  border-bottom: 1px solid #374151;
}

.demo-title h1 {
  margin: 0 0 4px;
  font-size: 18px;
  color: #7dd3fc;
}

.demo-title p {
  margin: 0;
  font-size: 13px;
  color: #9ca3af;
}

.demo-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.demo-state {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: #fbbf24;
}

.demo-actions button {
  padding: 6px 14px;
  font-size: 13px;
  color: #e5e7eb;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.demo-actions button:hover {
  border-color: #38bdf8;
}

.demo-chart-wrap {
  flex: 1 1 auto;
  min-height: 0;
  padding: 20px 24px 24px;
}

.demo-chart {
  width: 100%;
  height: 100%;
  background: rgb(17 24 39 / 60%);
  border: 1px solid #1e4b8f;
  border-radius: 6px;
}
</style>
