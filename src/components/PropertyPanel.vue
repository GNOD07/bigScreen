<script setup lang="ts">
/**
 * 属性面板：位置 / 数据 / 样式三个 Tab。
 * 直接读写 Pinia store 中当前选中的 widget，修改实时反映到画布。
 */
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useScreenStore } from '../stores/screen'
import { Z_INDEX } from '../constants/zIndex'
import { parseScreenJson } from '../utils/screenImport'
import type {
  DemoDataConfig,
  RestDataConfig,
  StyleConfig
} from '../types/schema'

type TabKey = 'position' | 'data' | 'style'

const screenStore = useScreenStore()
const { widgets, selectedId } = storeToRefs(screenStore)

const activeTab = ref<TabKey>('position')

const selectedWidget = computed(
  () => widgets.value.find((item) => item.id === selectedId.value) ?? null
)
const hasSelection = computed(() => selectedWidget.value !== null)

// ---------- 位置 Tab ----------

const updateRect = (
  patch: Partial<{ x: number; y: number; w: number; h: number }>
) => {
  const widget = selectedWidget.value
  if (!widget) return
  screenStore.updateWidgetRect(widget.id, {
    x: patch.x ?? widget.x,
    y: patch.y ?? widget.y,
    w: patch.w ?? widget.w,
    h: patch.h ?? widget.h
  })
}

const rectX = computed({
  get: () => selectedWidget.value?.x ?? 0,
  set: (value: number) => {
    if (Number.isFinite(value)) updateRect({ x: Math.round(value) })
  }
})
const rectY = computed({
  get: () => selectedWidget.value?.y ?? 0,
  set: (value: number) => {
    if (Number.isFinite(value)) updateRect({ y: Math.round(value) })
  }
})
const rectW = computed({
  get: () => selectedWidget.value?.w ?? 0,
  set: (value: number) => {
    if (Number.isFinite(value)) updateRect({ w: Math.max(10, Math.round(value)) })
  }
})
const rectH = computed({
  get: () => selectedWidget.value?.h ?? 0,
  set: (value: number) => {
    if (Number.isFinite(value)) updateRect({ h: Math.max(10, Math.round(value)) })
  }
})

const widgetZ = computed({
  get: () => selectedWidget.value?.z ?? 1,
  set: (value: number) => {
    const widget = selectedWidget.value
    if (!widget || !Number.isFinite(value)) return
    screenStore.updateWidgetZ(widget.id, Math.max(1, Math.round(value)))
  }
})

const widgetLocked = computed({
  get: () => selectedWidget.value?.locked ?? false,
  set: (value: boolean) => {
    const widget = selectedWidget.value
    if (!widget || widget.locked === value) return
    screenStore.toggleLocked(widget.id)
  }
})

// ---------- 数据 Tab ----------

const demoConfig = computed<DemoDataConfig | null>(() => {
  const config = selectedWidget.value?.dataConfig
  return config && config.mode === 'demo' ? config : null
})
const restConfig = computed<RestDataConfig | null>(() => {
  const config = selectedWidget.value?.dataConfig
  return config && config.mode === 'rest' ? config : null
})

const modeValue = computed(() => selectedWidget.value?.dataConfig.mode ?? 'demo')

const updateDemo = (patch: Partial<DemoDataConfig>) => {
  const widget = selectedWidget.value
  if (!widget || widget.dataConfig.mode !== 'demo') return
  screenStore.updateWidgetDataConfig(widget.id, {
    ...widget.dataConfig,
    ...patch
  })
}

const updateRest = (patch: Partial<RestDataConfig>) => {
  const widget = selectedWidget.value
  if (!widget || widget.dataConfig.mode !== 'rest') return
  screenStore.updateWidgetDataConfig(widget.id, {
    ...widget.dataConfig,
    ...patch
  })
}

const onModeChange = (event: Event) => {
  const widget = selectedWidget.value
  if (!widget) return
  const mode = (event.target as HTMLSelectElement).value
  if (mode === widget.dataConfig.mode) return

  if (mode === 'demo') {
    const json = demoJsonText.value
    screenStore.updateWidgetDataConfig(widget.id, {
      mode: 'demo',
      source: json.trim() ? 'json' : 'builtin',
      builtinKey: 'sales_trend',
      json
    })
  } else {
    screenStore.updateWidgetDataConfig(widget.id, {
      mode: 'rest',
      url: '/api/mock/sales-trend',
      method: 'GET',
      refreshInterval: 0,
      fieldMap: {}
    })
  }
}

const onDemoSource = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  updateDemo({ source: value === 'builtin' ? 'builtin' : 'json' })
}

const onBuiltinKey = (event: Event) => {
  updateDemo({ builtinKey: (event.target as HTMLInputElement).value })
}

const onRestUrl = (event: Event) => {
  updateRest({ url: (event.target as HTMLInputElement).value })
}

const onRefreshInterval = (event: Event) => {
  const rawValue = (event.target as HTMLInputElement).value
  if (rawValue === '') return
  const value = Number(rawValue)
  if (Number.isFinite(value)) {
    updateRest({ refreshInterval: Math.max(0, value) })
  }
}

// demo JSON 先在本地编辑，解析通过后才写入 store
const demoJsonText = ref('')
const demoJsonError = ref('')

const syncDemoJson = () => {
  const config = demoConfig.value
  if (!config) {
    demoJsonText.value = ''
    demoJsonError.value = ''
    return
  }
  const json = config.json
  if (typeof json === 'string') {
    demoJsonText.value = json
  } else if (json && typeof json === 'object') {
    demoJsonText.value = JSON.stringify(json, null, 2)
  } else {
    demoJsonText.value = ''
  }
  demoJsonError.value = ''
}

watch(
  () => [
    selectedWidget.value?.id,
    selectedWidget.value?.dataConfig.mode,
    demoConfig.value?.source
  ],
  syncDemoJson,
  { immediate: true }
)

const onDemoJsonInput = (event: Event) => {
  const text = (event.target as HTMLTextAreaElement).value
  demoJsonText.value = text
  if (!text.trim()) {
    demoJsonError.value = ''
    updateDemo({ json: '' })
    return
  }
  try {
    JSON.parse(text)
  } catch (error) {
    demoJsonError.value = `JSON 格式错误：${(error as Error).message}`
    return
  }
  demoJsonError.value = ''
  updateDemo({ json: text })
}

// ---------- 样式 Tab ----------

const styleConfig = computed(() => selectedWidget.value?.styleConfig ?? null)
const privateConfig = computed<Record<string, unknown>>(
  () => (styleConfig.value?.private ?? {}) as Record<string, unknown>
)

const setStyle = (patch: Partial<StyleConfig>) => {
  const widget = selectedWidget.value
  if (!widget) return
  screenStore.updateWidgetStyle(widget.id, patch)
}

const setPrivate = (patch: Record<string, unknown>) => {
  const widget = selectedWidget.value
  if (!widget) return
  screenStore.updateWidgetPrivate(widget.id, patch)
}

const onStyleText = (
  key: 'backgroundColor' | 'borderColor' | 'color' | 'fontWeight',
  event: Event
) => {
  const value = (event.target as HTMLInputElement).value
  setStyle({ [key]: value } as Partial<StyleConfig>)
}

/**
 * 把任意 CSS 颜色转换为原生取色器可用的 #rrggbb。
 * 仅用于色块近似显示：rgba 只取 RGB 三通道并丢弃 alpha；
 * #rgb 展开为 #rrggbb；transparent / CSS 变量 / 空串等不可解析值回退为 #000000。
 */
const toColorInputValue = (value: string): string => {
  const text = value.trim()

  const shortHex = /^#([0-9a-fA-F]{3})$/.exec(text)
  if (shortHex) {
    const [r, g, b] = shortHex[1]
    return `#${r}${r}${g}${g}${b}${b}`
  }

  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text

  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(text)
  if (rgb) {
    const channels = rgb.slice(1, 4).map((channel) => {
      const parsed = Math.min(255, Math.max(0, Number(channel)))
      return parsed.toString(16).padStart(2, '0')
    })
    return `#${channels.join('')}`
  }

  return '#000000'
}

const onStyleNumber = (
  key: 'borderWidth' | 'borderRadius' | 'opacity' | 'fontSize',
  event: Event
) => {
  const rawValue = (event.target as HTMLInputElement).value
  setStyle({
    [key]: rawValue === '' ? undefined : Number(rawValue)
  } as Partial<StyleConfig>)
}

const onTextAlign = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  if (value === 'left' || value === 'center' || value === 'right') {
    setStyle({ textAlign: value })
  } else {
    setStyle({ textAlign: undefined })
  }
}

const onPrivateText = (key: string, event: Event) => {
  setPrivate({ [key]: (event.target as HTMLInputElement).value })
}

const onPrivateNumber = (key: string, event: Event) => {
  const rawValue = (event.target as HTMLInputElement).value
  setPrivate({ [key]: rawValue === '' ? undefined : Number(rawValue) })
}

const onBackgroundSize = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  if (value === 'auto' || value === 'cover' || value === 'contain') {
    setPrivate({ backgroundSize: value })
  } else {
    setPrivate({ backgroundSize: undefined })
  }
}

const lockFontSize = computed({
  get: () => privateConfig.value.lockFontSize === true,
  set: (value: boolean) => setPrivate({ lockFontSize: value })
})

const privateText = (key: string) => {
  const value = privateConfig.value[key]
  return typeof value === 'string' ? value : ''
}
const privateNumberText = (key: string) => {
  const value = privateConfig.value[key]
  return typeof value === 'number' ? String(value) : ''
}

// ---------- 导入整屏 JSON ----------

const importOpen = ref(false)
const importText = ref('')
const importErrors = ref<string[]>([])

const openImport = () => {
  importText.value = ''
  importErrors.value = []
  importOpen.value = true
}

const closeImport = () => {
  importOpen.value = false
}

const confirmImport = () => {
  const result = parseScreenJson(importText.value)
  if (!result.ok) {
    importErrors.value = result.errors
    return
  }
  importErrors.value = []
  screenStore.loadScreen(result.screen)
  importOpen.value = false
}
</script>

<template>
  <aside class="property-panel">
    <header class="pp-header">
      <h2>属性面板</h2>
      <button type="button" class="pp-import-btn" @click="openImport">
        导入整屏 JSON
      </button>
    </header>

    <p v-if="!hasSelection" class="pp-empty">请在画布中选中一个组件</p>

    <template v-else>
      <div class="pp-widget-info">
        <span class="pp-widget-type">{{ selectedWidget?.type }}</span>
        <span class="pp-widget-id">{{ selectedWidget?.id }}</span>
      </div>

      <nav class="pp-tabs">
        <button
          type="button"
          class="pp-tab"
          :class="{ 'is-active': activeTab === 'position' }"
          @click="activeTab = 'position'"
        >
          位置
        </button>
        <button
          type="button"
          class="pp-tab"
          :class="{ 'is-active': activeTab === 'data' }"
          @click="activeTab = 'data'"
        >
          数据
        </button>
        <button
          type="button"
          class="pp-tab"
          :class="{ 'is-active': activeTab === 'style' }"
          @click="activeTab = 'style'"
        >
          样式
        </button>
      </nav>

      <!-- 位置 -->
      <section v-if="activeTab === 'position'" class="pp-section">
        <div class="pp-grid">
          <label class="pp-field">
            X
            <input v-model.number="rectX" type="number" step="10" />
          </label>
          <label class="pp-field">
            Y
            <input v-model.number="rectY" type="number" step="10" />
          </label>
          <label class="pp-field">
            宽 W
            <input v-model.number="rectW" type="number" min="10" step="10" />
          </label>
          <label class="pp-field">
            高 H
            <input v-model.number="rectH" type="number" min="10" step="10" />
          </label>
          <label class="pp-field">
            层级 Z
            <input v-model.number="widgetZ" type="number" min="1" step="1" />
          </label>
        </div>
        <label class="pp-check">
          <input v-model="widgetLocked" type="checkbox" />
          锁定（不可拖拽/缩放）
        </label>
      </section>

      <!-- 数据 -->
      <section v-else-if="activeTab === 'data'" class="pp-section">
        <label class="pp-field">
          数据模式
          <select :value="modeValue" @change="onModeChange">
            <option value="demo">demo（示例数据）</option>
            <option value="rest">rest（接口）</option>
          </select>
        </label>

        <template v-if="demoConfig">
          <label class="pp-field">
            数据来源
            <select :value="demoConfig.source" @change="onDemoSource">
              <option value="builtin">内置数据集</option>
              <option value="json">自定义 JSON</option>
            </select>
          </label>

          <label v-if="demoConfig.source === 'builtin'" class="pp-field">
            内置数据集 key
            <input
              :value="demoConfig.builtinKey ?? ''"
              type="text"
              @input="onBuiltinKey"
            />
          </label>

          <label v-else class="pp-field">
            示例数据 JSON
            <textarea
              :value="demoJsonText"
              rows="9"
              spellcheck="false"
              @input="onDemoJsonInput"
            ></textarea>
          </label>
          <p v-if="demoJsonError" class="pp-error">{{ demoJsonError }}</p>
        </template>

        <template v-if="restConfig">
          <label class="pp-field">
            接口地址（相对路径）
            <input
              :value="restConfig.url"
              type="text"
              placeholder="/api/mock/sales-trend"
              @input="onRestUrl"
            />
          </label>
          <label class="pp-field">
            刷新间隔（秒，0 为不轮询）
            <input
              :value="restConfig.refreshInterval"
              type="number"
              min="0"
              step="1"
              @input="onRefreshInterval"
            />
          </label>
        </template>

        <p class="pp-hint">
          数据配置已写入 store；画布当前使用示例数据，步骤 9 接入 dataAdapter 后生效。
        </p>
      </section>

      <!-- 样式 -->
      <section v-else class="pp-section">
        <h3 class="pp-group-title">通用样式</h3>
        <div class="pp-grid">
          <label class="pp-field">
            背景色
            <div class="pp-color-row" style="display: flex; gap: 6px; align-items: center">
              <input
                class="pp-color-picker"
                type="color"
                :value="toColorInputValue(styleConfig?.backgroundColor ?? '')"
                @input="onStyleText('backgroundColor', $event)"
              />
              <input
                :value="styleConfig?.backgroundColor ?? ''"
                type="text"
                style="min-width: 0"
                placeholder="rgba(...) 或 #hex"
                @input="onStyleText('backgroundColor', $event)"
              />
            </div>
          </label>
          <label class="pp-field">
            边框色
            <div class="pp-color-row" style="display: flex; gap: 6px; align-items: center">
              <input
                class="pp-color-picker"
                type="color"
                :value="toColorInputValue(styleConfig?.borderColor ?? '')"
                @input="onStyleText('borderColor', $event)"
              />
              <input
                :value="styleConfig?.borderColor ?? ''"
                type="text"
                style="min-width: 0"
                @input="onStyleText('borderColor', $event)"
              />
            </div>
          </label>
          <label class="pp-field">
            边框宽（px）
            <input
              :value="styleConfig?.borderWidth ?? ''"
              type="number"
              min="0"
              step="1"
              @input="onStyleNumber('borderWidth', $event)"
            />
          </label>
          <label class="pp-field">
            圆角（px）
            <input
              :value="styleConfig?.borderRadius ?? ''"
              type="number"
              min="0"
              step="1"
              @input="onStyleNumber('borderRadius', $event)"
            />
          </label>
          <label class="pp-field">
            不透明度（0~1）
            <input
              :value="styleConfig?.opacity ?? ''"
              type="number"
              min="0"
              max="1"
              step="0.05"
              @input="onStyleNumber('opacity', $event)"
            />
          </label>
          <label class="pp-field">
            文字色
            <div class="pp-color-row" style="display: flex; gap: 6px; align-items: center">
              <input
                class="pp-color-picker"
                type="color"
                :value="toColorInputValue(styleConfig?.color ?? '')"
                @input="onStyleText('color', $event)"
              />
              <input
                :value="styleConfig?.color ?? ''"
                type="text"
                style="min-width: 0"
                @input="onStyleText('color', $event)"
              />
            </div>
          </label>
          <label class="pp-field">
            字号（基准 px）
            <input
              :value="styleConfig?.fontSize ?? ''"
              type="number"
              min="1"
              step="1"
              @input="onStyleNumber('fontSize', $event)"
            />
          </label>
          <label class="pp-field">
            字重
            <input
              :value="styleConfig?.fontWeight ?? ''"
              type="text"
              placeholder="700 / bold"
              @input="onStyleText('fontWeight', $event)"
            />
          </label>
          <label class="pp-field">
            水平对齐
            <select :value="styleConfig?.textAlign ?? ''" @change="onTextAlign">
              <option value="">默认</option>
              <option value="left">左对齐</option>
              <option value="center">居中</option>
              <option value="right">右对齐</option>
            </select>
          </label>
        </div>

        <label class="pp-check">
          <input v-model="lockFontSize" type="checkbox" />
          锁定字号（信息类组件不随尺寸缩放）
        </label>

        <h3 class="pp-group-title">扩展样式（private）</h3>
        <div class="pp-grid">
          <label class="pp-field pp-field--full">
            组件标题
            <input
              :value="privateText('title')"
              type="text"
              placeholder="显示在卡片顶部"
              @input="onPrivateText('title', $event)"
            />
          </label>
          <label class="pp-field pp-field--full">
            背景图 URL
            <input
              :value="privateText('backgroundImage')"
              type="text"
              @input="onPrivateText('backgroundImage', $event)"
            />
          </label>
          <label class="pp-field">
            背景图填充
            <select
              :value="privateText('backgroundSize')"
              @change="onBackgroundSize"
            >
              <option value="">默认</option>
              <option value="auto">auto</option>
              <option value="cover">cover</option>
              <option value="contain">contain</option>
            </select>
          </label>
          <label class="pp-field pp-field--full">
            九宫格边框图 URL
            <input
              :value="privateText('borderImageSource')"
              type="text"
              @input="onPrivateText('borderImageSource', $event)"
            />
          </label>
          <label class="pp-field">
            九宫格切片（px）
            <input
              :value="privateNumberText('borderImageSlice')"
              type="number"
              min="0"
              step="1"
              @input="onPrivateNumber('borderImageSlice', $event)"
            />
          </label>
          <label class="pp-field pp-field--full">
            字体族
            <input
              :value="privateText('fontFamily')"
              type="text"
              @input="onPrivateText('fontFamily', $event)"
            />
          </label>
        </div>
      </section>
    </template>

    <Teleport to="body">
      <div
        v-if="importOpen"
        class="pp-modal"
        :style="{ zIndex: Z_INDEX.MODAL }"
        @click.self="closeImport"
      >
        <div class="pp-modal__dialog">
          <h3>导入整屏 JSON</h3>
          <p class="pp-hint">
            需包含 id / name / width / height / widgets；widgets 每项需有
            type / x / y / w / h 与 dataConfig.mode（demo 或 rest）。校验失败不会写入。
          </p>
          <textarea
            v-model="importText"
            rows="12"
            spellcheck="false"
            placeholder='{"id":"screen_1","name":"示例","width":1920,"height":1080,"widgets":[...]}'
          ></textarea>
          <ul v-if="importErrors.length > 0" class="pp-error-list">
            <li v-for="(error, index) in importErrors" :key="index">
              {{ error }}
            </li>
          </ul>
          <div class="pp-modal__actions">
            <button type="button" class="pp-btn" @click="closeImport">
              取消
            </button>
            <button
              type="button"
              class="pp-btn pp-btn--primary"
              @click="confirmImport"
            >
              校验并导入
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </aside>
</template>

<style scoped>
.property-panel {
  flex: 0 0 360px;
  width: 360px;
  height: 100%;
  padding: 16px 16px 40px;
  overflow-y: auto;
  color: #e5e7eb;
  background: #111827;
  border-left: 1px solid #374151;
}

.pp-header {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.pp-header h2 {
  margin: 0;
  font-size: 16px;
  color: #7dd3fc;
}

.pp-import-btn {
  padding: 6px 10px;
  font-size: 12px;
  color: #e5e7eb;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.pp-import-btn:hover {
  border-color: #38bdf8;
}

.pp-empty {
  font-size: 13px;
  color: #9ca3af;
}

.pp-widget-info {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
  font-size: 12px;
}

.pp-widget-type {
  padding: 2px 8px;
  color: #0b1220;
  background: #7dd3fc;
  border-radius: 4px;
}

.pp-widget-id {
  overflow: hidden;
  color: #9ca3af;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pp-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: 14px;
  background: #0f172a;
  border-radius: 6px;
}

.pp-tab {
  flex: 1 1 0;
  padding: 6px 0;
  font-size: 13px;
  color: #9ca3af;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 4px;
}

.pp-tab.is-active {
  color: #0b1220;
  background: #38bdf8;
}

.pp-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pp-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.pp-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #9ca3af;
}

.pp-field--full {
  grid-column: 1 / -1;
}

.pp-field input,
.pp-field select,
.pp-field textarea,
.pp-modal textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 12px;
  color: #e5e7eb;
  background: #0f172a;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.pp-field textarea,
.pp-modal textarea {
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  line-height: 1.5;
  resize: vertical;
}

/* 原生取色器色块：覆盖 .pp-field input 的 width: 100%，不与文本框抢整行 */
.pp-field input.pp-color-picker {
  flex: 0 0 auto;
  width: 40px;
  height: 34px;
  padding: 2px;
  cursor: pointer;
}

.pp-field input:focus,
.pp-field select:focus,
.pp-field textarea:focus,
.pp-modal textarea:focus {
  border-color: #38bdf8;
  outline: none;
}

.pp-check {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: #d1d5db;
}

.pp-check input {
  accent-color: #38bdf8;
}

.pp-group-title {
  margin: 6px 0 0;
  font-size: 13px;
  color: #fbbf24;
}

.pp-hint {
  margin: 0;
  font-size: 11px;
  line-height: 1.6;
  color: #9ca3af;
}

.pp-error {
  margin: 0;
  font-size: 12px;
  color: #f87171;
}

.pp-error-list {
  max-height: 160px;
  padding-left: 18px;
  margin: 10px 0 0;
  overflow-y: auto;
  font-size: 12px;
  line-height: 1.6;
  color: #f87171;
}

.pp-modal {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(2, 6, 23, 0.6);
}

.pp-modal__dialog {
  box-sizing: border-box;
  width: min(640px, 92vw);
  max-height: 86vh;
  padding: 18px 20px;
  overflow-y: auto;
  color: #e5e7eb;
  background: #111827;
  border: 1px solid #374151;
  border-radius: 8px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
}

.pp-modal__dialog h3 {
  margin: 0 0 8px;
  font-size: 16px;
  color: #7dd3fc;
}

.pp-modal__actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 14px;
}

.pp-btn {
  padding: 7px 14px;
  font-size: 12px;
  color: #e5e7eb;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.pp-btn--primary {
  color: #0b1220;
  background: #38bdf8;
  border-color: #38bdf8;
}
</style>
