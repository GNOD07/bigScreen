<script setup lang="ts">
/**
 * 表格组件：读取 raw.columns（表头）与 raw.rows（二维数组）。
 */
import { computed } from 'vue'
import WidgetShell from '../WidgetShell.vue'
import { resolvedFontSize } from '../../utils/chartFont'
import type { AdapterResult, Widget } from '../../types/schema'

const props = defineProps<{
  widget: Widget
  data: AdapterResult
}>()

const columns = computed<string[]>(() => {
  const value = props.data.raw.columns
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
})

const rows = computed<string[][]>(() => {
  const value = props.data.raw.rows
  if (!Array.isArray(value)) return []
  return value
    .filter((row): row is unknown[] => Array.isArray(row))
    .map((row) => row.map((cell) => (cell === null || cell === undefined ? '' : String(cell))))
})

const fontSize = computed(() => resolvedFontSize(props.widget, 16))
</script>

<template>
  <WidgetShell :widget="widget">
    <div class="table-widget" :style="{ fontSize: `${fontSize}px` }">
      <table v-if="columns.length > 0 && rows.length > 0">
        <thead>
          <tr>
            <th v-for="(column, index) in columns" :key="index">{{ column }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
            <td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="table-widget__empty">暂无表格数据</p>
    </div>
  </WidgetShell>
</template>

<style scoped>
.table-widget {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: auto;
}

.table-widget table {
  width: 100%;
  font: inherit;
  font-size: 0.85em;
  border-collapse: collapse;
}

.table-widget th,
.table-widget td {
  padding: 6px 8px;
  text-align: left;
  white-space: nowrap;
  border-bottom: 1px solid rgba(148, 163, 184, 0.16);
}

.table-widget th {
  font-weight: 500;
  color: rgba(148, 163, 184, 0.95);
}

.table-widget tbody tr:last-child td {
  border-bottom: none;
}

.table-widget__empty {
  margin: 0;
  font: inherit;
  font-size: 0.85em;
  color: rgba(148, 163, 184, 0.7);
}
</style>
