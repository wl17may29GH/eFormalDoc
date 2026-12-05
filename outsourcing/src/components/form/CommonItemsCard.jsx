import React from 'react';
import { CheckCircle, Plus, Trash2 } from 'lucide-react';
import { getPurpose } from '../../constants/formPresets';
import { sumAssetValues } from '../../utils/validation';
import { CheckItem, CheckToggle, CollapsibleCard, RequiredMark } from './FormParts';

/** 項序 6：固定資產建檔證明與請購案號／取得價值清單 */
function AssetProofItem({ data, update }) {
  const isAsset = data.purposeType === 'asset';
  const assets = data.item6_assets;

  const changeAsset = (index, field, value) =>
    update({ item6_assets: assets.map((a, i) => (i === index ? { ...a, [field]: value } : a)) });
  const addAsset = () => update({ item6_assets: [...assets, { no: '', value: '' }] });
  const removeAsset = (index) => update({ item6_assets: assets.filter((_, i) => i !== index) });

  return (
    <div className={isAsset ? 'fc-item fc-item--roomy fc-item--highlight' : 'fc-item fc-item--roomy'}>
      <div className="fc-row fc-mb-8">
        <div>
          <span className="fc-item-title">
            固定資產建檔證明 (*含取得價值)
            {isAsset && <RequiredMark tag>* 必填</RequiredMark>}
          </span>
          <p className="fc-desc">
            {isAsset ? '需填寫請購案號與取得價值。' : '非資產設備類維護案得免附。'}
          </p>
        </div>
        <CheckToggle checked={data.item6_asset_checked} onChange={(v) => update({ item6_asset_checked: v })}>
          {data.item6_asset_checked ? '已提供 [ ✓ ]' : '免填'}
        </CheckToggle>
      </div>

      {data.item6_asset_checked && (
        <div className="fc-box">
          <div className="fc-row fc-mb-6">
            <span className="fc-asset-list-title">請購案號與取得價值清單：</span>
            <button type="button" onClick={addAsset} className="btn-xs fc-btn-icon">
              <Plus className="fc-icon-14" /> 新增案號
            </button>
          </div>

          {assets.map((asset, index) => (
            <div key={index} className="fc-asset-row">
              <span className="fc-asset-index">{index + 1}.</span>
              <input
                type="text"
                placeholder="案號 (例: H402V0)"
                value={asset.no}
                onChange={(e) => changeAsset(index, 'no', e.target.value)}
                className="fc-input fc-input--sm fc-asset-no"
              />
              <div className="fc-asset-value">
                <span className="fc-desc">價值:</span>
                <input
                  type="text"
                  placeholder="取得價值(未稅)"
                  value={asset.value}
                  onChange={(e) => changeAsset(index, 'value', e.target.value)}
                  className="fc-input fc-input--sm fc-input--mono fc-grow"
                />
                <span className="fc-desc">元(未稅)</span>
              </div>
              {assets.length > 1 && (
                <button type="button" onClick={() => removeAsset(index)} className="fc-icon-btn" title="刪除此筆">
                  <Trash2 className="fc-icon-16" />
                </button>
              )}
            </div>
          ))}

          <div className="fc-asset-total">
            合計固定資產原取得價值：
            <span className="fc-asset-total-value">
              {sumAssetValues(assets).toLocaleString()}
            </span> 元 (未稅)
          </div>
        </div>
      )}
    </div>
  );
}

/** 二、共同檢核項目（項序 1 ~ 7） */
export default function CommonItemsCard({ data, update, open, onToggle }) {
  const purpose = getPurpose(data.purposeType);
  const toggle = (field, text) => (
    <CheckToggle checked={data[field]} onChange={(v) => update({ [field]: v })}>{text}</CheckToggle>
  );

  return (
    <CollapsibleCard
      open={open}
      onToggle={onToggle}
      accent="#3B82F6"
      icon={CheckCircle}
      title="二、共同檢核項目"
      badge="共 7 項"
      bodyClassName="fc-stack"
    >
      {/* 項序 1：外包工作申請單時效（未提前辦理需填延遲原因） */}
      <div className="fc-item">
        <div className="fc-row fc-row--top fc-row--gap">
          <div>
            <span className="fc-item-title">
              外包工作申請單時效 <RequiredMark />
            </span>
            <p className="fc-desc fc-mt-2">
              {data.item1_time_checked
                ? '已提前到期日或需求日至少二個月辦理。'
                : '未提前辦理，請填寫延遲原因說明：'}
            </p>
          </div>
          <CheckToggle nowrap checked={data.item1_time_checked} onChange={(v) => update({ item1_time_checked: v })}>
            已提前辦理 [ ✓ ]
          </CheckToggle>
        </div>
        {!data.item1_time_checked && (
          <div className="fc-subsection">
            <label className="fc-label fc-label--danger fc-label--strong">
              * 請說明延遲原因（未提前辦理時必填，支援換行輸入）：
            </label>
            <textarea
              rows={2}
              value={data.item1_delay_reason}
              onChange={(e) => update({ item1_delay_reason: e.target.value })}
              placeholder="請填寫延遲辦理原因（支援換行輸入）..."
              className="fc-textarea fc-textarea--danger"
            />
          </div>
        )}
      </div>

      <CheckItem
        title={purpose.cycleLabel}
        required
        desc={`已確認申請單與承攬書之${purpose.cycleLabel}一致。`}
        control={toggle('item2_payment_checked', '一致 [ ✓ ]')}
      />
      <CheckItem
        title="法務室業洽函"
        required
        desc="已提供法務室業洽函。"
        control={toggle('item3_legal_letter_checked', '已提供 [ ✓ ]')}
      />
      <CheckItem
        title="法務室斧正意見"
        required
        desc="已提供法務室斧正意見。"
        control={toggle('item4_legal_opinion_checked', '已提供 [ ✓ ]')}
      />
      <CheckItem
        title="修正後承攬書/合約書"
        required
        desc="已提供。（初審階段可保留修訂痕跡；上傳 MIS 定稿檔案不得有任何註解痕跡）"
        control={toggle('item5_contract_checked', '已提供 [ ✓ ]')}
      />

      <AssetProofItem data={data} update={update} />

      <CheckItem
        title="施工作業安全告知單"
        required
        desc="已提供，工期與承攬書一致並完成簽名。"
        control={toggle('item7_safety_checked', '已簽名 [ ✓ ]')}
      />
    </CollapsibleCard>
  );
}
