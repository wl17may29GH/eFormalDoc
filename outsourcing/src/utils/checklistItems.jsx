import React from 'react';
import { getPurpose } from '../constants/formPresets';

// 建立所有檢核項目清單
export function getAllItems(data) {
  const isInitial = data.outsourceType === 'initial';
  const isAsset = data.purposeType === 'asset';

  const items = [
    // --- 共同項目 (項序 1 ~ 7) ---
    {
      key: 'item1',
      category: '共同',
      seq: 1,
      title: '外包工作申請單時效',
      checked: data.item1_time_checked ? '✓' : '',
      content: data.item1_time_checked ? (
        '已提前到期日或需求日至少二個月辦理。'
      ) : (
        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          延遲原因：{data.item1_delay_reason || '（未說明原因）'}
        </div>
      ),
    },
    {
      key: 'item2',
      category: '共同',
      seq: 2,
      title: getPurpose(data.purposeType).cycleLabel,
      checked: data.item2_payment_checked ? '✓' : '',
      content: `已確認申請單與承攬書之${getPurpose(data.purposeType).cycleLabel}一致。`,
    },
    {
      key: 'item3',
      category: '共同',
      seq: 3,
      title: '法務室業洽函',
      checked: data.item3_legal_letter_checked ? '✓' : '',
      content: '已提供。',
    },
    {
      key: 'item4',
      category: '共同',
      seq: 4,
      title: '法務室斧正意見',
      checked: data.item4_legal_opinion_checked ? '✓' : '',
      content: '已提供。',
    },
    {
      key: 'item5',
      category: '共同',
      seq: 5,
      title: (
        <span>
          修正後承攬書/合約書<span style={{ fontSize: '10pt', verticalAlign: 'super' }}>註1</span>
        </span>
      ),
      checked: data.item5_contract_checked ? '✓' : '',
      content: '已提供。',
    },
    {
      key: 'item6',
      category: '共同',
      seq: 6,
      title: '固定資產建檔證明(*含取得價值)',
      checked: data.item6_asset_checked ? '✓' : '',
      content: isAsset ? (
        <div>
          <span>已提供。</span>
          {data.item6_assets && data.item6_assets.length > 0 && (
            <div style={{ marginTop: '2px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {data.item6_assets.map((a, i) => (
                <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {data.item6_assets.length > 1 ? `(${i + 1}) ` : ''}請購案號：{a.no || '_______'}；取得價值：{a.value || '_______'} 元。(未稅)
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        data.item6_asset_checked ? '已提供。' : <span style={{ color: '#475569' }}>免填 (非屬資產設備類)。</span>
      ),
    },
    {
      key: 'item7',
      category: '共同',
      seq: 7,
      title: '施工作業安全告知單',
      checked: data.item7_safety_checked ? '✓' : '',
      content: '已提供，合約工期與承攬書一致，並已完成簽名。',
    },

    // --- 專屬項目 (項序 8 ~ N) ---
    {
      key: 'item9',
      category: '專屬',
      seq: 8,
      title: '外包期間',
      checked: data.item9_checked ? '✓' : '',
      content: isInitial 
        ? '起訖時間已接續保固到期日或招商需求日。' 
        : '起訖時間已接續原合約到期日。',
    },
    {
      key: 'item10',
      category: '專屬',
      seq: 9,
      title: '外包到期提示單',
      checked: isInitial ? '' : (data.item10_checked ? '✓' : ''),
      content: isInitial ? '略。' : '已提供。',
    },
    {
      key: 'item11',
      category: '專屬',
      seq: 10,
      title: '現狀外包單價(未稅)',
      checked: isInitial ? '' : (data.item11_checked ? '✓' : ''),
      content: isInitial ? '略。' : '與「外包到期提示單」一致。',
    },
    {
      key: 'item12',
      category: '專屬',
      seq: 11,
      title: '擬外包資料(*金額皆未稅)',
      checked: '✓',
      content: isInitial 
        ? `月工作量、單價、總金額及${getPurpose(data.purposeType).cycleLabel}等內容，均與相關佐證資料相符。`
        : (data.item12_type === 'same' ? '與前案一致。' : '與前案不一致。'),
    },
    ...(isAsset ? [{
      key: 'item13',
      category: '專屬',
      seq: 12,
      title: '保固證明',
      checked: isInitial ? (data.item13_checked ? '✓' : '') : '✓',
      content: isInitial ? '已提供。' : '可免。',
    }] : []),
    {
      key: 'item14',
      category: '專屬',
      seq: isAsset ? 13 : 12,
      title: `報價單${data.item14_ratio ? ` (約占 ${data.item14_ratio})` : ''}`,
      checked: '✓',
      content: isInitial ? (
        isAsset ? (
          `資產類外包案應敘明年度維護費與原資產取得價值之占比${data.item14_ratio ? ` (本案計算約占 ${data.item14_ratio})` : ''}。`
        ) : (
          `${getPurpose(data.purposeType).label}案，已確認報價單內容相符。`
        )
      ) : (
        data.item14_renew_type === 'same' ? (
          '與前案一致。'
        ) : (
          <>
            <div>與前案不一致，已補充佐證附件。</div>
            {data.item14_diff_reason && (
              <div style={{ display: 'block', marginTop: '2px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                差異原因及合理性說明：{data.item14_diff_reason}
              </div>
            )}
          </>
        )
      ),
    },
    ...(data.item15_enabled ? [{
      key: 'item15',
      category: '專屬',
      seq: isAsset ? 14 : 13,
      title: '其他',
      checked: '✓',
      content: data.item15_notes && data.item15_notes.trim() ? (
        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {data.item15_notes}
        </div>
      ) : '',
    }] : [])
  ];

  return items;
}
