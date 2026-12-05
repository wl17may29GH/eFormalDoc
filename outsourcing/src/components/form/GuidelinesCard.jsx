import React from 'react';
import { BookOpen } from 'lucide-react';
import { CollapsibleCard } from './FormParts';

// 秘書室 / MIS 外包作業規定（原列於檢核表最下方的灰字備註）
const GUIDELINES = [
  { title: '合約修訂：', text: '修正後承攬書/合約書，初審階段可以保留修訂情形；惟最終上傳 MIS 之定稿檔案不得有任何修正、註解痕跡。' },
  { title: '一般勞務 / 場地外租：', text: '非屬固定資產設備維護之外包工作申請，固定資產建檔證明得免附，保固證明可免。' },
  { title: '呈報審查：', text: '備妥相關文件，先 email 至秘書室專人審查 (yuchen@gap.cgu.edu.tw)，信件主旨：「ＯＯＯ續外包案審查_ＯＯ/ＯＯ/ＯＯ到期」，審查完畢再至 MIS 辦理相關申請程序。' },
  { title: '計價進位規範：', text: '計算單價、月工作量乘積或總價時，如有衍生小數點進位差異，一律以「四捨五入」方式取至整數元核算，確保合約金額、外包申請單與報價單各項金額完全一致。' },
];

/** 五、外包作業檢核須知 */
export default function GuidelinesCard({ open, onToggle }) {
  return (
    <CollapsibleCard
      open={open}
      onToggle={onToggle}
      accent="#64748B"
      icon={BookOpen}
      title="五、外包作業檢核須知 (秘書室/MIS規定)"
      bodyClassName="fc-guidelines"
    >
      {GUIDELINES.map((g, i) => (
        <div key={g.title} className="fc-guideline">
          <span className="fc-guideline-no">{`${i + 1}.`}</span>
          <span><strong>{g.title}</strong>{g.text}</span>
        </div>
      ))}
    </CollapsibleCard>
  );
}
