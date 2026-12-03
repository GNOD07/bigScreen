/**
 * 组件注册表：WidgetType → 组件实现。
 * 使用 Record<WidgetType, Component> 强制与冻结 Schema 的 20 种类型一一对应，
 * 少注册或多注册都会在类型检查阶段报错。
 */
import type { Component } from 'vue'
import type { WidgetType } from '../../types/schema'
import LineWidget from './LineWidget.vue'
import BarWidget from './BarWidget.vue'
import AreaWidget from './AreaWidget.vue'
import PieWidget from './PieWidget.vue'
import DoughnutWidget from './DoughnutWidget.vue'
import ScatterWidget from './ScatterWidget.vue'
import RadarWidget from './RadarWidget.vue'
import GaugeWidget from './GaugeWidget.vue'
import FunnelWidget from './FunnelWidget.vue'
import HeatmapWidget from './HeatmapWidget.vue'
import TreemapWidget from './TreemapWidget.vue'
import StackedBarWidget from './StackedBarWidget.vue'
import TextWidget from './TextWidget.vue'
import NumberWidget from './NumberWidget.vue'
import ClockWidget from './ClockWidget.vue'
import TableWidget from './TableWidget.vue'
import ProgressWidget from './ProgressWidget.vue'
import ImageWidget from './ImageWidget.vue'
import CarouselWidget from './CarouselWidget.vue'
import DecorWidget from './DecorWidget.vue'

export const widgetComponents: Record<WidgetType, Component> = {
  bar: BarWidget,
  line: LineWidget,
  area: AreaWidget,
  pie: PieWidget,
  doughnut: DoughnutWidget,
  scatter: ScatterWidget,
  radar: RadarWidget,
  gauge: GaugeWidget,
  funnel: FunnelWidget,
  heatmap: HeatmapWidget,
  treemap: TreemapWidget,
  stackedBar: StackedBarWidget,
  text: TextWidget,
  number: NumberWidget,
  clock: ClockWidget,
  table: TableWidget,
  progress: ProgressWidget,
  image: ImageWidget,
  carousel: CarouselWidget,
  decor: DecorWidget
}

export {
  LineWidget,
  BarWidget,
  AreaWidget,
  PieWidget,
  DoughnutWidget,
  ScatterWidget,
  RadarWidget,
  GaugeWidget,
  FunnelWidget,
  HeatmapWidget,
  TreemapWidget,
  StackedBarWidget,
  TextWidget,
  NumberWidget,
  ClockWidget,
  TableWidget,
  ProgressWidget,
  ImageWidget,
  CarouselWidget,
  DecorWidget
}
