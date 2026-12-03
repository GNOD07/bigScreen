<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import WidgetShell from './WidgetShell.vue'
import { Z_INDEX } from '../constants/zIndex'
import { useCanvasScale } from '../composables/useCanvasScale'
import type { Widget } from '../types/schema'

const sampleBackgroundImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b1a3a"/>
      <stop offset="1" stop-color="#123c6e"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <circle cx="110" cy="90" r="70" fill="#2ea7ff" opacity="0.18"/>
  <circle cx="530" cy="300" r="120" fill="#38bdf8" opacity="0.10"/>
  <path d="M0 300 L640 120" stroke="#38bdf8" stroke-width="2" opacity="0.25"/>
</svg>
`)}`

const sampleBorderImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <g fill="none" stroke="#38bdf8" stroke-width="4">
    <path d="M6 34V6h28"/>
    <path d="M86 6h28v28"/>
    <path d="M114 86v28H86"/>
    <path d="M34 114H6V86"/>
  </g>
  <g stroke="#7dd3fc" stroke-width="6">
    <path d="M60 6v14M60 100v14M6 60h14M100 60h14"/>
  </g>
  <circle cx="60" cy="60" r="4" fill="#7dd3fc"/>
</svg>
`)}`

const widget = reactive<Widget>({
  id: 'demo_widget_shell_001',
  type: 'bar',
  x: 240,
  y: 160,
  w: 1200,
  h: 640,
  z: 1,
  locked: false,
  styleConfig: {
    backgroundColor: 'rgba(11, 26, 58, 0.88)',
    opacity: 1,
    borderColor: '#1e4b8f',
    borderWidth: 12,
    borderRadius: 8,
    color: '#e0f2fe',
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    private: {
      backgroundImage: sampleBackgroundImage,
      backgroundSize: 'cover',
      borderImageSource: sampleBorderImage,
      borderImageSlice: 30,
      fontFamily: "'Microsoft YaHei', 'PingFang SC', sans-serif"
    }
  },
  dataConfig: {
    mode: 'demo',
    source: 'builtin',
    builtinKey: 'sales_rank_top10'
  }
})

const containerRef = ref<HTMLElement | null>(null)
const { scale, screenStyle } = useCanvasScale(containerRef)

const privateStyle = computed<Record<string, unknown>>(() => {
  return (widget.styleConfig.private ?? {}) as Record<string, unknown>
})

const setPrivate = (key: string, value: unknown) => {
  widget.styleConfig.private = {
    ...(widget.styleConfig.private ?? {}),
    [key]: value
  }
}

const backgroundImage = computed({
  get: () => {
    const value = privateStyle.value.backgroundImage
    return typeof value === 'string' ? value : ''
  },
  set: (value: string) => setPrivate('backgroundImage', value)
})

const backgroundSize = computed({
  get: () => {
    const value = privateStyle.value.backgroundSize
    return value === 'cover' || value === 'contain' || value === 'auto'
      ? value
      : 'cover'
  },
  set: (value: string) => setPrivate('backgroundSize', value)
})

const borderImageSource = computed({
  get: () => {
    const value = privateStyle.value.borderImageSource
    return typeof value === 'string' ? value : ''
  },
  set: (value: string) => setPrivate('borderImageSource', value)
})

const borderImageSlice = computed({
  get: () => {
    const value = privateStyle.value.borderImageSlice
    return typeof value === 'number' ? value : 0
  },
  set: (value: number) => setPrivate('borderImageSlice', value)
})

const fontFamily = computed({
  get: () => {
    const value = privateStyle.value.fontFamily
    return typeof value === 'string' ? value : ''
  },
  set: (value: string) => setPrivate('fontFamily', value)
})

const textAlign = computed({
  get: () => widget.styleConfig.textAlign ?? 'left',
  set: (value: string) => {
    if (value === 'left' || value === 'center' || value === 'right') {
      widget.styleConfig.textAlign = value
    }
  }
})

const mockBars = [46, 68, 54, 86, 62, 74, 48, 58, 70]

const useSampleBackground = () => {
  backgroundImage.value = sampleBackgroundImage
}

const clearBackground = () => {
  backgroundImage.value = ''
}

const useSampleBorder = () => {
  borderImageSource.value = sampleBorderImage
}

const clearBorder = () => {
  borderImageSource.value = ''
}
</script>

<template>
  <div class="demo-page">
    <aside class="demo-panel">
      <h1>WidgetShell 样式验收</h1>
      <p class="demo-sub">当前 scale：{{ scale.toFixed(4) }}</p>

      <section>
        <h2>通用字段</h2>

        <label class="control">
          <span>backgroundColor</span>
          <input v-model="widget.styleConfig.backgroundColor" type="color" />
        </label>

        <label class="control">
          <span>opacity：{{ Number(widget.styleConfig.opacity ?? 1).toFixed(2) }}</span>
          <input
            v-model.number="widget.styleConfig.opacity"
            type="range"
            min="0"
            max="1"
            step="0.05"
          />
        </label>

        <label class="control">
          <span>borderColor</span>
          <input v-model="widget.styleConfig.borderColor" type="color" />
        </label>

        <label class="control">
          <span>borderWidth（px）</span>
          <input
            v-model.number="widget.styleConfig.borderWidth"
            type="number"
            min="0"
            step="1"
          />
        </label>

        <label class="control">
          <span>borderRadius（px）</span>
          <input
            v-model.number="widget.styleConfig.borderRadius"
            type="number"
            min="0"
            step="1"
          />
        </label>

        <label class="control">
          <span>color</span>
          <input v-model="widget.styleConfig.color" type="color" />
        </label>

        <label class="control">
          <span>fontSize（px）</span>
          <input
            v-model.number="widget.styleConfig.fontSize"
            type="number"
            min="8"
            step="1"
          />
        </label>

        <label class="control">
          <span>fontWeight</span>
          <select v-model="widget.styleConfig.fontWeight">
            <option value="400">400</option>
            <option value="600">600</option>
            <option value="700">700</option>
            <option value="bold">bold</option>
          </select>
        </label>

        <label class="control">
          <span>textAlign</span>
          <select v-model="textAlign">
            <option value="left">left</option>
            <option value="center">center</option>
            <option value="right">right</option>
          </select>
        </label>
      </section>

      <section>
        <h2>private 扩展字段</h2>

        <div class="control">
          <span>private.backgroundImage</span>
          <input v-model="backgroundImage" type="text" />
          <div class="control-actions">
            <button type="button" @click="useSampleBackground">示例图</button>
            <button type="button" @click="clearBackground">清除</button>
          </div>
        </div>

        <div class="control">
          <span>private.backgroundSize</span>
          <select v-model="backgroundSize">
            <option value="cover">cover</option>
            <option value="contain">contain</option>
            <option value="auto">auto</option>
          </select>
        </div>

        <div class="control">
          <span>private.borderImageSource</span>
          <input v-model="borderImageSource" type="text" />
          <div class="control-actions">
            <button type="button" @click="useSampleBorder">示例边框图</button>
            <button type="button" @click="clearBorder">清除</button>
          </div>
        </div>

        <label class="control">
          <span>private.borderImageSlice</span>
          <input v-model.number="borderImageSlice" type="number" min="1" step="1" />
        </label>

        <label class="control">
          <span>private.fontFamily</span>
          <input v-model="fontFamily" type="text" />
        </label>
      </section>

      <section>
        <h2>组件状态</h2>
        <label class="control-check">
          <input v-model="widget.locked" type="checkbox" />
          locked（勾选后 WidgetShell 显示锁定标记）
        </label>
      </section>
    </aside>

    <main ref="containerRef" class="demo-preview">
      <div class="demo-preview-meta" :style="{ zIndex: Z_INDEX.TOOLBAR }">
        scale = {{ scale.toFixed(4) }}
      </div>
      <div class="demo-screen" :style="screenStyle">
        <WidgetShell :widget="widget">
          <div class="demo-content">
            <h3 class="demo-content-title">默认插槽：图表内容</h3>
            <p class="demo-content-hint">
              这段文字会跟随 color / fontSize / fontWeight / fontFamily / textAlign 变化
            </p>
            <div class="demo-bars">
              <span
                v-for="(height, index) in mockBars"
                :key="index"
                :style="{ height: `${height}%` }"
              ></span>
            </div>
          </div>
        </WidgetShell>
      </div>
    </main>
  </div>
</template>

<style scoped>
.demo-page {
  display: flex;
  height: 100%;
  overflow: hidden;
  color: #e5e7eb;
  background: #0b1220;
}

.demo-panel {
  flex: 0 0 400px;
  width: 400px;
  height: 100%;
  padding: 18px 20px 40px;
  overflow-y: auto;
  background: #111827;
  border-right: 1px solid #374151;
}

.demo-panel h1 {
  margin: 0 0 6px;
  font-size: 18px;
  color: #7dd3fc;
}

.demo-sub {
  margin: 0;
  font-size: 13px;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
}

.demo-panel section {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #374151;
}

.demo-panel h2 {
  margin: 0 0 4px;
  font-size: 14px;
  color: #fbbf24;
}

.control {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 12px;
  font-size: 13px;
  color: #9ca3af;
}

.control input[type='text'],
.control input[type='number'],
.control select {
  width: 100%;
  padding: 6px 8px;
  font: inherit;
  color: #e5e7eb;
  background: #0b1220;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.control input[type='number'] {
  font-variant-numeric: tabular-nums;
}

.control input[type='color'] {
  width: 100%;
  height: 32px;
  padding: 2px;
  background: #0b1220;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.control input[type='range'] {
  width: 100%;
  accent-color: #38bdf8;
}

.control select:focus,
.control input:focus {
  border-color: #38bdf8;
  outline: none;
}

.control-actions {
  display: flex;
  gap: 8px;
}

.control-actions button {
  padding: 4px 10px;
  font-size: 12px;
  color: #e5e7eb;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.control-actions button:hover {
  border-color: #38bdf8;
}

.control-check {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 12px;
  font-size: 13px;
  color: #9ca3af;
}

.control-check input {
  accent-color: #38bdf8;
}

.demo-preview {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background: #0f172a;
}

.demo-preview-meta {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: #7dd3fc;
  background: rgb(17 24 39 / 85%);
  border: 1px solid #1e4b8f;
  border-radius: 4px;
}

.demo-screen {
  box-sizing: border-box;
  background: #0b1a3a;
  border: 2px solid #1e4b8f;
}

.demo-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-sizing: border-box;
  height: 100%;
  padding: 48px;
}

.demo-content-title {
  margin: 0;
  font: inherit;
}

.demo-content-hint {
  margin: 0;
  font-size: 0.62em;
  opacity: 0.75;
}

.demo-bars {
  display: flex;
  flex: 1;
  gap: 16px;
  align-items: flex-end;
  padding-top: 20px;
}

.demo-bars span {
  flex: 1;
  background: linear-gradient(180deg, #7dd3fc, #2ea7ff);
  border-radius: 6px 6px 0 0;
  opacity: 0.85;
}
</style>
