import { createApp } from 'vue'
import App from './App.vue'
import { createAppRouter } from './router.js'
import './styles/theme.css'
import { initTheme } from './composables/useTheme.js'

initTheme()

createApp(App).use(createAppRouter()).mount('#app')
