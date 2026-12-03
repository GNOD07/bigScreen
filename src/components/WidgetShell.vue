<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import { Z_INDEX } from '../constants/zIndex'
import type { Widget } from '../types/schema'

const props = defineProps<{
  widget: Widget
}>()

/**
 * 通用样式直接读 StyleConfig；扩展样式只从 private 读取。
 * 冻结的 StyleConfig 没有 backgroundImage / fontFamily / borderImage 字段，
 * 因此 private 统一按 Record<string, unknown> 访问，避免直接字段访问导致 TS 报错。
 */
/** 可选标题：只从 private 扩展字段读取，不进冻结 Schema */
const title = computed(() => {
  const privateStyle = (props.widget.styleConfig.private ?? {}) as Record<string, unknown>
  return typeof privateStyle.title === 'string' && privateStyle.title
    ? privateStyle.title
    : ''
})

const shellStyle = computed<CSSProperties>(() => {
  const style = props.widget.styleConfig
  const privateStyle = (style.private ?? {}) as Record<string, unknown>

  const backgroundImage =
    typeof privateStyle.backgroundImage === 'string' && privateStyle.backgroundImage
      ? `url("${privateStyle.backgroundImage}")`
      : undefined
  const backgroundSize =
    privateStyle.backgroundSize === 'cover' ||
    privateStyle.backgroundSize === 'contain' ||
    privateStyle.backgroundSize === 'auto'
      ? privateStyle.backgroundSize
      : undefined
  const borderImageSource =
    typeof privateStyle.borderImageSource === 'string' && privateStyle.borderImageSource
      ? `url("${privateStyle.borderImageSource}")`
      : undefined
  const borderImageSlice =
    typeof privateStyle.borderImageSlice === 'number'
      ? `${privateStyle.borderImageSlice}`
      : undefined
  const fontFamily =
    typeof privateStyle.fontFamily === 'string' && privateStyle.fontFamily
      ? privateStyle.fontFamily
      : undefined

  return {
    // 组件在画布中的位置与层级
    position: 'absolute',
    left: `${props.widget.x}px`,
    top: `${props.widget.y}px`,
    width: `${props.widget.w}px`,
    height: `${props.widget.h}px`,
    zIndex: props.widget.z,
    boxSizing: 'border-box',
    overflow: 'hidden',

    // 通用字段
    backgroundColor: style.backgroundColor,
    opacity: style.opacity,
    borderColor: style.borderColor,
    borderWidth:
      style.borderWidth !== undefined ? `${style.borderWidth}px` : undefined,
    borderStyle: style.borderWidth || borderImageSource ? 'solid' : undefined,
    borderRadius:
      style.borderRadius !== undefined ? `${style.borderRadius}px` : undefined,
    color: style.color,
    fontSize: style.fontSize !== undefined ? `${style.fontSize}px` : undefined,
    fontWeight: style.fontWeight as CSSProperties['fontWeight'],
    textAlign: style.textAlign,

    // private 扩展字段
    fontFamily,
    backgroundImage,
    backgroundSize,
    backgroundPosition: backgroundImage ? 'center' : undefined,
    backgroundRepeat: backgroundImage ? 'no-repeat' : undefined,
    // 九宫格边框：由 slice 切分四角与四边，stretch 只拉伸边和中心区域，角不拉伸
    borderImageSource,
    borderImageSlice,
    borderImageRepeat: borderImageSource ? 'stretch' : undefined
  }
})
</script>

<template>
  <div class="widget-shell" :style="shellStyle">
    <div v-if="title" class="widget-shell__title">{{ title }}</div>
    <div class="widget-shell__content">
      <slot />
    </div>
    <span
      v-if="widget.locked"
      class="widget-shell__lock"
      :style="{ zIndex: Z_INDEX.WIDGET }"
    >
      锁定
    </span>
  </div>
</template>

<style scoped>
.widget-shell {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.widget-shell__title {
  flex: 0 0 auto;
  box-sizing: border-box;
  height: 32px;
  padding: 0 12px;
  overflow: hidden;
  font-size: 0.9em;
  line-height: 32px;
  color: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.92;
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
}

.widget-shell__content {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  overflow: hidden;
}

.widget-shell__lock {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 2px 8px;
  font-size: 12px;
  line-height: 18px;
  color: #1f2937;
  background: #fbbf24;
  border-radius: 4px;
  pointer-events: none;
}
</style>
