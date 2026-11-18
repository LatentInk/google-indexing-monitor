import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  plugins:[tailwind()],
  build:{rollupOptions:{output:{manualChunks:{
    charts:['recharts'],
    react:['react','react-dom'],
  }}}},
})
