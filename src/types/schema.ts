/** 20 种组件类型（12 图表 + 8 信息） */
export type WidgetType =
  // 图表类
  | 'bar' | 'line' | 'area' | 'pie' | 'doughnut' | 'scatter'
  | 'radar' | 'gauge' | 'funnel' | 'heatmap' | 'treemap' | 'stackedBar'
  // 信息类
  | 'text' | 'number' | 'clock' | 'table'
  | 'progress' | 'image' | 'carousel' | 'decor';

export type ThemeMode = 'dark' | 'light';

export interface ScreenBackground {
  /** CSS 颜色值，如 #0b1a3a */
  color: string;
  /** 背景图 URL（可选） */
  image?: string;
  size?: 'cover' | 'contain' | 'auto';
}

/** 整屏配置 */
export interface ScreenConfig {
  id: string;
  name: string;
  /** 逻辑宽度，默认 1920 */
  width: number;
  /** 逻辑高度，默认 1080 */
  height: number;
  background: ScreenBackground;
  theme: ThemeMode;
  widgets: Widget[];
  /** 最近更新时间，ISO 8601 */
  updatedAt?: string;
}

/** 组件样式；图表类可透传 echarts option 片段 */
export interface StyleConfig {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  opacity?: number;            // 0 ~ 1
  color?: string;              // 文字颜色
  fontSize?: number;
  fontWeight?: number | string;
  textAlign?: 'left' | 'center' | 'right';
  /** 图表类透传给 ECharts 的 option 子集 */
  echarts?: Record<string, unknown>;
  /** 组件私有扩展字段，不参与跨组件共享 */
  private?: Record<string, unknown>;
}

/** 字段映射：数据角色 → 数据路径（点路径，数组用 []） */
export interface FieldMap {
  /** 类目/维度字段，如 "data.items[].name" */
  category?: string;
  /** 数值字段，多系列时为数组 */
  value?: string | string[];
  /** 系列分组字段 */
  series?: string;
  unit?: string;
  [role: string]: string | string[] | undefined;
}

/** 演示数据：内置数据集或自定义 JSON */
export interface DemoDataConfig {
  mode: 'demo';
  source: 'builtin' | 'json';
  /** source 为 builtin 时使用预置数据集 key */
  builtinKey?: string;
  /** source 为 json 时为 JSON 字符串或对象 */
  json?: string | Record<string, unknown>;
}

/** REST 假接口数据 */
export interface RestDataConfig {
  mode: 'rest';
  /** 必须使用相对路径，如 /api/mock/sales-trend */
  url: string;
  method?: 'GET' | 'POST';
  /** 仅演示用，导出 JSON 前必须清空敏感头 */
  headers?: Record<string, string>;
  /** 轮询间隔（秒），0 表示不自动刷新 */
  refreshInterval: number;
  fieldMap: FieldMap;
}

export type DataConfig = DemoDataConfig | RestDataConfig;

/** 画布上的单个组件实例 */
export interface Widget {
  id: string;
  type: WidgetType;
  /** 相对画布左上角的逻辑坐标与尺寸（px） */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 层级，值越大越靠前 */
  z: number;
  styleConfig: StyleConfig;
  dataConfig: DataConfig;
  /** 锁定后不可拖拽/缩放 */
  locked: boolean;
}

/** dataAdapter 归一化后的图表数据形状 */
export interface NormalizedData {
  categories: string[];
  series: Array<{ name: string; values: number[]; unit?: string }>;
}

/** dataAdapter 统一返回结构：图表类消费 normalized，信息类消费 raw */
export interface AdapterResult {
  normalized: NormalizedData;
  raw: Record<string, unknown>;
}

/**
 * 字段路径说明：fieldMap 采用「点路径 + [] 数组展开」语法，
 * 如 "data.items[].amount" 表示先取 data.items 数组、再逐项取 amount。
 * 需单独实现 getValueByPath，不引入额外依赖。
 */
