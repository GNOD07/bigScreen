<script setup lang="ts">
/**
 * 编辑器画布：1920x1080 设计稿自适应，遍历 store.widgets 渲染组件。
 * 步骤 11 起数据统一由 dataAdapter.fetchWidgetData 按每个组件的 dataConfig 拉取，
 * rest 模式按 refreshInterval 轮询；图表类消费 normalized，信息类消费 raw。
 */
import {
  computed,
  onUnmounted,
  reactive,
  ref,
  watch,
  type CSSProperties
} from 'vue'
import { storeToRefs } from 'pinia'
import EditorWidget from './EditorWidget.vue'
import { Z_INDEX } from '../constants/zIndex'
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  useCanvasScale
} from '../composables/useCanvasScale'
import { fetchWidgetData } from '../composables/dataAdapter'
import { useScreenStore } from '../stores/screen'
import type { AdapterResult, ScreenConfig, Widget } from '../types/schema'

const props = withDefaults(
  defineProps<{
    /** 屏幕配置：宽高与背景；不传时使用 1920x1080 默认值 */
    screen?: Pick<ScreenConfig, 'width' | 'height' | 'background'>
  }>(),
  {
    screen: () => ({
      width: DESIGN_WIDTH,
      height: DESIGN_HEIGHT,
      background: { color: '#0b1a3a' }
    })
  }
)

// ------- store 与画布缩放 -------

const screenStore = useScreenStore()
const { widgets, selectedId } = storeToRefs(screenStore)

// ------- 数据链路：widget.id → AdapterResult -------

/** 空结果：没有数据时组件显示空态，不回退任何手工示例数据 */
const emptyAdapterResult = (): AdapterResult => ({
  normalized: { categories: [], series: [] },
  raw: {}
})

/** 组件 id → 适配器结果，模板据此渲染 */
const widgetData = reactive<Record<string, AdapterResult>>({})

/** 组件 id → dataConfig 序列化签名，只有配置真的变化才重新请求 */
const configSignatures = new Map<string, string>()

/** 组件 id → 轮询定时器（rest 模式 refreshInterval > 0 时创建） */
const pollTimers = new Map<string, ReturnType<typeof setInterval>>()

/** 组件 id → 最新请求序号，防止旧响应覆盖新配置的结果 */
const requestSeqs = new Map<string, number>()

const clearPollTimer = (id: string) => {
  const timer = pollTimers.get(id)
  if (timer !== undefined) {
    clearInterval(timer)
    pollTimers.delete(id)
  }
}

const loadWidgetData = async (widget: Widget) => {
  const id = widget.id
  const seq = (requestSeqs.get(id) ?? 0) + 1
  requestSeqs.set(id, seq)

  let result: AdapterResult
  try {
    result = await fetchWidgetData(widget.dataConfig)
  } catch {
    // 适配器内部已处理接口失败回退，这里只兜底未预期异常
    result = emptyAdapterResult()
  }

  // 请求期间组件被移除或 dataConfig 再次变化：丢弃过期结果
  if (requestSeqs.get(id) !== seq) return
  widgetData[id] = result
}

const startPolling = (widget: Widget) => {
  const config = widget.dataConfig
  if (
    config.mode !== 'rest' ||
    !Number.isFinite(config.refreshInterval) ||
    config.refreshInterval <= 0
  ) {
    return
  }

  const intervalMs = config.refreshInterval * 1000
  pollTimers.set(
    widget.id,
    setInterval(() => {
      void loadWidgetData(widget)
    }, intervalMs)
  )
}

/** 清理已移除组件的状态，并重新拉取 id 或 dataConfig 发生变化的组件 */
const syncAllWidgets = () => {
  const alive = new Set(widgets.value.map((widget) => widget.id))

  for (const id of [...pollTimers.keys()]) {
    if (!alive.has(id)) clearPollTimer(id)
  }
  for (const id of [...configSignatures.keys()]) {
    if (!alive.has(id)) configSignatures.delete(id)
  }
  for (const id of [...requestSeqs.keys()]) {
    if (!alive.has(id)) requestSeqs.delete(id)
  }
  for (const id of Object.keys(widgetData)) {
    if (!alive.has(id)) delete widgetData[id]
  }

  for (const widget of widgets.value) {
    const signature = JSON.stringify(widget.dataConfig)
    if (configSignatures.get(widget.id) === signature) continue
    configSignatures.set(widget.id, signature)
    // dataConfig 变化时先清掉旧轮询，再按新配置请求并重建定时器
    clearPollTimer(widget.id)
    void loadWidgetData(widget)
    startPolling(widget)
  }
}

// 只追踪 id 与 dataConfig：拖拽修改 x/y 不会触发重新请求；
// deep 让 dataConfig 内部字段变化也能被发现，immediate 负责首屏加载。
watch(
  () =>
    widgets.value.map((widget) => ({
      id: widget.id,
      dataConfig: widget.dataConfig
    })),
  syncAllWidgets,
  { deep: true, immediate: true }
)

onUnmounted(() => {
  for (const id of [...pollTimers.keys()]) clearPollTimer(id)
  requestSeqs.clear()
})

// ------- 画布缩放与选中状态 -------

const containerRef = ref<HTMLElement | null>(null)
const { scale, screenStyle } = useCanvasScale(
  containerRef,
  () => props.screen.width,
  () => props.screen.height
)

const screenBackgroundStyle = computed<CSSProperties>(() => {
  const background = props.screen.background
  return {
    backgroundColor: background.color,
    backgroundImage: background.image ? `url("${background.image}")` : undefined,
    backgroundSize: background.size,
    backgroundPosition: background.image ? 'center' : undefined,
    backgroundRepeat: background.image ? 'no-repeat' : undefined
  }
})

const selectedWidget = computed(
  () => widgets.value.find((item) => item.id === selectedId.value) ?? null
)

/** 选中描边覆盖层，随组件逻辑坐标同步 */
const selectionStyle = computed<CSSProperties | undefined>(() => {
  const item = selectedWidget.value
  if (!item) return undefined
  return {
    left: `${item.x}px`,
    top: `${item.y}px`,
    width: `${item.w}px`,
    height: `${item.h}px`,
    zIndex: Z_INDEX.SELECTION
  }
})
</script>

<template>
  <div ref="containerRef" class="editor-canvas">
    <div class="editor-screen" :style="[screenStyle, screenBackgroundStyle]">
      <EditorWidget
        v-for="widget in widgets"
        :key="widget.id"
        :widget="widget"
        :data="widgetData[widget.id] ?? emptyAdapterResult()"
        :scale="scale"
        :screen-width="screen.width"
        :screen-height="screen.height"
        @select="screenStore.selectWidget"
      />
      <div
        v-if="selectedWidget"
        class="editor-selection"
        :style="selectionStyle"
      />
    </div>
  </div>
</template>

<style scoped>
.editor-canvas {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0f172a;
}

.editor-screen {
  overflow: hidden;
  border: 2px solid rgba(56, 189, 248, 0.45);
  box-shadow: 0 0 32px rgba(56, 189, 248, 0.25);
}

/* interact.js 需要禁用浏览器默认手势与文本选择 */
.editor-screen :deep(.widget-shell) {
  cursor: move;
  touch-action: none;
  user-select: none;
}

.editor-selection {
  position: absolute;
  pointer-events: none;
  border: 2px solid #38bdf8;
  box-shadow:
    0 0 0 1px rgba(56, 189, 248, 0.35),
    0 0 18px rgba(56, 189, 248, 0.4);
}
</style>
