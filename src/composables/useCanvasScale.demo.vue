<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  useCanvasScale,
  type DesignPoint
} from './useCanvasScale'

const containerRef = ref<HTMLElement | null>(null)
const clickPoint = ref<DesignPoint | null>(null)
const viewportWidth = ref(0)
const viewportHeight = ref(0)
const designWidth = ref(DESIGN_WIDTH)
const designHeight = ref(DESIGN_HEIGHT)

const { scale, screenStyle, screenToDesign } = useCanvasScale(
  containerRef,
  designWidth,
  designHeight
)

const updateViewport = () => {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
}

onMounted(() => {
  updateViewport()
  window.addEventListener('resize', updateViewport)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewport)
})

const pointText = computed(() => {
  if (!clickPoint.value) {
    return '尚未点击'
  }
  return `(${Math.round(clickPoint.value.x)}, ${Math.round(clickPoint.value.y)})`
})

const handleCanvasClick = (event: MouseEvent) => {
  clickPoint.value = screenToDesign(event.clientX, event.clientY)
}
</script>

<template>
  <div class="demo-page">
    <header class="demo-header">
      <span class="demo-indicator">当前缩放比例：{{ scale.toFixed(4) }}</span>
      <span>设计稿：{{ designWidth }} × {{ designHeight }}</span>
      <label class="demo-field">
        设计稿宽
        <input v-model.number="designWidth" type="number" min="1" step="1" />
      </label>
      <label class="demo-field">
        设计稿高
        <input v-model.number="designHeight" type="number" min="1" step="1" />
      </label>
      <span>浏览器可视宽高：{{ viewportWidth }} × {{ viewportHeight }}</span>
      <span>点击画布坐标：{{ pointText }}</span>
    </header>

    <div ref="containerRef" class="demo-stage">
      <div class="demo-screen" :style="screenStyle" @click="handleCanvasClick">
        <p class="demo-tip">
          {{ designWidth }} × {{ designHeight }} 设计稿画布（点击任意位置查看换算坐标）
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  color: #e5e7eb;
  background: #111827;
}

.demo-header {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 24px;
  align-items: center;
  padding: 12px 20px;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  background: #1f2937;
  border-bottom: 1px solid #374151;
}

.demo-indicator {
  font-weight: 600;
  color: #7dd3fc;
}

.demo-field {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.demo-field input {
  width: 88px;
  padding: 4px 8px;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: #e5e7eb;
  background: #111827;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.demo-field input:focus {
  border-color: #38bdf8;
  outline: none;
}

.demo-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  background: #0f172a;
}

.demo-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: #0b1a3a;
  border: 3px solid #38bdf8;
  box-shadow: 0 0 24px rgb(56 189 248 / 35%);
  cursor: crosshair;
  user-select: none;
}

.demo-tip {
  margin: 0;
  font-size: 28px;
  color: #93c5fd;
  letter-spacing: 2px;
}
</style>
