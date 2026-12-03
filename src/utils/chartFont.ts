import type { Widget } from '../types/schema'

/** 字号基准宽度：与 store 新增组件的默认尺寸一致 */
export const FONT_BASE_W = 560

/** 字号基准高度：与 store 新增组件的默认尺寸一致 */
export const FONT_BASE_H = 320

/** 字号缩放下限：防止组件缩小后文字小到看不清 */
export const FONT_MIN_SCALE = 0.8

/** 字号缩放上限：防止组件放大后文字过大、挤压绘图区或溢出卡片 */
export const FONT_MAX_SCALE = 1.6

/**
 * ECharts 内绘制文字的字号随组件尺寸缩放。
 * 按宽高缩放比例的较小值缩放，避免宽扁组件文字过大；
 * 宽高非正数或非有限值时按基准尺寸处理。
 */
export function scaledFont(widget: Widget, base: number): number {
  const width =
    Number.isFinite(widget.w) && widget.w > 0 ? widget.w : FONT_BASE_W
  const height =
    Number.isFinite(widget.h) && widget.h > 0 ? widget.h : FONT_BASE_H

  const ratio = Math.min(width / FONT_BASE_W, height / FONT_BASE_H)
  const scale = Math.min(Math.max(ratio, FONT_MIN_SCALE), FONT_MAX_SCALE)

  return Math.round(base * scale)
}
