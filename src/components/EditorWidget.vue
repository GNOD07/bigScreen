<script setup lang="ts">
/**
 * 画布中的单个组件实例：
 * 渲染注册表组件（组件内部已用 WidgetShell 包裹），
 * 并把 useWidgetDrag 的坐标变化实时写回 screen store。
 */
import { ref, type ComponentPublicInstance } from 'vue'
import { widgetComponents } from './widgets'
import { useWidgetDrag, type WidgetRect } from '../composables/useWidgetDrag'
import { useScreenStore } from '../stores/screen'
import type { AdapterResult, Widget } from '../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
  scale: number
  screenWidth: number
  screenHeight: number
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

const screenStore = useScreenStore()

/** 组件根元素即 WidgetShell 外壳，作为 interact.js 的操作目标 */
const targetRef = ref<HTMLElement | null>(null)

const bindTarget = (instance: ComponentPublicInstance | null) => {
  const root = instance?.$el
  targetRef.value = root instanceof HTMLElement ? root : null
}

/** 用访问器把 useWidgetDrag 对 rect 的每次写入同步到 store */
const commitRect = (patch: Partial<WidgetRect>) => {
  const current = props.widget
  screenStore.updateWidgetRect(current.id, {
    x: patch.x ?? current.x,
    y: patch.y ?? current.y,
    w: patch.w ?? current.w,
    h: patch.h ?? current.h
  })
}

const dragRect: WidgetRect = {
  get x() {
    return props.widget.x
  },
  set x(value: number) {
    commitRect({ x: value })
  },
  get y() {
    return props.widget.y
  },
  set y(value: number) {
    commitRect({ y: value })
  },
  get w() {
    return props.widget.w
  },
  set w(value: number) {
    commitRect({ w: value })
  },
  get h() {
    return props.widget.h
  },
  set h(value: number) {
    commitRect({ h: value })
  }
}

useWidgetDrag({
  targetRef,
  rect: dragRect,
  scale: () => props.scale,
  designWidth: () => props.screenWidth,
  designHeight: () => props.screenHeight,
  locked: () => props.widget.locked
})
</script>

<template>
  <component
    :is="widgetComponents[widget.type]"
    :ref="bindTarget"
    :widget="widget"
    :data="data"
    @pointerdown="emit('select', widget.id)"
  />
</template>
