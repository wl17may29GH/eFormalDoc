import React from 'react';
import { Calculator, CheckCircle } from 'lucide-react';
import { getPurpose } from '../../constants/formPresets';
import { calculateAnnualRatio, sumAssetValues } from '../../utils/validation';
import { CheckItem, CheckToggle, ChoiceButtons, CollapsibleCard, RequiredMark, StatusBadge } from './FormParts';

const SAME_DIFF_OPTIONS = [
  { value: 'same', label: '與前案一致' },
  { value: 'diff', label: '與前案不一致' },
];

const RENEW_PRICE_OPTIONS = [
  { value: 'same', label: '與前案一致' },
  { value: 'diff', label: '與前案不一致，已補充佐證附件' },
];

/** 報價單：年度維護費占比計算，續外包另需比對前案價格 */
function QuotationItem({ data, update, isInitial, isRenew, isAsset }) {
  // 占比以百分比呈現，取到小數點後第 1 位（第 2 位四捨五入）
  const autoCalculateRatio = () => {
    const ratio = calculateAnnualRatio(data.item14_annual_fee, sumAssetValues(data.item6_assets));
    if (ratio) {
      update({ item14_ratio: ratio });
    } else {
      alert('請先填寫固定資產取得價值，並輸入本案「一年維護費(未稅)」，以自動計算占比！');
    }
  };

  return (
    <div className="fc-item fc-item--roomy">
      <span className="fc-item-title fc-item-title--block">
        報價單 {data.item14_ratio ? `(約占 ${data.item14_ratio})` : ''}
        {isInitial && isAsset && <RequiredMark tag>* 必填</RequiredMark>}
      </span>

      <div className="fc-box">
        <span className="fc-label fc-mb-4">
          年度維護費占比計算：本案一年維護費(未稅) ÷ 原固定資產取得價值(未稅)（以百分比呈現，四捨五入至第1位）。
        </span>
        <div className="fc-tip fc-mb-8">
          💡 進位規則：年度維護費與固定資產取得價值均以整數元計算；占比計算公式為「一年維護費(未稅) ÷ 原固定資產取得價值(未稅)」，以百分比呈現並採「四捨五入」至小數點後第 1 位（例如：20.7%）。
        </div>
        <div className="fc-grid-2">
          <div>
            <label className="fc-label">
              本案一年維護費(未稅元)
            </label>
            <input
              type="text"
              value={data.item14_annual_fee}
              onChange={(e) => update({ item14_annual_fee: e.target.value })}
              placeholder="例: 352,800"
              className="fc-input fc-input--full fc-input--mono"
            />
          </div>
          <div>
            <label className="fc-label">
              計算占比結果 (% 格式)
            </label>
            <div className="fc-inline">
              <input
                type="text"
                value={data.item14_ratio}
                onChange={(e) => update({ item14_ratio: e.target.value })}
                placeholder="例: 20.7%"
                className="fc-input fc-input--mono fc-input--ratio fc-grow"
              />
              <button type="button" onClick={autoCalculateRatio} className="btn-xs fc-btn-icon fc-nowrap">
                <Calculator className="fc-icon-14" /> 自動算
              </button>
            </div>
          </div>
        </div>
      </div>

      {isRenew && (
        <div className="fc-subsection">
          <span className="fc-subtitle">
            續約價格比對前案：
          </span>
          <ChoiceButtons
            options={RENEW_PRICE_OPTIONS}
            value={data.item14_renew_type}
            onSelect={(item14_renew_type) => update({ item14_renew_type })}
          />
          {data.item14_renew_type === 'diff' && (
            <div className="fc-mt-8">
              <label className="fc-label fc-label--danger">
                * 差異原因及合理性說明（必填）：
              </label>
              <textarea
                rows={2}
                value={data.item14_diff_reason}
                onChange={(e) => update({ item14_diff_reason: e.target.value })}
                placeholder="請說明調價具體原因與漲幅合理性佐證..."
                className="fc-textarea fc-textarea--warn"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** 三、獨立檢核項目（依首次 / 續外包、是否為資產類而顯示不同內容） */
export default function ExclusiveItemsCard({ data, update, open, onToggle }) {
  const isInitial = data.outsourceType === 'initial';
  const isRenew = data.outsourceType === 'renew';
  const isAsset = data.purposeType === 'asset';
  const purpose = getPurpose(data.purposeType);
  const toggle = (field, text) => (
    <CheckToggle checked={data[field]} onChange={(v) => update({ [field]: v })}>{text}</CheckToggle>
  );

  return (
    <CollapsibleCard
      open={open}
      onToggle={onToggle}
      accent="#10B981"
      icon={CheckCircle}
      title="三、獨立檢核項目"
      badge={isInitial ? '首次外包' : '續外包'}
      bodyClassName="fc-stack"
    >
      <CheckItem
        alignTop
        title="外包期間"
        required
        desc={isInitial ? '起訖時間已接續保固到期日或招商需求日。' : '起訖時間已接續原合約到期日。'}
        control={toggle('item9_checked', '已接續 [ ✓ ]')}
      />

      <CheckItem
        title="外包到期提示單"
        required={isRenew}
        desc={isInitial ? '首次外包此項為略。' : '續外包案件已提供到期提示單。'}
        control={isInitial ? <StatusBadge>略</StatusBadge> : toggle('item10_checked', '已提供 [ ✓ ]')}
      />

      {/* 現狀外包單價 */}
      <div className="fc-item">
        <div className="fc-row">
          <div>
            <span className="fc-item-title">
              現狀外包單價(未稅) {isRenew && <RequiredMark />}
            </span>
            <p className="fc-desc">
              {isInitial ? '首次外包此項為略。' : '已確認與「外包到期提示單」一致。'}
            </p>
          </div>
          {isInitial ? <StatusBadge>略</StatusBadge> : toggle('item11_checked', '一致 [ ✓ ]')}
        </div>
        <div className="fc-tip fc-mt-6">
          💡 進位備註：單價遇小數點時，請採「四捨五入」取至整數元。
        </div>
      </div>

      {/* 擬外包資料 */}
      <div className="fc-item">
        <span className="fc-item-title fc-item-title--block">
          擬外包資料 (*金額皆未稅) <RequiredMark />
        </span>
        <p className="fc-desc fc-mb-8">
          月工作量、單價、總金額及{purpose.cycleLabel}等內容，均與相關佐證資料相符。
        </p>
        {isInitial ? (
          <div className="fc-verified">
            已核對佐證資料相符 [ ✓ ]
          </div>
        ) : (
          <ChoiceButtons
            options={SAME_DIFF_OPTIONS}
            value={data.item12_type}
            onSelect={(item12_type) => update({ item12_type })}
          />
        )}
        <div className="fc-note">
          💡 四捨五入規範：計算單價、月工作量乘積或總金額時，若遇小數點衍生計算差異，金額一律採「四捨五入」取至整數元，避免單價乘算月數與總價產生尾數進位誤差。
        </div>
      </div>

      {/* 保固證明（僅資產類顯示） */}
      {isAsset && (
        <CheckItem
          title="保固證明"
          requiredTag={isInitial ? '* 必選' : undefined}
          desc={isInitial ? '首次外包資產案已提供保固證明。' : '續外包案件可免。'}
          control={isRenew ? <StatusBadge exempt>可免 [ ✓ ]</StatusBadge> : toggle('item13_checked', '已提供 [ ✓ ]')}
        />
      )}

      <QuotationItem data={data} update={update} isInitial={isInitial} isRenew={isRenew} isAsset={isAsset} />

      {/* 其他事項（勾選後才填寫顯示，未勾選時 PDF 直接隱藏略過） */}
      <div className="fc-item fc-item--roomy">
        <div className="fc-row">
          <span className="fc-item-title">
            其他事項與備註說明
          </span>
          <CheckToggle checked={data.item15_enabled} onChange={(v) => update({ item15_enabled: v })}>
            {data.item15_enabled ? '有其他事項 [ ✓ ]' : '無其他事項'}
          </CheckToggle>
        </div>
        {data.item15_enabled && (
          <div className="fc-subsection">
            <label className="fc-label fc-mb-4">
              其他備註說明事項內容（勾選後直接顯示填寫內容）：
            </label>
            <textarea
              rows={3}
              value={data.item15_notes}
              onChange={(e) => update({ item15_notes: e.target.value })}
              placeholder="請輸入其他補充備註..."
              className="fc-textarea fc-textarea--roomy"
            />
          </div>
        )}
      </div>
    </CollapsibleCard>
  );
}
