// 公函製作系統與入口網：各發布單檔可正常開啟、圖示完整、範例資料可帶入預覽、離線版內嵌指南可開啟
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, startServer, fileUrl, findChrome } from './lib/browser.mjs';
import { assertHeaderReachable } from './lib/header.mjs';

const skip = findChrome() ? false : '找不到 Chrome / Edge（可設定 CHROME_PATH）';
let page, server;

before(async () => {
  if (skip) return;
  page = await launch();
  server = await startServer();
});
after(async () => {
  await page?.close();
  await server?.close();
});

const pages = [
  { name: 'letters.html（線上 HTTP）', url: () => `${server.origin}/letters.html` },
  { name: 'letters_v1.0.html（里程碑存檔，file://）', url: () => fileUrl('letters_v1.0.html') },
  { name: 'letters_v1.0_offline.html（離線單檔，file://）', url: () => fileUrl('letters_v1.0_offline.html'), offline: true },
  { name: 'letters_dev1.html（開發版）', url: () => `${server.origin}/letters_dev1.html` },
];

for (const p of pages) {
  test(`${p.name}：載入無錯誤、圖示完整、範例資料帶入預覽`, { skip }, async () => {
    // 先清除同來源先前測試自動儲存的草稿，確保從預設狀態開始
    await page.goto(p.url(), 300);
    await page.eval('localStorage.clear()');
    await page.reload();
    assert.deepEqual(page.errors, [], 'JS 錯誤');

    const icons = await page.eval(`({ svg: document.querySelectorAll('svg.lucide').length, raw: document.querySelectorAll('i[data-lucide]').length })`);
    assert.ok(icons.svg >= 20, `lucide 圖示數量過少：${icons.svg}`);
    assert.equal(icons.raw, 0, '仍有未轉換的 <i data-lucide> 圖示');

    await page.eval(`window.confirm = () => true; window.alert = () => {}; document.getElementById('btn-demo').click()`);
    const ok = await page.waitFor(`document.getElementById('a4-sheet-container').innerText.includes('文化一路259號')`, 5000);
    assert.ok(ok, '載入範例後，A4 預覽未出現範例地址');

    // 切換公文類別：預覽標題的 eye 圖示由 innerHTML 動態產生，需再次轉成 SVG
    await page.eval(`(() => { const s = document.getElementById('doc-category-select'); s.selectedIndex = s.options.length - 1; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    assert.ok(await page.waitFor(`!!document.querySelector('#preview-toolbar-title svg.lucide-eye')`, 3000), '切換類別後預覽標題圖示未轉換');

    if (p.offline) {
      await page.eval('openGuideModal()');
      const shown = await page.eval(`(() => { const m = document.getElementById('guide-modal-overlay'); return getComputedStyle(m).display !== 'none' && m.innerText.length > 500; })()`);
      assert.ok(shown, '離線版內嵌使用指南未正確開啟');
    }
    assert.deepEqual(page.errors, [], '操作過程中的 JS 錯誤');
  });
}

test('入口網 index.html：載入無錯誤，並連結到兩大系統', { skip }, async () => {
  await page.goto(`${server.origin}/index.html`);
  assert.deepEqual(page.errors, []);
  const links = await page.eval(`[...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'))`);
  for (const target of ['letters.html', 'outsourcing.html']) {
    assert.ok(links.some(h => h.includes(target)), `入口網缺少 ${target} 連結`);
  }
});

test('使用指南 user_guide_letters.html：載入無錯誤', { skip }, async () => {
  await page.goto(`${server.origin}/user_guide_letters.html`);
  assert.deepEqual(page.errors, []);
  assert.ok(await page.eval('document.body.innerText.length') > 1000, '指南內容過短');
});

for (const p of pages) {
  test(`${p.name}：頂端工具列在各種視窗寬度下，所有按鈕都點得到`, { skip }, async () => {
    await page.goto(p.url());
    await assertHeaderReachable(page, 9);
  });
}
