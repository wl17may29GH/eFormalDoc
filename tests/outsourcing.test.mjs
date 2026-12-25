// 外包工作檢核表：線上版（HTTP）與離線單檔（file://）皆需能渲染、切換發包目的、依實際高度分頁、匯出 PDF
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, startServer, fileUrl, findChrome, sleep } from './lib/browser.mjs';
import { assertHeaderReachable } from './lib/header.mjs';
import { PRESET_INITIAL_ASSET, PURPOSE_OPTIONS } from '../outsourcing/src/constants/formPresets.js';

const STORAGE_KEY = 'outsourcing_check_form_v3';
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

const para = '本案維護範圍涵蓋主機、真空系統、離子源與偵測器之定期保養、校正及故障排除，廠商須於接獲通知後四小時內到場處理。';
const drafts = {
  standard: { ...PRESET_INITIAL_ASSET },
  long: { ...PRESET_INITIAL_ASSET, item15_enabled: true, item15_notes: Array(6).fill(para).join('\n') },
  verylong: {
    ...PRESET_INITIAL_ASSET, item15_enabled: true, item15_notes: Array(14).fill(para).join('\n'),
    item1_time_checked: false,
    item1_delay_reason: Array(4).fill('因原廠報價延遲提供，致申請時程延宕。Mixed English text ABCDEFG 1234567890.').join('\n'),
    item6_assets: Array(6).fill(0).map((_, i) => ({ no: `E9012${i}`, value: '2,500,000' })),
  },
};

/** 寫入草稿後重新載入，等待 A4 預覽完成分頁 */
async function loadDraft(draft) {
  await page.eval(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(draft))})`);
  await page.reload(1500);
}

/** 讀取每頁的實際使用高度、可用高度與項序 */
const readPages = () => page.eval(`[...document.querySelectorAll('#a4-print-target-landscape .a4-page')].map(p => {
  const cs = getComputedStyle(p);
  const cap = p.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const seqs = [...p.querySelectorAll('tbody tr')].map(tr => [...tr.children].filter(td => !td.hasAttribute('rowspan')))
    .filter(tds => tds.length >= 4).map(tds => tds[0].textContent.trim());
  return { used: p.firstElementChild.offsetHeight, cap, seqs };
})`);

const targets = [
  { name: '線上版 outsourcing.html', url: () => `${server.origin}/outsourcing.html`, online: true },
  { name: '離線單檔 outsourcing_v1.0_offline.html', url: () => fileUrl('outsourcing_v1.0_offline.html') },
];

for (const t of targets) {
  test(`${t.name}：渲染無錯誤${t.online ? '，PDF 套件延後載入' : ''}`, { skip }, async () => {
    await page.goto(t.url());
    await loadDraft(drafts.standard);
    assert.deepEqual(page.errors, []);
    assert.ok(await page.eval(`document.getElementById('root').children.length > 0`), 'React 未渲染');
    assert.ok(await page.eval(`document.getElementById('a4-print-target-landscape').innerText.includes(${JSON.stringify(PRESET_INITIAL_ASSET.item6_assets[0].no)})`), "草稿未載入（A4 預覽缺少請購案號）");
    if (t.online) {
      const js = await page.resources();
      assert.ok(!js.some(n => /jspdf|html2canvas/.test(n)), `開頁就載入了 PDF 套件：${js.join(', ')}`);
    }
  });

  test(`${t.name}：頂端工具列在各種視窗寬度下，所有按鈕都點得到`, { skip }, async () => {
    await page.goto(t.url());
    await assertHeaderReachable(page, 8);
  });

  test(`${t.name}：編輯面板操作（新增/刪除資產、自動算占比、勾選、收合）即時反映到預覽`, { skip }, async () => {
    await page.goto(t.url());
    await loadDraft({ ...PRESET_INITIAL_ASSET, item14_ratio: '' });
    // React 受控輸入框需透過原生 setter 設值並觸發 input 事件
    await page.eval(`window.__setVal = (el, v) => {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }; window.__btn = text => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === text);
    window.__preview = () => document.getElementById('a4-print-target-landscape').innerText;`);

    // 新增一筆資產並填入案號與價值 → 預覽出現新案號，合計更新
    await page.eval(`__btn('新增案號').click()`);
    await sleep(200);
    await page.eval(`(() => {
      const nos = document.querySelectorAll('input[placeholder^="案號"]'), vals = document.querySelectorAll('input[placeholder^="取得價值"]');
      __setVal(nos[nos.length - 1], 'Z99999'); __setVal(vals[vals.length - 1], '1,500,000');
    })()`);
    await sleep(300);
    assert.ok(await page.eval(`__preview().includes('Z99999')`), '新增的請購案號未出現在預覽');
    assert.ok(await page.eval(`document.querySelector('.fc-asset-total-value').textContent.trim() === (4000000).toLocaleString()`), '資產合計未更新為 4,000,000');

    // 自動算占比：312,500 ÷ 4,000,000 = 7.8%
    await page.eval(`__btn('自動算').click()`);
    await sleep(300);
    assert.equal(await page.eval(`document.querySelector('input[placeholder="例: 20.7%"]').value`), '7.8%');
    assert.ok(await page.eval(`__preview().includes('約占 7.8%')`), '預覽未顯示新占比');

    // 刪除剛新增的資產 → 預覽移除
    await page.eval(`[...document.querySelectorAll('button[title="刪除此筆"]')].pop().click()`);
    await sleep(300);
    assert.ok(await page.eval(`!__preview().includes('Z99999')`), '刪除資產後預覽仍顯示');

    // 取消「其他事項」→ 預覽隱藏備註內容；未提前辦理 → 出現延遲原因欄位
    const notes = PRESET_INITIAL_ASSET.item15_notes.slice(0, 12);
    await page.eval(`[...document.querySelectorAll('label.fc-check')].find(l => l.textContent.includes('有其他事項')).querySelector('input').click()`);
    await page.eval(`[...document.querySelectorAll('label.fc-check')].find(l => l.textContent.includes('已提前辦理')).querySelector('input').click()`);
    await sleep(300);
    assert.ok(await page.eval(`!__preview().includes(${JSON.stringify(notes)})`), '取消其他事項後預覽仍顯示備註');
    assert.ok(await page.eval(`!!document.querySelector('textarea[placeholder^="請填寫延遲辦理原因"]')`), '未提前辦理時應顯示延遲原因欄位');

    // 收合次要：只保留「一、發包基本條件」展開
    await page.eval(`__btn('收合次要').click()`);
    await sleep(200);
    const expanded = await page.eval(`[...document.querySelectorAll('.collapsible-card.expanded .card-title-left > span:nth-child(2)')].map(s => s.textContent)`);
    assert.deepEqual(expanded, ['一、發包基本條件']);
    assert.deepEqual(page.errors, []);
  });

  test(`${t.name}：發包目的切換後，表頭、項序 2 與項序 11 的週期文字正確`, { skip }, async () => {
    await page.goto(t.url());
    await loadDraft(drafts.standard);
    for (const opt of [PURPOSE_OPTIONS.service, PURPOSE_OPTIONS.rental, PURPOSE_OPTIONS.asset]) {
      await page.eval(`[...document.querySelectorAll('.form-group button')].find(b => b.textContent.trim() === ${JSON.stringify(opt.label)}).click()`);
      await sleep(400);
      const info = await page.eval(`(() => {
        const pg = document.querySelector('#a4-print-target-landscape .a4-page');
        const rows = [...pg.querySelectorAll('tbody tr')].map(tr => [...tr.children].filter(td => !td.hasAttribute('rowspan')).map(td => td.textContent.trim()));
        return {
          selected: [...document.querySelectorAll('.form-group button.btn-primary')].map(b => b.textContent.trim()),
          pageText: pg.innerText,
          item2: (rows.find(r => r[0] === '2') || []).join(' '),
          item11: (rows.find(r => r[0] === '11') || []).join(' '),
          nature: [...document.querySelectorAll('div')].map(d => d.textContent).find(s => s.startsWith('標的性質：')) || '',
        };
      })()`);
      assert.ok(info.selected.includes(opt.label), `按鈕未選取：${opt.label}`);
      assert.ok(info.pageText.includes(opt.label), `A4 表頭缺少「${opt.label}」`);
      assert.ok(info.item2.includes(opt.cycleLabel), `項序 2 應為「${opt.cycleLabel}」：${info.item2}`);
      if (info.item11) assert.ok(info.item11.includes(opt.cycleLabel), `項序 11 應為「${opt.cycleLabel}」：${info.item11}`);
      assert.ok(info.nature.includes(opt.nature), `標的性質應含「${opt.nature}」：${info.nature}`);
    }
    assert.deepEqual(page.errors, []);
  });

  test(`${t.name}：依實際高度分頁，項序不亂、不溢出`, { skip }, async () => {
    await page.goto(t.url());
    const counts = {};
    for (const [name, draft] of Object.entries(drafts)) {
      await loadDraft(draft);
      const pages = await readPages();
      counts[name] = pages.length;
      const seqs = pages.flatMap(p => p.seqs).map(Number);
      assert.deepEqual(seqs, [...seqs].sort((a, b) => a - b), `[${name}] 項序順序錯亂：${seqs}`);
      assert.equal(new Set(seqs).size, seqs.length, `[${name}] 項序重複：${seqs}`);
      pages.forEach((p, i) => {
        // 單一項目本身超過一頁時無法再拆，畫面會另外顯示警告；其餘頁面不可溢出
        if (p.seqs.length > 1) assert.ok(p.used <= p.cap, `[${name}] 第 ${i + 1} 頁溢出 ${p.used - p.cap}px`);
      });
      if (pages.length > 1) {
        const label = await page.eval(`document.querySelector('#a4-print-target-landscape').innerText`);
        assert.ok(label.includes(`共 ${pages.length} 頁`), `[${name}] 多頁時表頭缺少「共 ${pages.length} 頁」`);
      }
    }
    assert.equal(counts.standard, 1, '標準案件應為單頁');
    assert.ok(counts.long >= 2, `長內容應自動延伸為多頁（實際 ${counts.long} 頁）`);
    assert.ok(counts.verylong > counts.long, `超長內容頁數應多於長內容（${counts.verylong} vs ${counts.long}）`);
    assert.deepEqual(page.errors, []);
  });

  test(`${t.name}：匯出 PDF，頁數與預覽一致`, { skip }, async () => {
    await page.goto(t.url());
    await loadDraft(drafts.long);
    const previewPages = (await readPages()).length;
    const file = await page.download(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('下載 PDF')).click()`);
    assert.ok(file, '未產生下載檔案');
    assert.match(file.name, /\.pdf$/);
    assert.ok(file.size > 100 * 1024, `PDF 過小（${file.size} bytes），可能渲染失敗`);
    const pdfPages = (fs.readFileSync(file.path, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    assert.equal(pdfPages, previewPages, `PDF 頁數 ${pdfPages} 與預覽頁數 ${previewPages} 不符`);
    if (t.online) {
      const js = await page.resources();
      assert.ok(js.some(n => /jspdf/.test(n)) && js.some(n => /html2canvas/.test(n)), '匯出時未載入 PDF 套件分塊');
    }
    assert.deepEqual(page.errors, []);
  });

  test(`${t.name}：列印 / 另存 PDF，頁數與預覽一致且每頁對齊紙張`, { skip }, async () => {
    await page.goto(t.url());
    for (const draft of [drafts.long, drafts.verylong]) {
      await loadDraft(draft);
      const previewPages = (await readPages()).length;
      const pdf = await page.printToPdf();
      const pdfPages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      assert.equal(pdfPages, previewPages, `列印 PDF 頁數 ${pdfPages} 與預覽頁數 ${previewPages} 不符（外殼 overflow 裁切？）`);
      // 列印樣式下，第 i 頁應從第 i 張紙的頂端開始（A4 橫式高 210mm）
      await page.cdp('Emulation.setEmulatedMedia', { media: 'print' });
      const tops = await page.eval(`[...document.querySelectorAll('#a4-print-target-landscape .a4-page')].map(p => p.getBoundingClientRect().top + scrollY)`);
      await page.cdp('Emulation.setEmulatedMedia', { media: '' });
      const paper = 210 * 96 / 25.4;
      tops.forEach((y, i) => assert.ok(Math.abs(y - i * paper) < 2, `列印時第 ${i + 1} 頁起點 ${y.toFixed(1)}px，應為 ${(i * paper).toFixed(1)}px`));
    }
    assert.deepEqual(page.errors, []);
  });
}
