<script setup lang="ts">
/**
 * 轮播组件：读取 raw.items（[{ url, title? }]），每 3 秒自动切换。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

interface CarouselItem {
  url: string
  title: string
}

const items = computed<CarouselItem[]>(() => {
  const value = props.data.raw.items
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    const url = typeof record.url === 'string' ? record.url : ''
    if (!url) return []
    const title = typeof record.title === 'string' ? record.title : ''
    return [{ url, title }]
  })
})

const fontSize = computed(() => resolvedFontSize(props.widget, 16))

const index = ref(0)
const current = computed(() => items.value[index.value] ?? null)

watch(items, () => {
  if (index.value >= items.value.length) {
    index.value = 0
  }
})

let timer: number | null = null

onMounted(() => {
  timer = window.setInterval(() => {
    if (items.value.length > 1) {
      index.value = (index.value + 1) % items.value.length
    }
  }, 3000)
})

onBeforeUnmount(() => {
  if (timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
})

const goTo = (target: number) => {
  index.value = target
}
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="carousel-widget" :style="{ fontSize: `${fontSize}px` }">
      <template v-if="current">
        <img class="carousel-widget__img" :src="current.url" :alt="current.title" />
        <p v-if="current.title" class="carousel-widget__title">{{ current.title }}</p>
        <div v-if="items.length > 1" class="carousel-widget__dots">
          <button
            v-for="(item, dotIndex) in items"
            :key="dotIndex"
            type="button"
            class="carousel-widget__dot"
            :class="{ 'is-active': dotIndex === index }"
            @click="goTo(dotIndex)"
          ></button>
        </div>
      </template>
      <p v-else class="carousel-widget__empty">暂无轮播数据</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.carousel-widget {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.carousel-widget__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.carousel-widget__title {
  position: absolute;
  right: 12px;
  bottom: 20px;
  left: 12px;
  margin: 0;
  font: inherit;
  font-size: 0.85em;
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
}

.carousel-widget__dots {
  position: absolute;
  bottom: 6px;
  left: 50%;
  display: flex;
  gap: 6px;
  transform: translateX(-50%);
}

.carousel-widget__dot {
  width: 8px;
  height: 8px;
  padding: 0;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.4);
  border: none;
  border-radius: 50%;
}

.carousel-widget__dot.is-active {
  background: #38bdf8;
}

.carousel-widget__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  margin: 0;
  font: inherit;
  font-size: 0.85em;
  color: rgba(148, 163, 184, 0.7);
}
</style>
