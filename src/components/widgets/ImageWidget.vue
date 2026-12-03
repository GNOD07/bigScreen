<script setup lang="ts">
/**
 * 图片组件：读取 raw.url 与 raw.alt。
 */
import { computed } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const url = computed(() => {
  const value = props.data.raw.url
  return typeof value === 'string' ? value : ''
})

const alt = computed(() => {
  const value = props.data.raw.alt
  return typeof value === 'string' ? value : ''
})

const fontSize = computed(() => resolvedFontSize(props.widget, 16))
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="image-widget" :style="{ fontSize: `${fontSize}px` }">
      <img v-if="url" class="image-widget__img" :src="url" :alt="alt" />
      <p v-else class="image-widget__empty">暂无图片数据</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.image-widget {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.image-widget__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-widget__empty {
  margin: 0;
  font: inherit;
  font-size: 0.85em;
  color: rgba(148, 163, 184, 0.7);
}
</style>
