<script setup lang="ts">
// 步骤 6c 验收用：网格渲染全部 20 个组件，验证注册表完整性与图表实例释放
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useCanvasScale } from '../../composables/useCanvasScale'
import type {
  AdapterResult,
  StyleConfig,
  Widget,
  WidgetType
} from '../../types/schema'
import { widgetComponents } from './index'

// 手工构造的各组件示例数据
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

// 网格布局：5 列 × 4 行，正好放下 20 个组件
const COLUMNS = 5
const CELL_W = 356
const CELL_H = 240
const GAP = 20
const MARGIN = 30

const gridPosition = (index: number) => ({
  x: MARGIN + (index % COLUMNS) * (CELL_W + GAP),
  y: MARGIN + Math.floor(index / COLUMNS) * (CELL_H + GAP)
})

const cardStyle = (overrides: StyleConfig = {}): StyleConfig => ({
  backgroundColor: 'rgba(15, 23, 42, 0.86)',
  borderColor: '#1e4b8f',
  borderWidth: 1,
  borderRadius: 8,
  opacity: 1,
  color: '#e0f2fe',
  fontSize: 13,
  ...overrides
})

const createWidget = (
  type: WidgetType,
  x: number,
  y: number,
  styleConfig: StyleConfig
): Widget => ({
  id: `demo_${type}`,
  type,
  x,
  y,
  w: CELL_W,
  h: CELL_H,
  z: 1,
  locked: false,
  styleConfig,
  dataConfig: { mode: 'demo', source: 'builtin', builtinKey: 'sales_trend' }
})

interface DemoItem {
  key: string
  label: string
  widget: Widget
  data: AdapterResult
}

const makeItem = (
  index: number,
  type: WidgetType,
  label: string,
  data: AdapterResult,
  styleOverrides: StyleConfig = {}
): DemoItem => {
  const position = gridPosition(index)
  return {
    key: type,
    label,
    widget: createWidget(
      type,
      position.x,
      position.y,
      cardStyle({
        ...styleOverrides,
        // 标题写入 private，并保留各组件已有的 private 扩展（如 text 的 fontFamily）
        private: { ...(styleOverrides.private ?? {}), title: label }
      })
    ),
    data
  }
}

const items: DemoItem[] = [
  makeItem(0, 'bar', '柱状图 bar', trendData),
  makeItem(1, 'line', '折线图 line', trendData),
  makeItem(2, 'area', '面积图 area', trendData),
  makeItem(3, 'pie', '饼图 pie', shareData),
  makeItem(4, 'doughnut', '环形图 doughnut', shareData),
  makeItem(5, 'scatter', '散点图 scatter', scatterData),
  makeItem(6, 'radar', '雷达图 radar', radarData),
  makeItem(7, 'gauge', '仪表盘 gauge', gaugeData, {
    backgroundColor: 'rgba(30, 27, 75, 0.75)'
  }),
  makeItem(8, 'funnel', '漏斗图 funnel', funnelData),
  makeItem(9, 'heatmap', '热力图 heatmap', heatmapData),
  makeItem(10, 'treemap', '矩形树图 treemap', treemapData),
  makeItem(11, 'stackedBar', '堆叠柱状图 stackedBar', stackedBarData),
  makeItem(12, 'text', '文本 text', textData, {
    color: '#7dd3fc',
    fontSize: 16,
    textAlign: 'center',
    private: { fontFamily: "'Georgia', 'STKaiti', serif" }
  }),
  makeItem(13, 'number', '数字指标卡 number', numberData, {
    backgroundColor: 'rgba(12, 74, 110, 0.5)',
    borderColor: '#0ea5e9',
    fontSize: 14
  }),
  makeItem(14, 'clock', '时钟 clock', clockData, {
    borderColor: '#a78bfa',
    fontSize: 14
  }),
  makeItem(15, 'table', '表格 table', tableData, {
    fontSize: 13
  }),
  makeItem(16, 'progress', '进度条 progress', progressData, {
    fontSize: 14
  }),
  makeItem(17, 'image', '图片 image', imageData, {
    borderColor: '#0ea5e9'
  }),
  makeItem(18, 'carousel', '轮播 carousel', carouselData, {
    borderColor: '#34d399'
  }),
  makeItem(19, 'decor', '装饰边框 decor', decorData, {
    backgroundColor: 'rgba(2, 6, 23, 0.5)',
    color: '#38bdf8'
  })
]

const registryCount = Object.keys(widgetComponents).length

const visibility = reactive<Record<string, boolean>>(
  Object.fromEntries(items.map((item) => [item.key, true]))
)

const visibleItems = computed(() => items.filter((item) => visibility[item.key]))

const previewRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
const { scale, screenStyle } = useCanvasScale(previewRef)

// 重新挂载全部组件：用于验证旧图表实例先 dispose 再重建
const renderKey = ref(0)
const remountAll = () => {
  renderKey.value += 1
}

// 通过 DOM 统计 canvas 数量：20 个组件中图表类共 12 个
const canvasCount = ref(0)
let mutationObserver: MutationObserver | null = null

const refreshCanvasCount = () => {
  canvasCount.value = stageRef.value
    ? stageRef.value.querySelectorAll('canvas').length
    : 0
}

onMounted(() => {
  refreshCanvasCount()
  if (stageRef.value && typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver(refreshCanvasCount)
    mutationObserver.observe(stageRef.value, { subtree: true, childList: true })
  }
})

onBeforeUnmount(() => {
  mutationObserver?.disconnect()
  mutationObserver = null
})

const removeAll = () => {
  for (const key of Object.keys(visibility)) {
    visibility[key] = false
  }
}

const restoreAll = () => {
  for (const key of Object.keys(visibility)) {
    visibility[key] = true
  }
}
</script>

<template>
  <div class="demo-page">
    <aside class="demo-panel">
      <h1>组件库验收（20/20）</h1>
      <p class="demo-sub">
        注册表：{{ registryCount }} 个 · canvas 实例：{{ canvasCount }}
      </p>
      <p class="demo-sub">scale：{{ scale.toFixed(3) }}</p>

      <section>
        <h2>批量操作</h2>
        <button type="button" class="demo-btn" @click="removeAll">
          移除全部组件
        </button>
        <button type="button" class="demo-btn" @click="restoreAll">
          恢复全部组件
        </button>
        <button type="button" class="demo-btn" @click="remountAll">
          重新挂载全部组件
        </button>
      </section>

      <p class="demo-hint">
        预期：20 个组件全部显示时 canvas 为 12（12 个图表组件，8 个信息组件无
        canvas）；移除后为 0；恢复或重新挂载后仍为 12，不累积。
        任一格子空白或报错即为该组件渲染失败。
      </p>
    </aside>

    <main ref="previewRef" class="demo-preview">
      <div ref="stageRef" class="demo-screen" :style="screenStyle">
        <component
          :is="widgetComponents[item.widget.type]"
          v-for="item in visibleItems"
          :key="`${item.key}-${renderKey}`"
          :widget="item.widget"
          :data="item.data"
        />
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
  flex: 0 0 320px;
  width: 320px;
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
  margin: 0 0 4px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: #9ca3af;
}

.demo-panel section {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #374151;
}

.demo-panel h2 {
  margin: 0 0 10px;
  font-size: 14px;
  color: #fbbf24;
}

.demo-btn {
  display: block;
  width: 100%;
  margin-top: 8px;
  padding: 8px 12px;
  font-size: 13px;
  color: #e5e7eb;
  text-align: left;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.demo-btn:hover {
  border-color: #38bdf8;
}

.demo-hint {
  margin-top: 18px;
  padding-top: 14px;
  font-size: 12px;
  line-height: 1.6;
  color: #9ca3af;
  border-top: 1px solid #374151;
}

.demo-preview {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background: #0f172a;
}

.demo-screen {
  background-color: #0b1220;
  background-image:
    radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.1), transparent 45%),
    linear-gradient(rgba(148, 163, 184, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 184, 0.05) 1px, transparent 1px);
  background-size: auto, 48px 48px, 48px 48px;
}
</style>
