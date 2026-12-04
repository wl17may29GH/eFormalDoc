import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// 一般模式 (vite build)：線上版，輸出至 dist/，允許動態分塊。
// 離線模式 (vite build --mode offline)：輸出至 dist-offline/，所有程式碼（含 jspdf 動態載入的
// html2canvas / dompurify 等分塊）合併為單一 JS 檔，供 build_release.js 內嵌成可於 file:/// 雙擊開啟的單檔。
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline'
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
    ],
    build: offline
      ? {
          outDir: 'dist-offline',
          assetsInlineLimit: Number.MAX_SAFE_INTEGER,
          cssCodeSplit: false,
          modulePreload: false,
          chunkSizeWarningLimit: 2000,
          rolldownOptions: {
            output: {
              codeSplitting: false,
            },
          },
        }
      : {},
  }
})
