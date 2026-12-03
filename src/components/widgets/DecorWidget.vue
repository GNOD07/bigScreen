<script setup lang="ts">
/**
 * 装饰组件：纯 CSS 角标边框，颜色继承 WidgetShell 的 color。
 */
import WidgetShell from '../WidgetShell.vue'
import type { AdapterResult, Widget } from '../../types/schema'

defineProps<{
  widget: Widget
  data: AdapterResult
}>()
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="decor-widget">
      <span class="decor-widget__corner decor-widget__corner--tl"></span>
      <span class="decor-widget__corner decor-widget__corner--tr"></span>
      <span class="decor-widget__corner decor-widget__corner--bl"></span>
      <span class="decor-widget__corner decor-widget__corner--br"></span>
      <span class="decor-widget__line"></span>
    </div>
  </WidgetShell>
</template>

<style scoped>
.decor-widget {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
}

.decor-widget__corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border-color: currentcolor;
  border-style: solid;
  border-width: 0;
  opacity: 0.9;
}

.decor-widget__corner--tl {
  top: 10px;
  left: 10px;
  border-top-width: 2px;
  border-left-width: 2px;
}

.decor-widget__corner--tr {
  top: 10px;
  right: 10px;
  border-top-width: 2px;
  border-right-width: 2px;
}

.decor-widget__corner--bl {
  bottom: 10px;
  left: 10px;
  border-bottom-width: 2px;
  border-left-width: 2px;
}

.decor-widget__corner--br {
  right: 10px;
  bottom: 10px;
  border-right-width: 2px;
  border-bottom-width: 2px;
}

.decor-widget__line {
  position: absolute;
  top: 10px;
  left: 50%;
  width: 40%;
  height: 1px;
  background: linear-gradient(90deg, transparent, currentcolor, transparent);
  opacity: 0.8;
  transform: translateX(-50%);
}
</style>
