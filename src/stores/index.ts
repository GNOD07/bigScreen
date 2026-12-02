import { createPinia } from 'pinia'

/** 全局 Pinia 实例，在 main.ts 中注册；具体 store 随业务步骤新增 */
const pinia = createPinia()

export default pinia
