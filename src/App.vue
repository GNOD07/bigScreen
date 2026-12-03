<script setup lang="ts">
// 步骤 7 验收：挂载编辑器画布，预置 4 个组件（2 图表 + 1 文本 + 1 表格）
import EditorCanvas from './components/EditorCanvas.vue'
import { useScreenStore } from './stores/screen'

const screenStore = useScreenStore()

// 开发态 HMR 会重新执行 setup，已有组件时不再重复预置
if (screenStore.widgets.length === 0) {
  screenStore.addWidget('bar')
  screenStore.addWidget('pie')
  screenStore.addWidget('text')
  const tableWidget = screenStore.addWidget('table')
  // 预置一个锁定组件，用于验收“锁定后拖不动”
  tableWidget.locked = true
  screenStore.selectWidget(screenStore.widgets[0].id)
}

/** 切换当前选中组件的锁定状态 */
const toggleSelectedLocked = () => {
  if (screenStore.selectedId) {
    screenStore.toggleLocked(screenStore.selectedId)
  }
}
</script>

<template>
  <div class="app-editor">
    <EditorCanvas />
    <div class="app-toolbar">
      <button
        type="button"
        class="app-btn"
        :disabled="!screenStore.selectedId"
        @click="toggleSelectedLocked"
      >
        锁定/解锁选中组件
      </button>
    </div>
  </div>
</template>

<style scoped>
.app-editor {
  position: relative;
  width: 100%;
  height: 100%;
}

.app-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 1000;
}

.app-btn {
  padding: 8px 14px;
  font-size: 13px;
  color: #e5e7eb;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.app-btn:hover:not(:disabled) {
  border-color: #38bdf8;
}

.app-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
