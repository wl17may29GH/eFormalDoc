const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const vm = require('vm');

const baseDir = __dirname;
const templatesDir = path.join(baseDir, 'templates');

// 讀取 templates/ 內的樣板並代入 {{NAME}} 變數。
// 以函式回傳替換，代入內容中的 $ 符號不會被當成特殊替換字元；代入後的內容也不會再被掃描。
function renderTemplate(name, vars = {}) {
    const tpl = fs.readFileSync(path.join(templatesDir, name), 'utf-8').replace(/\r\n/g, '\n');
    return tpl.replace(/\{\{(\w+)\}\}/g, (match, key) => {
        if (!(key in vars)) throw new Error(`樣板 ${name} 缺少變數 ${key}`);
        return vars[key];
    });
}

console.log('=== 開始編譯長庚大學線上公文製作系統 (Portal + Letters + Outsourcing) ===\n');

// -------------------------------------------------------------
// 1. 自動建置外包檢核表子專案 (Vite App)
// -------------------------------------------------------------
const outsourcingDir = path.join(baseDir, 'outsourcing');
if (fs.existsSync(outsourcingDir)) {
    console.log('[1/4] 正在建置外包檢核表系統 (Vite App)...');
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    try {
        // 線上版 (dist/，允許動態分塊)
        execSync(`${npmCmd} run build`, { cwd: outsourcingDir, stdio: 'inherit', shell: true });
        // 離線版 (dist-offline/，單一 JS 檔，供內嵌成離線單檔)
        execSync(`${npmCmd} run build -- --mode offline`, { cwd: outsourcingDir, stdio: 'inherit', shell: true });
        console.log('      外包檢核表系統建置成功！\n');
    } catch (err) {
        console.warn('      [警告] outsourcing 建置警告，使用既有 dist:', err.message);
    }
}

// 從 Vite 產出的 index.html 解析入口 JS / CSS 檔名 (避免誤抓動態分塊檔)
function readViteEntry(dir) {
    const htmlPath = path.join(dir, 'index.html');
    if (!fs.existsSync(htmlPath)) return { css: '', js: '' };
    const html = fs.readFileSync(htmlPath, 'utf-8');
    const js = (html.match(/<script[^>]*src="\.\/assets\/([^"]+\.js)"/) || [])[1] || '';
    const css = (html.match(/<link[^>]*href="\.\/assets\/([^"]+\.css)"/) || [])[1] || '';
    return { css, js };
}

// 內嵌至 HTML 時，避免程式碼中的 </script 或 <!-- 字串提早結束 / 干擾 <script> 區塊
function escapeInlineScript(code) {
    return code.replace(/<\/script/gi, () => '<\\/script').replace(/<!--/g, () => '<\\!--');
}

const distDir = path.join(outsourcingDir, 'dist');
const offlineDistDir = path.join(outsourcingDir, 'dist-offline');
const { css: outsourcingCssFile, js: outsourcingJsFile } = readViteEntry(distDir);
const { css: offlineCssFile, js: offlineJsFile } = readViteEntry(offlineDistDir);

// -------------------------------------------------------------
// 2. 產出根目錄 outsourcing.html 及離線單檔版
// -------------------------------------------------------------
console.log('[2/4] 正在產出根目錄 outsourcing.html 及離線發布檔...');
if (outsourcingCssFile && outsourcingJsFile) {
    const outsourcingOnlineHtml = renderTemplate('outsourcing_online.html', { CSS_FILE: outsourcingCssFile, JS_FILE: outsourcingJsFile });
    fs.writeFileSync(path.join(baseDir, 'outsourcing.html'), outsourcingOnlineHtml, 'utf-8');
    console.log(`      ✓ outsourcing.html 產出完成 (${(Buffer.byteLength(outsourcingOnlineHtml) / 1024).toFixed(1)} KB)`);

}
if (offlineCssFile && offlineJsFile) {
    // 離線單檔版 (內嵌 CSS 與單一 JS，免連網零相依)
    // 使用內嵌 <script type="module">：內嵌 module 不受 file:/// CORS 限制，且支援 bundle 中的 import.meta
    const outCssContent = fs.readFileSync(path.join(offlineDistDir, 'assets', offlineCssFile), 'utf-8');
    const outJsContent = escapeInlineScript(fs.readFileSync(path.join(offlineDistDir, 'assets', offlineJsFile), 'utf-8'));
    const outsourcingOfflineHtml = renderTemplate('outsourcing_offline.html', { CSS: outCssContent, JS: outJsContent });
    fs.writeFileSync(path.join(baseDir, 'outsourcing_v1.0_offline.html'), outsourcingOfflineHtml, 'utf-8');
    console.log(`      ✓ outsourcing_v1.0_offline.html 產出完成 (${(Buffer.byteLength(outsourcingOfflineHtml) / 1024).toFixed(1)} KB)\n`);
}

// -------------------------------------------------------------
// 3. 編譯公函製作系統 (letters.html, letters_v1.0.html, letters_v1.0_offline.html)
// -------------------------------------------------------------
console.log('[3/4] 正在編譯公函製作系統發布版本...');
const devHtmlPath = path.join(baseDir, 'letters_dev1.html');
const devJsPath = path.join(baseDir, 'app_letters_dev1.js');
const cssPath = path.join(baseDir, 'index.css');
const guidePath = path.join(baseDir, 'user_guide_letters.html');
const lucidePath = path.join(baseDir, 'lucide.min.js');

const devHtml = fs.readFileSync(devHtmlPath, 'utf-8');
const css = fs.readFileSync(cssPath, 'utf-8');
const devJs = fs.readFileSync(devJsPath, 'utf-8');
const guideHtml = fs.readFileSync(guidePath, 'utf-8');
let lucideJs = '';
if (fs.existsSync(lucidePath)) {
    lucideJs = fs.readFileSync(lucidePath, 'utf-8');
}

// 由完整 lucide.min.js 產生「只含頁面實際用到圖示」的精簡版（完整版約 470 KB）：
// 逐字沿用 lucide 原始的 createIcons 與元素替換程式碼，只縮小圖示表，因此輸出的 SVG 與完整版一致。
function buildLucideSubset(lucideSrc, pageHtml) {
    const names = [...new Set([...pageHtml.matchAll(/data-lucide="([a-z0-9-]+)"/g)].map(m => m[1]))].sort();
    const ctx = {};
    ctx.window = ctx;
    ctx.self = ctx;
    vm.createContext(ctx);
    vm.runInContext(lucideSrc, ctx);
    const toPascal = name => name.split(/[-_ ]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
    const icons = {};
    for (const name of names) {
        const key = toPascal(name);
        if (!ctx.lucide[key]) throw new Error(`lucide 找不到圖示：${name}`);
        icons[key] = ctx.lucide[key];
    }
    const helpersStart = lucideSrc.indexOf('const l={xmlns');
    const helpersEnd = lucideSrc.indexOf(',hh=[', helpersStart);
    const createStart = lucideSrc.indexOf('const sw=(');
    const createEnd = lucideSrc.indexOf('};a.', createStart) + 1;
    if (helpersStart < 0 || helpersEnd < 0 || createStart < 0 || createEnd <= 0) {
        throw new Error('lucide.min.js 結構與預期不符，無法產生精簡版（是否更新了 lucide 版本？）');
    }
    const header = (lucideSrc.match(/^\/\*\*[\s\S]*?\*\//) || [''])[0];
    return `${header}\n/* 精簡版：僅含 ${names.length} 個圖示（${names.join(', ')}） */\n` +
        `(function(a){"use strict";${lucideSrc.slice(helpersStart, helpersEnd)};` +
        `const yw=${JSON.stringify(icons)};${lucideSrc.slice(createStart, createEnd)};` +
        `a.createIcons=sw;a.icons=yw;})(window.lucide={});`;
}

// 等頁面其餘內容（內嵌腳本、Modal、替換後的按鈕）都組好後才嵌入，確保掃描得到所有 data-lucide
function embedLucide(html) {
    if (!lucideJs) return html;
    const subset = buildLucideSubset(lucideJs, html);
    return html.replace(/<script src="(?:https:\/\/unpkg\.com\/lucide@latest|lucide\.min\.js)"><\/script>/,
        () => `<script>\n/* --- Embedded Lucide Icons --- */\n${escapeInlineScript(subset)}\n</script>`);
}

// 處理指南 Modal
const guideStyleMatch = guideHtml.match(/<style>([\s\S]*?)<\/style>/);
let guideCss = guideStyleMatch ? guideStyleMatch[1] : '';
guideCss = guideCss.replace(/@media print\s*\{[\s\S]*?\}\s*\}/g, () => '');
guideCss = guideCss.replace(/\bbody\s*\{/g, () => '.guide-modal-body {');
guideCss = guideCss.replace(/\*\s*\{/g, () => '.guide-modal-window * {');

const guideStart = guideHtml.indexOf('<div class="guide-container">');
const guideEnd = guideHtml.lastIndexOf('</div>');
let guideContent = '';
if (guideStart !== -1 && guideEnd !== -1) {
    guideContent = guideHtml.substring(guideStart, guideEnd + 6);
}
guideContent = guideContent.replace(
    /<a href="[^"]*" class="btn-action btn-print-hero">[\s\S]*?<\/a>/,
    () => '<button type="button" onclick="closeGuideModal()" class="btn-action btn-print-hero">返回系統操作</button>'
);

const modalCss = renderTemplate('guide_modal.css', { GUIDE_CSS: guideCss });

const modalHtml = renderTemplate('guide_modal.html', { GUIDE_CONTENT: guideContent });

const modalJs = renderTemplate('guide_modal.js');

// 3.1 線上正式版：letters.html
let lettersOnlineHtml = devHtml;
lettersOnlineHtml = lettersOnlineHtml.replace('<link rel="stylesheet" href="index.css">', () => `<style>\n/* --- Embedded index.css --- */\n${css}\n</style>`);
lettersOnlineHtml = lettersOnlineHtml.replace(/v1\.0 Dev 1/g, () => 'v1.0 正式版');
lettersOnlineHtml = lettersOnlineHtml.replace(/<title>.*?<\/title>/, () => '<title>長庚大學 線上公文製作系統 (公函製作 v1.0)</title>');
let releaseJs = devJs.replace(/version: 'v1\.0 \(Dev 1\)'/, () => "version: 'v1.0'");
lettersOnlineHtml = lettersOnlineHtml.replace('<script src="app_letters_dev1.js"></script>', () => `<script>\n/* --- Embedded app_letters_dev1.js --- */\n${releaseJs}\n</script>`);
lettersOnlineHtml = embedLucide(lettersOnlineHtml);

fs.writeFileSync(path.join(baseDir, 'letters.html'), lettersOnlineHtml, 'utf-8');
fs.writeFileSync(path.join(baseDir, 'letters_v1.0.html'), lettersOnlineHtml, 'utf-8'); // 里程碑存檔
console.log(`      ✓ letters.html 產出完成 (${(Buffer.byteLength(lettersOnlineHtml) / 1024).toFixed(1)} KB)`);
console.log(`      ✓ letters_v1.0.html 里程碑存檔完成`);

// 3.2 離線正式版：letters_v1.0_offline.html
let lettersOfflineHtml = devHtml;
lettersOfflineHtml = lettersOfflineHtml.replace('<link rel="stylesheet" href="index.css">', () => `<style>\n/* --- Embedded index.css --- */\n${css}\n${modalCss}\n</style>`);
// 替換使用指南為彈窗
lettersOfflineHtml = lettersOfflineHtml.replace(
    /<a href="user_guide_letters\.html"[\s\S]*?<\/a>/,
    () => `<button type="button" class="btn btn-secondary" onclick="openGuideModal()" title="開啟內嵌使用指南 (免連網)"><i data-lucide="help-circle"></i><span>使用指南</span></button>`
);
// 替換下載按鈕為離線指示
lettersOfflineHtml = lettersOfflineHtml.replace(
    /<a id="btn-download-offline"[\s\S]*?<\/a>/,
    () => `<span class="btn btn-secondary" style="background: #f0fdf4; color: #166534; border-color: #bbf7d0; cursor: default;" title="本檔案為獨立單檔，無需連網即可離線使用"><i data-lucide="layers"></i><span>離線單檔版 (v1.0)</span></span>`
);
lettersOfflineHtml = lettersOfflineHtml.replace(/v1\.0 Dev 1/g, () => 'v1.0 離線版');
lettersOfflineHtml = lettersOfflineHtml.replace(/<title>.*?<\/title>/, () => '<title>長庚大學 線上公文製作系統 (公函製作 v1.0 離線單檔版)</title>');
lettersOfflineHtml = lettersOfflineHtml.replace('</body>', () => `${modalHtml}\n</body>`);
lettersOfflineHtml = lettersOfflineHtml.replace('<script src="app_letters_dev1.js"></script>', () => `<script>\n/* --- Embedded app_letters_dev1.js --- */\n${releaseJs}\n${modalJs}\n</script>`);
lettersOfflineHtml = embedLucide(lettersOfflineHtml);

fs.writeFileSync(path.join(baseDir, 'letters_v1.0_offline.html'), lettersOfflineHtml, 'utf-8');
console.log(`      ✓ letters_v1.0_offline.html 產出完成 (${(Buffer.byteLength(lettersOfflineHtml) / 1024).toFixed(1)} KB)\n`);

// -------------------------------------------------------------
// 4. 產出中央門戶入口網 index.html (ode.cgu.edu.tw)
// -------------------------------------------------------------
console.log('[4/4] 正在產出中央門戶入口網 index.html...');
// 入口網同樣改為內嵌精簡圖示庫，不再另外下載完整的 lucide.min.js
const portalHtml = embedLucide(renderTemplate('portal.html'));

fs.writeFileSync(path.join(baseDir, 'index.html'), portalHtml, 'utf-8');
console.log(`      ✓ index.html (Portal) 產出完成 (${(Buffer.byteLength(portalHtml) / 1024).toFixed(1)} KB)\n`);

console.log('=== 全部版本編譯發布完畢！ ===');
