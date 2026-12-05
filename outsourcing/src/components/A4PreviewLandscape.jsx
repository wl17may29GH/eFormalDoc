import React, { useLayoutEffect, useEffect, useRef, useState, useReducer } from 'react';
import { getPurpose } from '../constants/formPresets';
import { getAllItems } from '../utils/checklistItems';
import { paginateByHeights } from '../utils/pagination';

// 分頁安全邊距 (px)：吸收瀏覽器四捨五入與 PDF 擷取的微小差異
const PAGE_SAFETY_MARGIN_PX = 4;
// 實際頁面若仍溢出，每次額外保留的高度 (px) 與上限
const OVERFLOW_PENALTY_STEP_PX = 6;
const OVERFLOW_PENALTY_MAX_PX = 60;

const sameCounts = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export default function A4PreviewLandscape({ data, onPageCountChange, onOversizedItemsChange }) {
  const isInitial = data.outsourceType === 'initial';

  const items = getAllItems(data);

  // 每頁項目數 (由實際 DOM 量測後決定，初始先全部放在第 1 頁)
  const [pageCounts, setPageCounts] = useState(() => [items.length]);
  // 單一項目內容即超過一整頁的項序 (表格列無法跨頁拆分，超出部分會被截斷)
  const [oversizedSeqs, setOversizedSeqs] = useState('');
  const [, forceUpdate] = useReducer(x => x + 1, 0);
  const measureRef = useRef(null);
  const pageRefs = useRef([]);
  const penaltyRef = useRef(0);
  const lastDataRef = useRef(null);

  // 依每頁項目數切分 (項目數變動但尚未重新量測時，剩餘項目一律併入最後一頁)
  const pages = [];
  let start = 0;
  pageCounts.forEach((count, idx) => {
    const end = idx === pageCounts.length - 1 ? items.length : Math.min(start + count, items.length);
    pages.push(items.slice(start, end));
    start = end;
  });
  const totalPages = pages.length;

  // 字型載入完成後重新量測 (字型會影響文字換行與列高)
  useEffect(() => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => forceUpdate());
    }
  }, []);

  useEffect(() => {
    if (onPageCountChange) onPageCountChange(totalPages);
  }, [totalPages, onPageCountChange]);

  useEffect(() => {
    if (onOversizedItemsChange) onOversizedItemsChange(oversizedSeqs ? oversizedSeqs.split(',').map(Number) : []);
  }, [oversizedSeqs, onOversizedItemsChange]);

  // 每次渲染後 (繪製前) 以隱藏量測表格取得各列實際高度並重新分頁
  // 刻意不設相依陣列：內容、字型或版面任何變動都需重新量測；內部以「分頁結果是否改變」判斷才 setState，不會無限更新
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const measurePage = measureRef.current;
    const firstPage = pageRefs.current[0];
    if (!measurePage || !firstPage) return;

    const dataChanged = lastDataRef.current !== data;
    if (dataChanged) {
      lastDataRef.current = data;
      penaltyRef.current = 0;
    }

    const pageStyle = getComputedStyle(firstPage);
    const paddingTop = parseFloat(pageStyle.paddingTop);
    const contentHeight = firstPage.clientHeight - paddingTop - parseFloat(pageStyle.paddingBottom);

    // 二次驗證：實際頁面仍溢出 (例如跨頁後類別直書儲存格撐高列高) 時，逐步加大保留高度
    // 僅含單一項目的頁面若溢出屬於「單項超過一頁」，調整分頁無法改善，不列入
    let overflowing = false;
    if (!dataChanged) {
      overflowing = pageRefs.current
        .slice(0, totalPages)
        .some((p, idx) => pages[idx] && pages[idx].length > 1
          && p && p.firstElementChild && p.firstElementChild.offsetHeight > contentHeight);
      if (overflowing && penaltyRef.current < OVERFLOW_PENALTY_MAX_PX) {
        penaltyRef.current += OVERFLOW_PENALTY_STEP_PX;
      } else {
        overflowing = false;
      }
    }

    // offsetTop / offsetHeight 為版面尺寸，不受預覽 transform: scale() 影響
    const table = measurePage.querySelector('table');
    const rows = Array.from(table.tBodies[0].rows);
    const itemRows = rows.slice(0, items.length);
    const continuationRow = rows[items.length];
    const operatorRow = rows[items.length + 1];
    if (!continuationRow || !operatorRow) return;

    const heights = itemRows.map((row, i) => (rows[i + 1].offsetTop - row.offsetTop));
    const overhead = table.offsetTop - paddingTop + (itemRows[0] || continuationRow).offsetTop;

    const continuationHeight = operatorRow.offsetTop - continuationRow.offsetTop;
    const operatorHeight = table.offsetHeight - operatorRow.offsetTop;
    const counts = paginateByHeights({
      heights,
      overhead,
      capacity: contentHeight - PAGE_SAFETY_MARGIN_PX - penaltyRef.current,
      continuationHeight,
      operatorHeight,
    });

    const oversized = items
      .filter((_, i) => overhead + heights[i] + Math.min(continuationHeight, operatorHeight) > contentHeight - PAGE_SAFETY_MARGIN_PX)
      .map(item => item.seq)
      .join(',');
    if (oversized !== oversizedSeqs) setOversizedSeqs(oversized);

    if (!sameCounts(counts, pageCounts)) {
      setPageCounts(counts);
    } else if (overflowing) {
      // 分頁結果未變但仍溢出：再跑一輪以套用更大的保留高度
      forceUpdate();
    }
  });

  // A4 紙張基礎樣式（嚴格符合 297mm x 210mm 橫式規格）
  const basePageStyle = {
    width: '297mm',
    minHeight: '210mm',
    height: '210mm',
    maxHeight: '210mm',
    padding: '8mm 10mm 6mm 10mm',
    boxSizing: 'border-box',
    fontSize: '14pt', // 嚴格遵守：字體大小至少 14 號字以上
    lineHeight: '1.24',
    fontFamily: '"Times New Roman", "DFKai-SB", "BiauKai", "標楷體", "Microsoft JhengHei", "Noto Sans TC", sans-serif',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    color: '#000000',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-start',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  };

  // 隱藏量測頁：與實際頁面同寬同字級，但高度不設限，置於畫面外且不列印、不匯出
  const measurePageStyle = {
    ...basePageStyle,
    height: 'auto',
    minHeight: 0,
    maxHeight: 'none',
    overflow: 'visible',
    boxShadow: 'none',
    position: 'absolute',
    left: '-100000px',
    top: 0,
    visibility: 'hidden',
    pointerEvents: 'none',
  };

  // 表格邊界與字級樣式
  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    border: '2px solid black',
    fontSize: '14pt',
  };

  // 頁首標示與標題 (多頁時顯示頁碼，續頁標題加註)
  const renderPageHeader = (pageIndex, pageTotal) => (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13pt', marginBottom: '2mm' }}>
        <div style={{ textAlign: 'left', fontWeight: 'bold', color: '#1e293b' }}>
          【{isInitial ? '首次外包' : '續外包重新發包'} ‧ {getPurpose(data.purposeType).label}】
        </div>
        {pageTotal > 1 && (
          <div style={{ textAlign: 'right', fontWeight: 'bold', color: '#475569', fontSize: '12pt' }}>
            (第 {pageIndex + 1} 頁，共 {pageTotal} 頁)
          </div>
        )}
      </div>

      <h1 style={{ textAlign: 'center', fontWeight: 'bold', letterSpacing: '4px', fontSize: '18pt', marginBottom: '2.5mm', marginTop: '0mm' }}>
        外包工作申請單作業檢核表{pageIndex > 0 ? ' (續頁)' : ''}
      </h1>
    </>
  );

  // 表頭 JSX
  const renderTableHeader = () => (
    <thead>
      <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid black' }}>
        <th style={{ border: '1px solid black', width: '36px', padding: '1px', textAlign: 'center', fontWeight: 'bold' }}>
          類<br/>別
        </th>
        <th style={{ border: '1px solid black', width: '36px', padding: '1px', textAlign: 'center', fontWeight: 'bold' }}>
          項<br/>序
        </th>
        <th style={{ border: '1px solid black', width: '310px', padding: '1px 6px', textAlign: 'center', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
          項目
        </th>
        <th style={{ border: '1px solid black', width: '42px', padding: '1px', textAlign: 'center', fontWeight: 'bold' }}>
          勾選
        </th>
        <th style={{ border: '1px solid black', padding: '1px 6px', textAlign: 'center', fontWeight: 'bold' }}>
          請逐項勾選確認
        </th>
      </tr>
    </thead>
  );

  // 動態渲染檢核項目列 (具備連續類別合併 rowSpan 能力)
  const renderItemRows = (rowItems) => {
    const rows = [];
    let i = 0;
    while (i < rowItems.length) {
      const currentCat = rowItems[i].category;
      let span = 0;
      while (i + span < rowItems.length && rowItems[i + span].category === currentCat) {
        span++;
      }
      for (let j = 0; j < span; j++) {
        const item = rowItems[i + j];
        const isFirstInCat = (j === 0);
        rows.push(
          <tr key={item.key || item.seq}>
            {isFirstInCat && (
              <td
                rowSpan={span}
                style={{
                  border: '1px solid black',
                  textAlign: 'center',
                  fontWeight: 'bold',
                  writingMode: 'vertical-rl',
                  letterSpacing: '3px',
                  backgroundColor: '#f8fafc',
                  fontSize: '14pt'
                }}
              >
                {currentCat}
              </td>
            )}
            <td style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold' }}>
              {item.seq}
            </td>
            <td style={{ border: '1px solid black', padding: '1px 6px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
              {item.title}
            </td>
            <td style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '15pt' }}>
              {item.checked}
            </td>
            <td style={{ border: '1px solid black', padding: '1px 6px' }}>
              {item.content}
            </td>
          </tr>
        );
      }
      i += span;
    }
    return rows;
  };

  // 非末頁底部接續提示列
  const renderContinuationRow = () => (
    <tr style={{ borderTop: '2px solid black', backgroundColor: '#f8fafc' }}>
      <td colSpan={5} style={{ padding: '4px 14px', textAlign: 'right', fontWeight: 'bold', color: '#475569', fontSize: '13pt' }}>
        （請翻閱次頁繼續檢核與簽名 ➔）
      </td>
    </tr>
  );

  // 經辦人員簽核欄
  const renderOperatorRow = () => (
    <tr>
      <td
        colSpan={5}
        style={{
          border: '1.5px solid black',
          padding: '4px 14px',
          backgroundColor: '#ffffff'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            fontSize: '14pt',
            fontWeight: 'bold',
            width: '100%'
          }}
        >
          <div>
            經辦人員：<span style={{ fontWeight: 'normal' }}>{data.operator || '_____________________'}</span>
          </div>
        </div>
      </td>
    </tr>
  );

  return (
    <>
      {/* 隱藏量測頁：全部項目 + 接續提示列 + 簽核欄，用於取得實際列高 */}
      <div ref={measureRef} className="no-print" aria-hidden="true" style={measurePageStyle}>
        <div>
          {renderPageHeader(1, 2)}
          <table style={tableStyle}>
            {renderTableHeader()}
            <tbody>
              {renderItemRows(items)}
              {renderContinuationRow()}
              {renderOperatorRow()}
            </tbody>
          </table>
        </div>
      </div>

      <div id="a4-print-target-landscape" className="a4-print-container">
        {pages.map((pageItems, idx) => {
          const isLast = idx === totalPages - 1;
          return (
            <div
              key={idx}
              ref={el => { pageRefs.current[idx] = el; }}
              className={idx === 0 ? 'a4-page' : 'a4-page a4-page-2'}
              style={idx === 0 ? basePageStyle : { ...basePageStyle, marginTop: '24px' }}
            >
              <div>
                {renderPageHeader(idx, totalPages)}
                <table style={tableStyle}>
                  {renderTableHeader()}
                  <tbody>
                    {renderItemRows(pageItems)}
                    {isLast ? renderOperatorRow() : renderContinuationRow()}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
