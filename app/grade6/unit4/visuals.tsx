import type { Clue } from "./content";

export function InfoGraphic({ clue }: { clue: Clue }) {
  return <div className="u4-schematic g6u4-infographic">
    <ol aria-label={clue.title + "圖文線索"}>
      {clue.visual.map(([label, text]) => <li key={label}><b>{label}</b><span>{text}</span></li>)}
    </ol>
    {clue.id === "participation" && <Evidence type="chart" />}
  </div>;
}

const chart = [
  { year: "109", count: 8893 }, { year: "110", count: 8647 }, { year: "111", count: 7863 },
  { year: "112", count: 7954 }, { year: "113", count: 7199 },
];

export function Evidence({ type }: { type: string }) {
  if (type === "chart") return <figure className="g6u4-evidence">
    <figcaption><b>酒後駕車肇事件數</b><small>民國 109–113 年，單位為件</small></figcaption>
    <ul className="g6u4-bars" aria-label="各年酒後駕車肇事件數">
      {chart.map(({ year, count }) => <li key={year} aria-label={year + " 年 " + count + " 件"}>
        <span>{year} 年</span><i aria-hidden="true"><i style={{ width: count / 100 + "%" }} /></i>
        <b>{count.toLocaleString("zh-TW")}</b>
      </li>)}
    </ul>
    <small>依課本第 94 頁重繪，原資料來源為警政署統計室。</small>
  </figure>;
  if (type === "walkway") return <figure className="g6u4-evidence">
    <div className="g6u4-walkway" aria-label="走道原可通行，箱子堆在中央後，人必須繞行" role="img">
      <span>走道入口</span><b>堆放箱子</b><span>人要繞行</span>
    </div>
    <figcaption>模擬現場示意圖</figcaption>
  </figure>;
  if (type === "large-print") return <figure className="g6u4-evidence">
    <div className="g6u4-print" role="img" aria-label="相同的三個觀察重點印成小字和大字兩種版本">
      <div><small>原版</small><span>看地點<br />找問題<br />記錄線索</span></div>
      <div><small>大字版</small><b>看地點<br />找問題<br />記錄線索</b></div>
    </div>
    <figcaption>同一份課堂資料的兩種版面</figcaption>
  </figure>;
  return <figure className="g6u4-evidence">
    <figcaption><b>收容所觀察紀錄</b></figcaption>
    <div className="g6u4-shelter">
      <div><b>已在所內</b><span>部分犬隻等了很久，還沒有人認養。</span></div>
      <div><b>新通報</b><span>社區仍出現新的棄養個案。</span></div>
    </div>
    <small>依課本第 96–97 頁設計的模擬案例。</small>
  </figure>;
}
