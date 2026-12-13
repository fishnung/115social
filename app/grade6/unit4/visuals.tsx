import type { Card, Concept } from "./content";

const visuals: Record<string, [string, string][]> = {
  order: [["不同需求", "車輛要停放 · 住戶要進出"], ["共同規範", "讓雙方知道怎麼協調"]],
  moral: [["做出承諾", "答應準時歸還借物"], ["良心與信任", "想起承諾，主動歸還"]],
  law: [["交通號誌", "駕駛看到紅燈要停"], ["行人安全", "用路人依號誌通行"]],
  rights: [["人民受到保障", "有機會就學，也能表達意見"], ["政府的責任", "依法律保障人民"]],
  obligations: [["依法律規定", "了解哪些事依法應完成"], ["依條件履行", "具體條件可因事項而不同"]],
  services: [["生活案例", "社區道路需要定期維修"], ["背後的支持", "經費與人力持續投入"]],
  authority: [["憲法", "權力有依據和界線"], ["各機關", "依法做各自負責的事"]],
  levels: [["看範圍", "全國交通安全政策"], ["看現場", "校門口人行道和路口"]],
  oversight: [["路口改善", "依權責安排措施"], ["追蹤進度", "檢查計畫有沒有落實"]],
  film: [["2013 年", "《十二夜》呈現收容所處境"], ["社會討論", "民眾開始關心收容動物"]],
  advocacy: [["民間參與", "提出改善訴求"], ["制度改變", "修法、調整收容政策"]],
  followup: [["觀察結果", "部分收容所空間不足"], ["持續改善", "認養、教育與登記"]],
};

export function CardGraphic({ card }: { card: Card }) {
  return <figure className="civ-visual" aria-label={card.title + "圖文線索"}>
    {visuals[card.id].map(([label, text]) => <div key={label}><b>{label}</b><span>{text}</span></div>)}
  </figure>;
}

export function StreetlightGraphic() {
  return <figure className="civ-streetlight-art" aria-label="路燈修復前後對照。故障時燈不亮，維修後同一條路有照明。">
    {[false, true].map(lit => <div key={String(lit)}>
      <svg viewBox="0 0 240 144" aria-hidden="true">
        <rect width="240" height="144" fill="#223b53" />
        <path d="M0 100H240V144H0Z" fill="#495b66" />
        <path d="M0 124H240" stroke="#b6c2bc" strokeWidth="2" strokeDasharray="14 11" />
        <path d="M16 100V65L39 49 62 65V100M182 100V73L203 57 224 73V100" fill="#334c5b" />
        {lit && <path d="M119 43H139L196 126H65Z" fill="#fff0a6" opacity=".58" />}
        <path d="M91 109V55Q91 35 110 35H129" fill="none" stroke="#bed0d3" strokeWidth="6" />
        <path d="M115 34H137L143 44H112Z" fill={lit ? "#ffed9f" : "#789099"} />
        <circle cx="181" cy="24" r="8" fill="#d9e8e4" />
      </svg>
      <b>{lit ? "修復後 · 恢復照明" : "故障時 · 路燈不亮"}</b>
    </div>)}
  </figure>;
}

export function OpeningGraphic({ kind }: { kind: Concept }) {
  if (kind !== "norms" && kind !== "government") return null;
  return <figure className="civ-opening" aria-label={kind === "norms" ? "車輛停在門口附近，住戶希望保留進出空間" : "校門口路口，行人穿越道靠近車道"}>
    <svg viewBox="0 0 480 142" aria-hidden="true">
      <rect width="480" height="142" rx="14" fill="#e6f2e9" />
      <path d="M0 89H480V142H0Z" fill="#537075" /><path d="M0 120H480" stroke="#f4db8b" strokeWidth="4" strokeDasharray="18 12" />
      {kind === "norms" ? <>
        <path d="M46 86V28H153V86" fill="#b57f56" /><path d="M82 86V49H119V86" fill="#fff4d4" />
        <path d="M124 105h141V83l-25-9-17-20h-54l-24 22-21 9Z" fill="#1d6474" />
        <path d="m161 76 15-15h42l12 15Z" fill="#e3f4f0" />
        <circle cx="151" cy="106" r="10" fill="#203e44" /><circle cx="235" cy="106" r="10" fill="#203e44" />
        <path d="M320 73h86" stroke="#9e521d" strokeWidth="5" strokeLinecap="round" /><path d="m324 73 14-10m-14 10 14 10" stroke="#9e521d" strokeWidth="5" strokeLinecap="round" />
      </> : <>
        <path d="M70 88V38H171V88M63 39l57-24 59 24" fill="#b57f56" /><path d="M104 87V53h33v34" fill="#fff4d4" />
        <path d="M237 89v53m21-53v53m21-53v53m21-53v53" stroke="#fff" strokeWidth="10" />
        <path d="M348 91V25" stroke="#203e44" strokeWidth="7" /><rect x="332" y="20" width="32" height="53" rx="5" fill="#203e44" />
        <circle cx="348" cy="34" r="7" fill="#dd7b63" /><circle cx="348" cy="56" r="7" fill="#a2ce9b" />
      </>}
    </svg>
  </figure>;
}

export function ScenarioEvidence() {
  return <div className="civ-case">
    <p>學校附近的人行道經常被機車占用，部分學生和行動不便的居民得繞到車道通行。</p>
    <p>居民向地方政府反映，希望改善人行道與停車管理。政府實施措施後，持續記錄違規占用情形。</p>
    <table>
      <caption>人行道違規占用通報｜改善前後比較</caption>
      <thead><tr><th scope="col">觀察期間</th><th scope="col">每週違規占用通報次數</th></tr></thead>
      <tbody><tr><th scope="row">改善前</th><td>24 件</td></tr><tr><th scope="row">改善後</th><td>9 件</td></tr></tbody>
    </table>
    <small className="civ-simulation-note">教學模擬資料</small>
  </div>;
}
