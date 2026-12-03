<script setup lang="ts">
// 步骤 8 验收：编辑器画布与属性面板同屏显示
import { computed } from 'vue'
import EditorCanvas from './components/EditorCanvas.vue'
import PropertyPanel from './components/PropertyPanel.vue'
import { Z_INDEX } from './constants/zIndex'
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

/** 画布尺寸由 store 驱动；导入整屏 JSON 后会更新 */
const screenConfig = computed(() => ({
  width: screenStore.screenWidth,
  height: screenStore.screenHeight,
  background: { color: '#0b1a3a' }
}))

/** 切换当前选中组件的锁定状态 */
const toggleSelectedLocked = () => {
  if (screenStore.selectedId) {
    screenStore.toggleLocked(screenStore.selectedId)
  }
}
</script>

<template>
  <div class="app-layout">
    <div class="app-editor">
      <EditorCanvas :screen="screenConfig" />
      <div class="app-toolbar" :style="{ zIndex: Z_INDEX.TOOLBAR }">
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
    <PropertyPanel />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100%;
  overflow: hidden;
  background: #0b1220;
}

.app-editor {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
}

.app-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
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
