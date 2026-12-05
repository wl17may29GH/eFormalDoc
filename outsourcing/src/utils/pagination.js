// 依實際量測高度分頁：依項目原順序逐頁填滿，非末頁底部加接續提示列，末頁附經辦人員簽核欄。
// heights：各項目列實際高度 (px)；overhead：頁首標示 + 標題 + 表頭高度；capacity：頁面可用高度
// continuationHeight：接續提示列高度；operatorHeight：經辦人員簽核欄高度
// 回傳每頁的項目數，例如 [9, 5]
export function paginateByHeights({ heights, overhead, capacity, continuationHeight, operatorHeight }) {
  const n = heights.length;
  const counts = [];
  let i = 0;
  for (;;) {
    // 剩餘項目連同簽核欄可放進本頁 → 本頁即為末頁
    const rest = heights.slice(i).reduce((a, b) => a + b, 0);
    if (overhead + rest + operatorHeight <= capacity) {
      counts.push(n - i);
      break;
    }
    // 否則依序填入，並保留底部接續提示列空間
    let used = overhead;
    let count = 0;
    while (i < n && used + heights[i] + continuationHeight <= capacity) {
      used += heights[i];
      i++;
      count++;
    }
    // 防呆：單一項目高於整頁時仍放入本頁，避免無窮迴圈
    if (count === 0 && i < n) {
      i++;
      count++;
    }
    if (i >= n) {
      // 項目已全部放完但簽核欄放不下：將最後一項移至下一頁陪同簽核欄
      if (count > 1) {
        counts.push(count - 1, 1);
      } else {
        counts.push(count, 0);
      }
      break;
    }
    counts.push(count);
  }
  return counts;
}
