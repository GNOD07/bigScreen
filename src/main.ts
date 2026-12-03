import { createApp } from 'vue'
import App from './App.vue'
import pinia from './stores'
import { initScreenPersistence } from './stores/screen'
import './style.css'

const app = createApp(App)

app.use(pinia)
// 先恢复 localStorage 状态再挂载，避免 App.vue 的“空列表才预置”逻辑重复添加组件
initScreenPersistence()
app.mount('#app')
