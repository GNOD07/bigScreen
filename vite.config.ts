import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 步骤 2：仅保留最小可运行配置，后端代理等能力在对应步骤再加入
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173
  }
})
