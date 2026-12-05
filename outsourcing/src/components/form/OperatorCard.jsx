import React from 'react';
import { User } from 'lucide-react';
import { CollapsibleCard, RequiredMark } from './FormParts';

/** 四、經辦人員署名 */
export default function OperatorCard({ data, update, open, onToggle }) {
  return (
    <CollapsibleCard
      open={open}
      onToggle={onToggle}
      accent="#8B5CF6"
      icon={User}
      title="四、經辦人員署名"
      badge={`經辦：${data.operator || '未填'}`}
    >
      <div className="form-group">
        <label>經辦人員 <RequiredMark>* 必填署名</RequiredMark></label>
        <input
          type="text"
          value={data.operator}
          onChange={(e) => update({ operator: e.target.value })}
          placeholder="例如：張廷甄"
        />
      </div>
    </CollapsibleCard>
  );
}
