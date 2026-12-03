<script setup lang="ts">
/**
 * 文本组件：从 data.raw.content 取文本，样式继承 WidgetShell。
 */
import { computed } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const content = computed(() => {
  const value = props.data.raw.content
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return ''
  return String(value)
})

const justifyContent = computed(() => {
  const align = props.widget.styleConfig.textAlign
  if (align === 'center') return 'center'
  if (align === 'right') return 'flex-end'
  return 'flex-start'
})

const fontSize = computed(() => resolvedFontSize(props.widget, 16))
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="text-widget" :style="{ justifyContent, fontSize: `${fontSize}px` }">
      <p class="text-widget__body">{{ content }}</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.text-widget {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 32px 40px;
}

.text-widget__body {
  width: 100%;
  margin: 0;
  font: inherit;
  line-height: 1.6;
  word-break: break-word;
  white-space: pre-wrap;
}
</style>
