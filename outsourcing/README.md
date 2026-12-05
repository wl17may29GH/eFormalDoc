# 外包工作申請單作業檢核表（原始碼）

React 19 + Vite + Tailwind 4。正式發布檔由上層的 `build_release.js` 產生，請勿直接修改 `dist/`。

## 常用指令

```bash
npm install          # 安裝依賴
npm run dev          # 本機開發伺服器
npm run lint         # oxlint 檢查（僅 src/）
npm run build        # 線上版 → dist/（PDF 套件按需分塊載入）
npm run build -- --mode offline   # 離線版 → dist-offline/（單一 JS，供內嵌成離線單檔）
```

一般只需在專案根目錄執行 `node build_release.js`，會自動跑上述兩種建置，並產出 `outsourcing.html` 與 `outsourcing_v1.0_offline.html`。

## 目錄

- `src/App.jsx`：主畫面、驗證、匯出 PDF / JSON
- `src/components/FormControls.jsx`：左側填寫表單（卡片展開狀態）
- `src/components/form/`：各填寫卡片與共用元件（FormParts.jsx），樣式集中於 formControls.css
- `src/components/A4PreviewLandscape.jsx`：A4 橫式預覽與依實際高度自動分頁
- `src/constants/formPresets.js`：預設資料、發包目的選項
- `src/utils/validation.js`：檢核規則、資產合計與占比計算
- `src/utils/checklistItems.jsx`：A4 檢核表各項目內容
- `src/utils/pagination.js`：依實際高度分頁的演算法
- `src/utils/pdfExport.js`：PDF 匯出（html2canvas + jspdf，按需載入）
