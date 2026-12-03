<script setup lang="ts">
/**
 * 数字指标卡：读取 raw.label / raw.value / raw.unit / raw.description。
 */
import { computed } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const raw = computed(() => props.data.raw)

const label = computed(() =>
  typeof raw.value.label === 'string' ? raw.value.label : ''
)

const unit = computed(() =>
  typeof raw.value.unit === 'string' ? raw.value.unit : ''
)

const description = computed(() =>
  typeof raw.value.description === 'string' ? raw.value.description : ''
)

const displayValue = computed(() => {
  const value = raw.value.value
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
  }
  if (typeof value === 'string' && value) return value
  return '--'
})

const fontSize = computed(() => resolvedFontSize(props.widget, 16))
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="number-widget" :style="{ fontSize: `${fontSize}px` }">
      <p v-if="label" class="number-widget__label">{{ label }}</p>
      <p class="number-widget__value">
        <span class="number-widget__number">{{ displayValue }}</span>
        <span v-if="unit" class="number-widget__unit">{{ unit }}</span>
      </p>
      <p v-if="description" class="number-widget__desc">{{ description }}</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.number-widget {
  display: flex;
  flex-direction: column;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px 20px;
}

.number-widget p {
  margin: 0;
  font: inherit;
}

.number-widget__label {
  font-size: 0.85em;
  opacity: 0.7;
}

.number-widget__value {
  display: flex;
  gap: 6px;
  align-items: baseline;
  margin-top: 6px !important;
}

.number-widget__number {
  font-size: 2.2em;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.number-widget__unit {
  font-size: 0.9em;
  opacity: 0.75;
}

.number-widget__desc {
  margin-top: 8px !important;
  font-size: 0.75em;
  opacity: 0.65;
}
</style>
