/**
 * ECharts 按需引入配置。
 * 20 个组件中的 12 个图表类型由以下 9 个图表模块覆盖：
 * bar / stackedBar -> BarChart，line / area -> LineChart，doughnut / pie -> PieChart，
 * 其余 scatter / radar / gauge / funnel / heatmap / treemap 一一对应。
 * 业务组件统一从本文件导入 echarts，避免全量打包。
 */
import * as echarts from 'echarts/core'
import {
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  RadarChart,
  GaugeChart,
  FunnelChart,
  HeatmapChart,
  TreemapChart
} from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DatasetComponent,
  TransformComponent,
  VisualMapComponent,
  ToolboxComponent,
  DataZoomComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  RadarChart,
  GaugeChart,
  FunnelChart,
  HeatmapChart,
  TreemapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DatasetComponent,
  TransformComponent,
  VisualMapComponent,
  ToolboxComponent,
  DataZoomComponent,
  CanvasRenderer
])

export default echarts
export type { EChartsOption } from 'echarts'
