import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 步骤 11：开发态把相对路径 /api 代理到本地 Express，前端代码不写死后端地址
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
})
