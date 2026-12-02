<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useCanvasScale } from './useCanvasScale'
import { useWidgetDrag, type WidgetRect } from './useWidgetDrag'

const containerRef = ref<HTMLElement | null>(null)
const widgetRef = ref<HTMLElement | null>(null)
const designWidth = ref(1920)
const designHeight = ref(1080)
const locked = ref(false)

const rect = reactive<WidgetRect>({ x: 160, y: 120, w: 480, h: 280 })

const { scale, screenStyle } = useCanvasScale(
  containerRef,
  designWidth,
  designHeight
)

useWidgetDrag({
  targetRef: widgetRef,
  rect,
  scale,
  designWidth,
  designHeight,
  locked
})

const frameText = computed(() => {
  return `x=${Math.round(rect.x)} y=${Math.round(rect.y)} w=${Math.round(rect.w)} h=${Math.round(rect.h)}`
})
</script>

<template>
  <div class="demo-page">
    <header class="demo-header">
      <span class="demo-indicator">当前缩放比例：{{ scale.toFixed(4) }}</span>
      <span class="demo-frame">组件：{{ frameText }}</span>
      <label class="demo-field">
        设计稿宽
        <input v-model.number="designWidth" type="number" min="1" step="1" />
      </label>
      <label class="demo-field">
        设计稿高
        <input v-model.number="designHeight" type="number" min="1" step="1" />
      </label>
      <label class="demo-field">
        <input v-model="locked" type="checkbox" />
        锁定
      </label>
      <span class="demo-hint">拖动组件移动；拖动边缘或四角缩放；逻辑坐标 10px 吸附</span>
    </header>

    <div ref="containerRef" class="demo-stage">
      <div class="demo-screen" :style="screenStyle">
        <div
          ref="widgetRef"
          class="demo-widget"
          :class="{ 'is-locked': locked }"
          :style="{
            left: `${rect.x}px`,
            top: `${rect.y}px`,
            width: `${rect.w}px`,
            height: `${rect.h}px`
          }"
        >
          <span class="demo-widget-text">{{ frameText }}</span>
        </div>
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
  gap: 20px;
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

.demo-frame {
  color: #fbbf24;
}

.demo-field {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.demo-field input[type='number'] {
  width: 88px;
  padding: 4px 8px;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: #e5e7eb;
  background: #111827;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.demo-field input[type='number']:focus {
  border-color: #38bdf8;
  outline: none;
}

.demo-field input[type='checkbox'] {
  accent-color: #38bdf8;
}

.demo-hint {
  color: #9ca3af;
}

.demo-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  background: #0f172a;
}

.demo-screen {
  box-sizing: border-box;
  overflow: hidden;
  background: #0b1a3a;
  border: 3px solid #38bdf8;
  box-shadow: 0 0 24px rgb(56 189 248 / 35%);
}

.demo-widget {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: rgb(56 189 248 / 18%);
  border: 2px solid #38bdf8;
  border-radius: 8px;
  cursor: move;
  touch-action: none;
  user-select: none;
}

.demo-widget.is-locked {
  border-color: #f59e0b;
  background: rgb(245 158 11 / 14%);
  cursor: not-allowed;
}

.demo-widget-text {
  padding: 0 12px;
  font-size: 24px;
  color: #e0f2fe;
  text-align: center;
  pointer-events: none;
}
</style>
