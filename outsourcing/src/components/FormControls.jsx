import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import BasicConditionsCard from './form/BasicConditionsCard';
import CommonItemsCard from './form/CommonItemsCard';
import ExclusiveItemsCard from './form/ExclusiveItemsCard';
import OperatorCard from './form/OperatorCard';
import GuidelinesCard from './form/GuidelinesCard';
import './form/formControls.css';

const ALL_CARDS = ['core', 'common', 'exclusive', 'operator', 'guidelines'];
const setAll = (open) => Object.fromEntries(ALL_CARDS.map((key) => [key, open]));

/** 左側檢核表編輯面板：管理卡片展開狀態，並將各卡片的欄位變更合併回表單資料 */
export default function FormControls({ data, onChange }) {
  // 卡片展開 / 收合狀態（外包檢核作業須知預設收合）
  const [cardStates, setCardStates] = useState({ ...setAll(true), guidelines: false });

  const toggleCard = (key) => setCardStates((prev) => ({ ...prev, [key]: !prev[key] }));
  const expandAll = () => setCardStates(setAll(true));
  const collapseAll = () => setCardStates(setAll(false));
  // 僅保留核心發包條件，收合其他卡片
  const collapseAux = () => setCardStates((prev) => ({ ...setAll(false), core: prev.core }));

  const update = (patch) => onChange({ ...data, ...patch });
  const cardProps = (key) => ({ data, update, open: cardStates[key], onToggle: () => toggleCard(key) });

  return (
    <div className="fc-panel">
      {/* 頂部操作工具條 */}
      <div className="editor-section-header">
        <span className="editor-section-title">
          <Layers className="fc-icon-18" style={{ color: 'var(--primary-color)' }} />
          檢核表編輯面板
        </span>
        <div className="editor-quick-actions">
          <button type="button" className="btn-xs" onClick={expandAll} title="展開所有填寫卡片">
            全部展開
          </button>
          <button type="button" className="btn-xs" onClick={collapseAll} title="收合所有卡片以瀏覽整體清單">
            全部收合
          </button>
          <button type="button" className="btn-xs" onClick={collapseAux} title="僅保留核心發包條件，收合其他卡片">
            收合次要
          </button>
        </div>
      </div>

      <BasicConditionsCard {...cardProps('core')} />
      <CommonItemsCard {...cardProps('common')} />
      <ExclusiveItemsCard {...cardProps('exclusive')} />
      <OperatorCard {...cardProps('operator')} />
      <GuidelinesCard {...cardProps('guidelines')} />

      {/* 底部版權宣告 */}
      <footer className="sidebar-copyright">
        <p>長庚大學 外包工作申請單檢核表系統</p>
        <p>CGU Online Outsourcing Checklist System · © 2026</p>
      </footer>
    </div>
  );
}
