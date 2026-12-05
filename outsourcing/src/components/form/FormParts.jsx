import React from 'react';
import { CheckSquare, Square } from 'lucide-react';

/** 必填標示：預設為緊接標題的紅色「*」；tag 版本為與標題間隔 4px 的「* 必填」類文字 */
export function RequiredMark({ tag = false, children = '*' }) {
  return <span className={tag ? 'fc-required fc-required--tag' : 'fc-required'}>{children}</span>;
}

/** 勾選框 + 狀態文字（勾選時文字為藍色） */
export function CheckToggle({ checked, onChange, nowrap = false, children }) {
  return (
    <label className={nowrap ? 'fc-check fc-nowrap' : 'fc-check'}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={checked ? 'fc-check-text is-checked' : 'fc-check-text'}>{children}</span>
    </label>
  );
}

/** 「略」/「可免 [ ✓ ]」等不可勾選的狀態標示 */
export function StatusBadge({ exempt = false, children }) {
  return <span className={exempt ? 'fc-badge fc-badge--exempt' : 'fc-badge'}>{children}</span>;
}

/**
 * 單列檢核項目：左側標題與說明，右側勾選框或狀態標示
 * required：標題後加「*」；requiredTag：標題後加間隔 4px 的必填文字（如「* 必選」）
 */
export function CheckItem({ title, required = false, requiredTag, desc, control, alignTop = false }) {
  return (
    <div className={alignTop ? 'fc-item fc-row fc-row--top' : 'fc-item fc-row'}>
      <div>
        <span className="fc-item-title">
          {title}
          {required && <> <RequiredMark /></>}
          {requiredTag && <RequiredMark tag>{requiredTag}</RequiredMark>}
        </span>
        <p className="fc-desc">{desc}</p>
      </div>
      {control}
    </div>
  );
}

/**
 * 互斥選項按鈕群組（發包類型、發包目的、與前案是否一致…）
 * options：[{ value, label, title? }]；compact：三選一時單行緊湊排列
 */
export function ChoiceButtons({ options, value, onSelect, compact = false, spaced = false }) {
  const gridClass = ['fc-choices', options.length === 3 && 'fc-choices--3', spaced && 'fc-choices--spaced'].filter(Boolean).join(' ');
  return (
    <div className={gridClass}>
      {options.map((opt) => {
        const selected = value === opt.value;
        const Icon = selected ? CheckSquare : Square;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(opt.value)}
            className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}${compact ? ' fc-choice--compact' : ''}`}
            title={opt.title}
          >
            <Icon className="fc-icon-16" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/** 可收合卡片外框：左側色條、標題列（圖示、標題、摘要標籤、箭頭）與內容區 */
export function CollapsibleCard({ open, onToggle, accent, icon: Icon, title, badge, bodyClassName = '', children }) {
  return (
    <section className={`collapsible-card ${open ? 'expanded' : 'collapsed'}`} style={{ borderLeft: `3px solid ${accent}` }}>
      <div className="card-header-bar" onClick={onToggle}>
        <div className="card-title-left">
          <Icon className="fc-icon-18" style={{ color: accent }} />
          <span>{title}</span>
          {badge != null && <span className="card-badge-summary">{badge}</span>}
        </div>
        <span className="toggle-arrow">▼</span>
      </div>
      <div className={`card-body-content ${bodyClassName}`.trim()}>
        {children}
      </div>
    </section>
  );
}
