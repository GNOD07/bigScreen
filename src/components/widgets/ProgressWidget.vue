<script setup lang="ts">
/**
 * 进度条组件：读取 raw.label / raw.value / raw.max。
 */
import { computed } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const toNumber = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

const label = computed(() => {
  const value = props.data.raw.label
  return typeof value === 'string' && value ? value : '进度'
})

const value = computed(() => toNumber(props.data.raw.value, 0))

const max = computed(() => {
  const value = toNumber(props.data.raw.max, 100)
  return value > 0 ? value : 100
})

const percent = computed(() =>
  Math.min(100, Math.max(0, Math.round((value.value / max.value) * 100)))
)

const fontSize = computed(() => resolvedFontSize(props.widget, 16))
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="progress-widget" :style="{ fontSize: `${fontSize}px` }">
      <div class="progress-widget__head">
        <span class="progress-widget__label">{{ label }}</span>
        <span class="progress-widget__percent">{{ percent }}%</span>
      </div>
      <div class="progress-widget__track">
        <div class="progress-widget__fill" :style="{ width: `${percent}%` }"></div>
      </div>
      <p class="progress-widget__meta">{{ value }} / {{ max }}</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.progress-widget {
  display: flex;
  flex-direction: column;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px 20px;
}

.progress-widget__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 0.9em;
}

.progress-widget__label {
  opacity: 0.8;
}

.progress-widget__percent {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.progress-widget__track {
  height: 10px;
  margin-top: 10px;
  overflow: hidden;
  background: rgba(148, 163, 184, 0.2);
  border-radius: 999px;
}

.progress-widget__fill {
  height: 100%;
  background: linear-gradient(90deg, #2ea7ff, #7dd3fc);
  border-radius: inherit;
  transition: width 0.3s ease;
}

.progress-widget__meta {
  margin: 8px 0 0;
  font: inherit;
  font-size: 0.75em;
  font-variant-numeric: tabular-nums;
  opacity: 0.6;
}
</style>
