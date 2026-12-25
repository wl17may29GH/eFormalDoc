// 兩個系統共用：檢查頂端工具列在各種視窗寬度下都點得到
import assert from 'node:assert/strict';
import { sleep } from './browser.mjs';

const WIDTHS = [1920, 1800, 1600, 1440, 1366, 1280, 1081, 1024, 768, 480, 375];
const setWidth = (page, width, height) => page.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

/** 逐一切換視窗寬度，確認工具列每個按鈕、連結與選單都點得到；minItems 防止選擇器失效時誤判通過 */
export async function assertHeaderReachable(page, minItems) {
  try {
    for (const width of WIDTHS) {
      await setWidth(page, width, 800);
      await sleep(200);
      // 以中心點實際命中的元素判斷：超出視窗或被其他元素蓋住都算點不到
      const r = await page.eval(`(() => {
        const els = [...document.querySelectorAll('.app-header a, .app-header button, .app-header select')].filter(e => e.offsetParent);
        const unreachable = els.filter(e => {
          const b = e.getBoundingClientRect();
          const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          return b.left < 0 || b.right > innerWidth + 0.5 || !hit || !e.contains(hit);
        }).map(e => e.title || e.id);
        return { count: els.length, unreachable };
      })()`);
      assert.ok(r.count >= minItems, `寬度 ${width}px：工具列項目過少（${r.count}）`);
      assert.deepEqual(r.unreachable, [], `寬度 ${width}px 有按鈕點不到`);
    }
  } finally {
    await setWidth(page, 1800, 1100); // 還原 launch() 的預設視窗
  }
}
