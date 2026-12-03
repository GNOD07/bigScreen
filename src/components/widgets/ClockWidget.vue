<script setup lang="ts">
/**
 * 时钟组件：显示系统当前时间，可选 raw.label 作为说明文字。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const now = ref(new Date())
let timer: number | null = null

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
})

const pad = (value: number) => String(value).padStart(2, '0')

const caption = computed(() => {
  const label = props.data.raw.label
  return typeof label === 'string' ? label : ''
})

const timeText = computed(() => {
  const date = now.value
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
})

const dateText = computed(() => {
  const date = now.value
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${weekdays[date.getDay()]}`
})

const fontSize = computed(() => resolvedFontSize(props.widget, 16))
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="clock-widget" :style="{ fontSize: `${fontSize}px` }">
      <p v-if="caption" class="clock-widget__caption">{{ caption }}</p>
      <p class="clock-widget__time">{{ timeText }}</p>
      <p class="clock-widget__date">{{ dateText }}</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.clock-widget {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px;
}

.clock-widget p {
  margin: 0;
  font: inherit;
}

.clock-widget__caption {
  font-size: 0.85em;
  opacity: 0.7;
}

.clock-widget__time {
  margin-top: 6px !important;
  font-size: 2.6em;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.clock-widget__date {
  margin-top: 8px !important;
  font-size: 0.8em;
  opacity: 0.7;
}
</style>
