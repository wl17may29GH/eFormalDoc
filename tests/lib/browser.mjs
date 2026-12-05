// 測試共用工具：啟動 headless Chrome（以 DevTools Protocol 操作）、本機靜態伺服器、頁面錯誤收集。
// 不需安裝任何套件，只需本機有 Chrome / Edge（或以環境變數 CHROME_PATH 指定）。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 專案內檔案的 file:/// 網址（模擬使用者雙擊開啟離線單檔） */
export const fileUrl = rel => pathToFileURL(path.join(ROOT, rel)).href;

export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  return candidates.find(p => p && fs.existsSync(p)) || null;
}

/** 啟動只服務專案根目錄的靜態伺服器（port 由系統配置），回傳 { origin, close } */
export async function startServer() {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(r => server.close(r)) };
}

/**
 * 啟動 headless Chrome 並開一個分頁。回傳的 page 物件提供：
 *   goto(url)、eval(expr)、errors（JS 例外與 console.error）、resources()、download(trigger)、close()
 */
export async function launch({ width = 1800, height = 1100 } = {}) {
  const chrome = findChrome();
  if (!chrome) throw new Error('找不到 Chrome / Edge，請以環境變數 CHROME_PATH 指定瀏覽器路徑');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'eformaldoc-test-'));
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

  // --remote-debugging-port=0 時，Chrome 會把實際 port 寫進 DevToolsActivePort
  const portFile = path.join(profile, 'DevToolsActivePort');
  let wsUrl;
  for (let i = 0; i < 80 && !wsUrl; i++) {
    await sleep(125);
    if (fs.existsSync(portFile)) {
      const [port, wsPath] = fs.readFileSync(portFile, 'utf8').split('\n');
      if (port && wsPath) wsUrl = `ws://127.0.0.1:${port.trim()}${wsPath.trim()}`;
    }
  }
  if (!wsUrl) { proc.kill(); throw new Error('Chrome 啟動逾時'); }

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push((d.exception?.description || d.text || '').split('\n')[0]);
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, m => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
  const downloadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eformaldoc-dl-'));
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });

  const page = {
    errors,
    /** 在頁面中執行運算式並回傳結果（支援 Promise）；頁面拋錯時以 Error 拋出 */
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    /** 前往網址並等待 load 事件與額外的渲染時間 */
    async goto(url, settleMs = 1200) {
      errors.length = 0;
      await send('Page.navigate', { url }, sessionId);
      for (let i = 0; i < 100; i++) {
        await sleep(100);
        try { if (await page.eval('document.readyState') === 'complete') break; } catch { /* 導覽中 */ }
      }
      await sleep(settleMs);
    },
    async reload(settleMs = 1200) {
      errors.length = 0;
      await send('Page.reload', {}, sessionId);
      await sleep(300);
      for (let i = 0; i < 100; i++) {
        await sleep(100);
        try { if (await page.eval('document.readyState') === 'complete') break; } catch { /* 重新載入中 */ }
      }
      await sleep(settleMs);
    },
    /** 等待條件成立（運算式為真），逾時回傳 false */
    async waitFor(expression, timeoutMs = 10000) {
      for (let t = 0; t < timeoutMs; t += 100) {
        try { if (await page.eval(expression)) return true; } catch { /* 頁面尚未就緒 */ }
        await sleep(100);
      }
      return false;
    },
    /** 截圖（可指定區域 { x, y, width, height, scale }），回傳 PNG Buffer */
    async screenshot(clip) {
      const params = { format: 'png', captureBeyondViewport: true };
      if (clip) params.clip = { scale: 1, ...clip };
      const { data } = await send('Page.captureScreenshot', params, sessionId);
      return Buffer.from(data, 'base64');
    },
    /** 目前已載入的 JS 資源檔名 */
    resources: () => page.eval(`performance.getEntriesByType('resource').map(r => r.name.split('/').pop()).filter(n => n.endsWith('.js'))`),
    /** 直接送出 DevTools Protocol 指令到此分頁 */
    cdp: (method, params = {}) => send(method, params, sessionId),
    /** 以瀏覽器列印引擎輸出 PDF（等同使用者按「列印 → 另存為 PDF」），回傳 Buffer */
    async printToPdf() {
      const { data } = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true }, sessionId);
      return Buffer.from(data, 'base64');
    },
    /** 執行觸發下載的運算式，等待並回傳下載檔案 { name, size, path }（逾時回傳 null） */
    async download(triggerExpression, timeoutMs = 30000) {
      // 每次下載使用全新子資料夾：不必刪除可能仍被 Chrome 佔用的舊檔（Windows 會 EPERM），也不會誤抓殘留檔
      const dir = fs.mkdtempSync(path.join(downloadDir, 'dl-'));
      await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
      await page.eval(triggerExpression);
      for (let t = 0; t < timeoutMs; t += 250) {
        await sleep(250);
        const done = fs.readdirSync(dir).filter(f => !f.endsWith('.crdownload') && !f.endsWith('.tmp'));
        if (done.length) {
          await sleep(250);
          const file = path.join(dir, done[0]);
          return { name: done[0], size: fs.statSync(file).size, path: file };
        }
      }
      return null;
    },
    async close() {
      try { ws.close(); } catch { /* 已關閉 */ }
      proc.kill();
      await sleep(300);
      for (const dir of [profile, downloadDir]) {
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome 可能仍佔用檔案，留給系統清理 */ }
      }
    },
  };
  return page;
}
