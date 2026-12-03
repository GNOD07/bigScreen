<script setup lang="ts">
/**
 * 步骤 7：编辑器画布集成。
 * 复用 useCanvasScale 做 1920x1080 设计稿自适应，遍历 store.widgets，
 * 按注册表渲染组件；拖拽/缩放由 EditorWidget 内的 useWidgetDrag 写回 store。
 */
import { computed, ref, type CSSProperties } from 'vue'
import { storeToRefs } from 'pinia'
import EditorWidget from './EditorWidget.vue'
import { Z_INDEX } from '../constants/zIndex'
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  useCanvasScale
} from '../composables/useCanvasScale'
import { useScreenStore } from '../stores/screen'
import type {
  AdapterResult,
  ScreenConfig,
  WidgetType
} from '../types/schema'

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

// ------- 手工示例数据（与步骤 6 验证页一致，步骤 9 由 dataAdapter 替换） -------

const trendData: AdapterResult = {
  normalized: {
    categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '销售额', values: [120, 156, 138, 190, 172, 210], unit: '万元' },
      { name: '目标', values: [130, 150, 160, 180, 190, 200], unit: '万元' }
    ]
  },
  raw: {}
}

const shareData: AdapterResult = {
  normalized: {
    categories: ['直销', '分销', '代理商', '线上', '其他'],
    series: [{ name: '销售占比', values: [35, 25, 18, 14, 8], unit: '%' }]
  },
  raw: {}
}

const scatterData: AdapterResult = {
  normalized: {
    categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '完成率', values: [82, 91, 76, 88, 95, 71], unit: '分' },
      { name: '满意度', values: [70, 85, 80, 92, 78, 84], unit: '分' }
    ]
  },
  raw: {}
}

const radarData: AdapterResult = {
  normalized: {
    categories: ['销售', '服务', '交付', '创新', '效率', '成本'],
    series: [
      { name: '本季度', values: [85, 92, 78, 65, 88, 70], unit: '分' },
      { name: '上季度', values: [75, 88, 70, 60, 80, 65], unit: '分' }
    ]
  },
  raw: {}
}

const gaugeData: AdapterResult = {
  normalized: {
    categories: ['完成率'],
    series: [{ name: '完成率', values: [68], unit: '%' }]
  },
  raw: {}
}

const funnelData: AdapterResult = {
  normalized: {
    categories: ['曝光', '点击', '加购', '下单', '支付'],
    series: [{ name: '转化人数', values: [1000, 720, 460, 260, 140], unit: '人' }]
  },
  raw: {}
}

const heatmapData: AdapterResult = {
  normalized: {
    categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '华东', values: [12, 18, 9, 22, 16, 25], unit: '单' },
      { name: '华南', values: [8, 14, 12, 18, 11, 20], unit: '单' },
      { name: '华北', values: [6, 9, 15, 12, 19, 14], unit: '单' }
    ]
  },
  raw: {}
}

const treemapData: AdapterResult = {
  normalized: {
    categories: ['华东', '华南', '华北', '西南', '东北', '西北'],
    series: [{ name: '销售额', values: [320, 280, 240, 190, 150, 120], unit: '万元' }]
  },
  raw: {}
}

const stackedBarData: AdapterResult = {
  normalized: {
    categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '线上', values: [50, 62, 70, 80, 90, 110], unit: '万元' },
      { name: '线下', values: [40, 46, 52, 58, 64, 72], unit: '万元' },
      { name: '代理', values: [20, 24, 28, 32, 36, 40], unit: '万元' }
    ]
  },
  raw: {}
}

const textData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: { content: '销售运营驾驶舱\n实时数据总览' }
}

const numberData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: {
    label: '累计销售额',
    value: 1234.5,
    unit: '万元',
    description: '较上季度 +18.6%'
  }
}

const clockData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: { label: '系统时间' }
}

const tableData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: {
    columns: ['区域', '销售额', '同比'],
    rows: [
      ['华东', '320', '+12%'],
      ['华南', '280', '+8%'],
      ['华北', '240', '-3%'],
      ['西南', '190', '+5%']
    ]
  }
}

const progressData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: { label: '年度目标完成率', value: 68, max: 100 }
}

// 示例图片（内联 SVG，避免外部资源依赖）
const makeImage = (from: string, to: string, label: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#g)"/>
  <circle cx="520" cy="80" r="120" fill="rgba(255,255,255,0.12)"/>
  <text x="320" y="200" text-anchor="middle" fill="#ffffff" font-size="44" font-family="sans-serif">${label}</text>
</svg>
`)}`

const sampleImageA = makeImage('#0ea5e9', '#1e3a8a', '华东区域')
const sampleImageB = makeImage('#a78bfa', '#4c1d95', '华南区域')
const sampleImageC = makeImage('#34d399', '#065f46', '华北区域')

const imageData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: { url: sampleImageA, alt: '华东区域示例图片' }
}

const carouselData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: {
    items: [
      { url: sampleImageA, title: '华东区域' },
      { url: sampleImageB, title: '华南区域' },
      { url: sampleImageC, title: '华北区域' }
    ]
  }
}

const decorData: AdapterResult = {
  normalized: { categories: [], series: [] },
  raw: {}
}

/** 类型 → 示例数据，保证 20 种组件都有可渲染的数据 */
const sampleData: Record<WidgetType, AdapterResult> = {
  bar: trendData,
  line: trendData,
  area: trendData,
  pie: shareData,
  doughnut: shareData,
  scatter: scatterData,
  radar: radarData,
  gauge: gaugeData,
  funnel: funnelData,
  heatmap: heatmapData,
  treemap: treemapData,
  stackedBar: stackedBarData,
  text: textData,
  number: numberData,
  clock: clockData,
  table: tableData,
  progress: progressData,
  image: imageData,
  carousel: carouselData,
  decor: decorData
}

// ------- store 与画布缩放 -------

const screenStore = useScreenStore()
const { widgets, selectedId } = storeToRefs(screenStore)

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
        :data="sampleData[widget.type]"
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
