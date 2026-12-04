<script setup lang="ts">
// 步骤 11：编辑器画布 + 属性面板 + 大屏保存/切换（后端 API）
import { computed, ref } from 'vue'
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

/** 画布尺寸与背景由 store 驱动；导入 JSON 或加载后端大屏后同步更新 */
const screenConfig = computed(() => ({
  width: screenStore.screenWidth,
  height: screenStore.screenHeight,
  background: screenStore.background
}))

// ---------- 大屏保存 / 切换 ----------

/** 保存与切换的即时反馈；接口失败时提示，但不清空当前画布 */
const saving = ref(false)
const actionMessage = ref('')
const actionFailed = ref(false)

/** 下拉选项：当前屏不在后端列表时补一个“本地草稿”项 */
const screenOptions = computed(() => {
  const list = screenStore.screens
  if (list.some((item) => item.id === screenStore.currentScreenId)) {
    return list
  }
  return [
    {
      id: screenStore.currentScreenId,
      name: `${screenStore.currentScreenName}（本地草稿）`
    },
    ...list
  ]
})

const onSwitchScreen = async (event: Event) => {
  const id = (event.target as HTMLSelectElement).value
  if (!id || id === screenStore.currentScreenId) return
  const ok = await screenStore.loadScreenById(id)
  actionFailed.value = !ok
  actionMessage.value = ok ? '' : '切换失败：后端不可用，保留当前画布'
}

const saveCurrentScreen = async () => {
  if (saving.value) return
  saving.value = true
  const ok = await screenStore.saveScreen()
  saving.value = false
  actionFailed.value = !ok
  actionMessage.value = ok ? '已保存到大屏后端' : '保存失败：后端不可用'
}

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
        <select
          class="app-select"
          :value="screenStore.currentScreenId"
          aria-label="切换大屏"
          @change="onSwitchScreen"
        >
          <option v-for="item in screenOptions" :key="item.id" :value="item.id">
            {{ item.name }}
          </option>
        </select>
        <button
          type="button"
          class="app-btn"
          :disabled="saving"
          @click="saveCurrentScreen"
        >
          {{ saving ? '保存中…' : '保存大屏' }}
        </button>
        <button
          type="button"
          class="app-btn"
          :disabled="!screenStore.selectedId"
          @click="toggleSelectedLocked"
        >
          锁定/解锁选中组件
        </button>
        <span
          v-if="actionMessage"
          class="app-status"
          :class="{ 'is-error': actionFailed }"
        >
          {{ actionMessage }}
        </span>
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
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.app-btn,
.app-select {
  padding: 8px 14px;
  font-family: inherit;
  font-size: 13px;
  color: #e5e7eb;
  cursor: pointer;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 4px;
}

.app-btn:hover:not(:disabled),
.app-select:hover {
  border-color: #38bdf8;
}

.app-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.app-status {
  padding: 6px 10px;
  font-size: 12px;
  color: #34d399;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(52, 211, 153, 0.4);
  border-radius: 4px;
}

.app-status.is-error {
  color: #f87171;
  border-color: rgba(248, 113, 113, 0.4);
}
</style>
