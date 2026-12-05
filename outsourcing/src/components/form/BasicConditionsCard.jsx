import React from 'react';
import { Settings } from 'lucide-react';
import { PURPOSE_OPTIONS, getPurpose } from '../../constants/formPresets';
import { ChoiceButtons, CollapsibleCard } from './FormParts';

const OUTSOURCE_TYPE_OPTIONS = [
  { value: 'initial', label: '首次外包' },
  { value: 'renew', label: '續外包重新發包' },
];

const PURPOSE_CHOICES = Object.entries(PURPOSE_OPTIONS).map(([value, opt]) => ({
  value,
  label: opt.label,
  title: `${opt.label} (${opt.hint})`,
}));

/** 一、發包基本條件：發包類型、發包目的、標的性質 */
export default function BasicConditionsCard({ data, update, open, onToggle }) {
  const purpose = getPurpose(data.purposeType);
  return (
    <CollapsibleCard
      open={open}
      onToggle={onToggle}
      accent="var(--primary-color)"
      icon={Settings}
      title="一、發包基本條件"
      badge={`${data.outsourceType === 'initial' ? '首次外包' : '續外包'} · ${purpose.label}`}
    >
      <div className="form-grid">
        <div className="form-group col-span-2">
          <label>發包類型</label>
          <ChoiceButtons
            spaced
            options={OUTSOURCE_TYPE_OPTIONS}
            value={data.outsourceType}
            onSelect={(outsourceType) => update({ outsourceType })}
          />
        </div>

        <div className="form-group col-span-2">
          <label>發包目的</label>
          <ChoiceButtons
            spaced
            compact
            options={PURPOSE_CHOICES}
            value={data.purposeType}
            onSelect={(purposeType) => update({ purposeType })}
          />
        </div>

        <div className="col-span-2 fc-mt-4">
          <div className="fc-nature">
            標的性質：{purpose.nature}{purpose.nature.includes(purpose.hint) ? '' : `（${purpose.hint}）`}
          </div>
        </div>
      </div>
    </CollapsibleCard>
  );
}
