# 長庚大學線上公文製作系統（eFormalDoc）專案進度報告

> **最後更新日期**：2026-12-04  
> **GitHub 儲存庫**：`https://github.com/wl17may29GH/eFormalDoc.git`  
> **最新 Commit**：`c745861`（`main` 分支）  
> **正式網址（申請中）**：`ode.cgu.edu.tw` / GitHub Pages 線上版

---

## 一、目前專案進度總覽

本專案已完成「雙系統統一入口架構重構」，以純前端零伺服器上傳架構整合「線上公函製作系統」與「外包工作申請單檢核表系統」，並已完成多輪內部測試與公測意見修正。

| 模組 / 元件 | 目前版本 | 狀態 | 說明 |
| :--- | :--- | :--- | :--- |
| **中央門戶入口網** (`index.html`) | `v1.0` 正式版 | 🟢 已完成（第 2 次公測修正） | 完成更名、頁尾權責單位調整、刪除歷史版本列與文字精簡 |
| **線上公函製作系統** (`letters.html`) | `v1.0` 正式版（開發源 `letters_dev1.html`） | 🟢 穩定運作中 | 支援三類公函、全域字級調整、電子信箱欄位與密等以上解密條件選填 |
| **外包工作檢核表系統** (`outsourcing.html`) | `v1.0` 正式版（原始碼位於 `outsourcing/`） | 🟢 已完成第 3 次公測修正 | 修復編輯面板收合、填滿首頁動態分頁、PDF 獨立畫布匯出、新建清空與移除範例選單 |
| **歷史穩定封存版** (`index_beta6/7/7off.html`) | Beta 6 / Beta 7 / Beta 7off | 🟢 封存並同步維護 | 保持穩定不隨主架構異動，已同步補上密等以上「解密時間及條件」選填欄位 |
| **自動化編譯發布腳本** (`build_release.js`) | — | 🟢 運作中 | 支援一鍵建置 Vite 子專案、產出線上版／離線版單檔與中央入口網 |

---

## 二、已完成項目

### 1. 架構重構與版本控制規範建立
- **中央門戶建立**：建置 [index.html](index.html) 作為系統統一入口網，整合導向 `letters.html` 與 `outsourcing.html`，並於兩大功能頁頂端導覽列提供返回入口首頁與跨系統切換按鈕。
- **方案 A 單檔發布 ＋ 數字編號版控（選項 2）**：
  - 線上發布檔：`index.html`、`letters.html`、`outsourcing.html`。
  - 里程碑與離線發布檔：`letters_v1.0.html`、`letters_v1.0_offline.html`、`outsourcing_v1.0_offline.html`。
  - 公函系統開發檔：`letters_dev1.html` / `app_letters_dev1.js`。
  - 歷史穩定封存：`index_beta6.html`（開發）、`index_beta7.html`（線上）、`index_beta7off.html`（離線）。
- **整併與清理**：移除過渡版本（Beta 8 / Beta 9 / Beta 9off）與獨立的 `Outsourcingcheck` 分散專案，統一納入 `eFormalDoc` 主儲存庫管理。

### 2. 中央門戶入口網（`index.html`）
- **第 2 次公測修正已完成**：
  - 頁首與頁尾系統中文名稱統一更名為「長庚大學 線上公文製作系統」。
  - 頁尾權責資訊更新為「業管單位：長庚大學秘書室、總務處」、「技術支援：長庚大學資訊中心」。
  - 刪除頁尾「歷史版本…」整行內容。
  - 精簡全頁文字說明，保留核心操作導引與「嚴格純前端架構 · 零資料上傳承諾」區塊。

### 3. 線上公函製作系統（`letters.html` / `letters_dev1.html` / `index_beta6~7`）
- **公文三大類別支援**：上行文（教育部函／稿）、校外平／下行文、校內業務接洽便函，具備欄位動態顯示／隱藏及空值防呆。
- **人因介面與編輯器體驗**：公文類別置頂、主旨說明優先置上、次要卡片智慧摺疊、全域編輯器字級切換（14px～24px 完整套用至標籤、註解、選單與輸入框）。
- **欄位與功能補強**：
  - 類別 1、2 公函聯絡資訊新增選填電子信箱欄位。
  - 選擇「密」等以上機密等級時，動態提供「解密時間及條件」選填欄位（同步更新於 `v1.0` 與歷史 `Beta 6 / Beta 7 / Beta 7off` 版本）。
  - 單檔離線版 `letters_v1.0_offline.html` 內嵌操作指南彈窗，支援完全斷網雙擊開啟。

### 4. 外包工作申請單作業檢核表系統（`outsourcing/`）
- **第 1 次修正（正式版規範調整）**：
  - 移除文件規範版本顯示，改由開發內部控管。
  - 共同項目 1（申請單時效）：勾選已提前即隱藏延遲說明；未勾選時動態顯示並要求填寫延遲原因。
  - 獨立項目（報價單／其他）：不一致時簡化為「差異原因及合理性說明：」並恢復正常字級；「其他」未勾選即完全隱藏，勾選後直接呈現輸入內容。
  - 刪除檢核須知第 2 項占比計算說明（改由系統自動計算）。
  - 加大「項目」欄寬至 `310px` 並設定 `white-space: nowrap`，確保套印單行顯示不折行。
  - 移除兩款直式版型切換，固定唯一 A4 橫式標準版型。
- **第 2 次修正（第 1 次公測回饋）**：
  - 所有備註與多筆資產說明加入 `white-space: pre-wrap`，完整保留使用者強制換行。
  - 於編輯面板與檢核須知明確加註「四捨五入」進位規則（金額取至整數元、年度維護費占比取至小數點後第 1 位百分比）。
  - 修復 Tailwind CSS v4 `oklch` 色彩造成 `html2canvas` 擷取失敗進而導致其他按鈕連帶失效的問題。
- **第 3 次修正（近期完成並經 Headless Chrome 自動化驗證）**：
  - **修復左側卡片收合失效**：於 `index.css` 加上 `.collapsible-card.collapsed .card-body-content { display: none !important; }`，並在 `FormControls.jsx` 各卡片綁定 `display` 狀態；修正「收合次要」按鈕不再強行展開「發包基本條件」區塊，確保五個區塊手動展開／收合與快捷按鈕全部正常。
  - **用滿首頁動態自動分頁**：重構 `A4PreviewLandscape.jsx` 的 `calculatePages`，改採依高度逐項累計排版的貪婪演算法，盡可能填滿第 1 頁（上限 `152mm`），僅將溢出項目移至第 2 頁與簽核欄合併排版，並支援跨頁類別儲存格動態 `rowSpan` 合併。
  - **修復下載 PDF 排版錯位**：重構 `pdfExport.js`，繞開預覽外層 `transform: scale(0.85)`、陰影與頁間距影響，改為複製 `.a4-page` 至 1:1 離線純白畫布並透過 `html2canvas`（`scale: 2`）+ `jsPDF` 逐頁精確填入 `297mm × 210mm` A4 橫式頁面。
  - **修復上方「新建」功能**：清空 `INITIAL_FORM_DATA` 內原本寫死的範例資料，點擊新建後徹底重設表單並寫入乾淨狀態至 `localStorage`。
  - **移除「載入範例」選單**：自 `HeaderNav.jsx` 與 `App.jsx` 移除測試用範例下拉選單。

---

## 三、待辦事項（To-Do）

1. **建立雙系統公文與外包案例範本庫**（優先度：高，待業務案例蒐集完成後執行）
   - 蒐集秘書室、總務處與各單位實際核定通過的代表性公函與外包申請案例。
   - 待案例備齊後，重新設計並統一上線「線上公函系統」與「外包檢核表系統」的標準範本庫功能。
2. **修正外包檢核表離線單檔版（`outsourcing_v1.0_offline.html`）與分塊設定**（優先度：高）
   - 調整 `build_release.js` 與 `outsourcing/vite.config.js`（例如導入 `vite-plugin-singlefile` 或改為單一 IIFE/Classic Bundle），解決離線單檔版內嵌 ES Module 語法與動態分塊無法直接在 `file:///` 離線執行的問題。
3. **校內正式網域部署與上線驗收**（優先度：中）
   - 配合資訊中心完成 `ode.cgu.edu.tw` DNS 指向與正式網頁伺服器部署。
   - 持續追蹤全校使用者於公開測試期間的瀏覽器相容性與表單細節回饋。
4. **工程程式碼與資產維護**（優先度：低）
   - 視需求評估是否清理根目錄測試截圖檔案（`screenshot_*.png`），維持儲存庫精簡。
   - 確認 [build_release.js](build_release.js) 為唯一標準發布腳本，評估淘汰舊版 [build_single_file.js](build_single_file.js)。

---

## 四、重要設計決策

| 決策領域 | 決策內容與理由 |
| :--- | :--- |
| **純前端零後端架構** | 全站（入口網、公函、外包檢核表）皆採用純前端實作，草稿僅存於本機 `LocalStorage`，完全不設置資料庫也不上傳伺服器，符合公文機敏資料資安要求。 |
| **新舊架構版控隔離** | 採用「方案 A（單檔免安裝發布）＋ 選項 2（數字開發版號）」：`letters_dev1` / `v1.0` 與既有穩定的 `index_beta6` / `index_beta7` / `index_beta7off` 隔離並行，確保改版期間舊版隨時可用。 |
| **外包系統技術選型與樣式隔離** | 外包檢核表系統採用 React 19 + Vite 獨立開發維護（位於 `outsourcing/`），透過 `build_release.js` 自動打包輸出至根目錄；A4 預覽區採純傳統 RGB/Hex 樣式定義，避免 Tailwind v4 的 `oklch` 色彩導致 `html2canvas` 解析崩潰。 |
| **外包表單排版規範** | 固定為唯一 **A4 橫式（`297mm × 210mm`）**、字級至少 **`14pt`**、項目欄寬加寬為 `310px` 防折行；分頁原則採「先填滿第 1 頁再延續第 2 頁」，不強制依共同／專屬類別切頁。 |
| **金額與占比進位規範** | 為避免合約與外包申請單尾數核對爭議，全面規定單價與總價運算採「四捨五入」取至整數元，年度維護費與固定資產取得價值占比則計算百分比後四捨五入至小數點後第 1 位。 |
| **PDF 匯出策略** | 支援雙重產出管道：標準「列印 / PDF」透過 `@media print` 強制 `transform: none` 輸出瀏覽器原生向量 PDF；「下載 PDF」改用離線 1:1 無縮放 DOM 複製搭配 `html2canvas` 與 `jsPDF`，避免畫面縮放（`scale(0.85)`）與陰影干擾。 |

---

## 五、已知問題與限制

1. **外包離線單檔版（`outsourcing_v1.0_offline.html`）目前尚無法直接離線運行**
   - **現象與原因**：檢查 `build_release.js` 與 Vite 建置輸出後確認，`outsourcing/dist/assets/index-*.js` 含有 ES Module 的 `import.meta` 及動態載入分塊（`purify.es-*.js`、`index.es-*.js`），而 `build_release.js` 產出 `outsourcing_v1.0_offline.html` 時僅將主 JS 包在一般 `<script>` 標籤內且未內嵌拆分的 chunk，實際開啟時會發生執行錯誤與依賴遺失。
   - **現有替代方案**：線上請直接使用 GitHub Pages 或 HTTP 伺服器開啟 `outsourcing.html`；真正離線環境需待完成 Vite Single-File / IIFE 打包整合後方可雙擊離線使用。
2. **`outsourcing.html` 直接以本機 `file:///` 開啟受限於瀏覽器 ES Module CORS**
   - **現象與原因**：`outsourcing.html` 載入 `<script type="module" crossorigin ...>`，現代瀏覽器基於安全限制會阻擋 `file:///` 協定載入本地 ES Module 腳本；必須透過 GitHub Pages、校內 HTTP 伺服器或本機 HTTP Server（如 `http://localhost`）開啟方能正常執行。
3. **Vite 建置存在單一大檔案警告（Chunk Size > 500 kB）**
   - **現象與原因**：因 `outsourcing` 打包了 `jspdf`、`html2canvas` 與 `lucide-react`，主 JS bundle（`index-*.js`）未壓縮前約 `887 kB`（gzip 後約 `262 kB`），建置時會出現 `chunkSizeWarningLimit` 警告。在 `outsourcing.html` 線上執行可正常載入，但後續若要產出真正的離線單檔版，將需要配合 single-file 打包設定一併規劃。
4. **外包檢核表動態分頁高度目前採估算機制**
   - **現象與原因**：`calculatePages()` 依據每行字數（約 24 字元／行）與項目數量估算 `mm` 高度，於一般標楷體／微軟正黑體顯示下皆能正確填滿第 1 頁；惟若使用者在單欄輸入大量連續寬字元或特殊符號導致實際行高大於估算值時，仍可能微幅壓縮底部邊距，待後續長期觀察若確實發生再改為真實 DOM `offsetHeight` 量測分頁。
5. **跨頁列印中文字型外觀差異**
   - **現象與原因**：表單預設指定 `"Times New Roman", "DFKai-SB", "BiauKai", "標楷體"`，在具備標楷體的 Windows 環境（無論瀏覽器列印或下載 PDF）可完美呈現標楷體；若使用者於 macOS / Linux 且未安裝對應字體時，「下載 PDF」透過 Canvas 點陣渲染會退回系統黑體（`Microsoft JhengHei` / `Noto Sans TC`）。
