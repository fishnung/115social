import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { LearningEvent, Mode } from "./records";
import { formatScore } from "./results";
import type { LearningResults } from "./results";

type StationResult = LearningResults["stations"][number];
const axes = [[0, -1], [Math.sqrt(3) / 2, 0.5], [-Math.sqrt(3) / 2, 0.5]];
const levels = [0.25, 0.5, 0.75, 1];
const labels = [[220, 26], [363, 244], [77, 244]];
const position = (index: number, ratio: number) => [220 + axes[index][0] * 132 * ratio, 166 + axes[index][1] * 132 * ratio];
const triangle = (ratios: number[]) => ratios.map((ratio, index) => position(index, ratio).join(",")).join(" ");

function Radar({ results, chartRef }: { results: StationResult[]; chartRef: React.RefObject<SVGSVGElement | null> }) {
  const ratios = results.map(item => item.total ? item.correct / item.total : 0);
  return <svg ref={chartRef} viewBox="0 0 440 257" width="440" height="257" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g fill="none" stroke="#98b6a8" strokeWidth="1.3">
      {levels.map(level => <polygon key={level} points={triangle([level, level, level])} />)}
      {axes.map((_, index) => {
        const [x, y] = position(index, 1);
        return <line key={index} x1="220" y1="166" x2={x} y2={y} />;
      })}
    </g>
    <polygon points={triangle(ratios)} fill="#298775" fillOpacity="0.32" stroke="#126453" strokeWidth="3" />
    {ratios.map((ratio, index) => {
      if (!results[index].total) return null;
      const [x, y] = position(index, ratio);
      return <circle key={index} cx={x} cy={y} r="5" fill="#126453" />;
    })}
    <g fill="#163f3b" fontFamily="sans-serif" fontSize="19" fontWeight="700" textAnchor="middle">
      {labels.map(([x, y], i) => <text key={i} x={x} y={y}>第 {i + 1} 站</text>)}
    </g>
    <text x="229" y="174" fill="#49625f" fontFamily="sans-serif" fontSize="13">0%</text>
  </svg>;
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

async function reportImage(chart: SVGSVGElement, name: string, title: string, date: string, number: string, results: LearningResults, mode: Mode) {
  const chartUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(chart)], { type: "image/svg+xml;charset=utf-8" }));
  const hero = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/unit4/hero.jpg`;
  try {
    const [radar, banner] = await Promise.all([loadImage(chartUrl), loadImage(hero).catch(() => null)]);
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1100;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const line = (text: string, x: number, y: number, size: number, width: number, color = "#173f3b", weight = 700) => {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px sans-serif`;
      ctx.fillText(text, x, y, width);
    };
    fill("#104842", 0, 0, 1600, 1100);
    fill("#fffaf0", 26, 26, 1548, 1048);
    ctx.strokeStyle = "#d3a752";
    ctx.lineWidth = 4;
    ctx.strokeRect(47, 47, 1506, 1006);
    fill("#174841", 64, 64, 1472, 300);
    if (banner) {
      const band = 300 * banner.naturalWidth / 870;
      ctx.drawImage(banner, 0, (banner.naturalHeight - band) / 2, banner.naturalWidth, band, 666, 64, 870, 300);
      const gradient = ctx.createLinearGradient(666, 0, 1200, 0);
      gradient.addColorStop(0, "#174841");
      gradient.addColorStop(1, "#17484100");
      ctx.fillStyle = gradient;
      ctx.fillRect(666, 64, 870, 300);
    }
    line("115 社會自主學習網 · 五年級第四單元", 112, 135, 29, 660, "#f6d78e");
    line(title, 112, 225, 70, 720, "#fffaf0");
    line("土地的利用與變遷", 112, 295, 40, 670, "#fffaf0");
    line(name, 115, 460, 56, 740);
    line("三站學習成果", 115, 550, 36, 670);
    ctx.drawImage(radar, 88, 574, 675, 394);
    line(mode === "pre" ? "課前概念整理" : `課後總分 ${formatScore(results.score)}／100 分`, 840, 465, 43, 644);
    const note = mode === "pre" ? "雷達圖｜各站概念整理的累計正確率" : "雷達圖｜概念挑戰與檢查理解的累計正確率";
    line(note, 840, 526, 29, 644, "#49625f", 500);
    results.stations.forEach((station, index) => {
      const y = 570 + index * 113;
      fill(index % 2 ? "#f6eed7" : "#e6f1e6", 840, y, 630, 86);
      line(`第 ${station.number} 站 · ${station.label}`, 864, y + 56, 29, 370);
      const value = station.total ? `${formatScore(100 * station.correct / station.total)}%（${station.correct}／${station.total}）` : "尚無提交紀錄";
      line(value, 1250, y + 56, 28, 198);
    });
    line(`完成日期 ${date}　·　${number}`, 114, 1014, 25, 1370, "#49625f");
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("PNG generation failed"));
    }, "image/png"));
  } finally {
    URL.revokeObjectURL(chartUrl);
  }
}

export default function LearningReport({ mode, results, completion, beforeGenerate }: {
  mode: Mode; results: LearningResults; completion: LearningEvent; beforeGenerate?: () => boolean;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [image, setImage] = useState<{ url: string; signature: string }>();
  const chart = useRef<SVGSVGElement>(null);
  const title = mode === "pre" ? "課前學習成果報告" : "課後學習成果證書";
  const date = new Intl.DateTimeFormat("zh-TW", { dateStyle: "long", timeZone: "Asia/Taipei" }).format(new Date(completion.at));
  const number = `G5U4-${completion.id.slice(0, 12).toUpperCase()}`;
  const signature = JSON.stringify([name.trim(), results, date, number]);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  async function prepare(event: FormEvent) {
    event.preventDefault();
    if (!chart.current || !name.trim() || busy || beforeGenerate?.() === false) return;
    setBusy(true);
    setError("");
    try {
      const blob = await reportImage(chart.current, name.trim(), title, date, number, results, mode);
      setImage({ url: URL.createObjectURL(blob), signature });
    } catch {
      setError("目前無法產生圖片，請再試一次。");
    } finally {
      setBusy(false);
    }
  }

  return <section className="u4-certificate u4-report" aria-labelledby="u4-finish-title">
    <div className="u4-certificate-art" aria-hidden="true" />
    <h3 id="u4-finish-title">{title}</h3>
    <div className="u4-report-results">
      <Radar results={results.stations} chartRef={chart} />
      <div>
        <h4>三站學習成果</h4>
        <p>{mode === "pre" ? "彙整各站概念整理的首次提交與每次修正。" : "彙整各站概念挑戰與檢查理解的首次提交與每次修正。"} 每站以累計正確次數除以提交次數。</p>
        <ul>{results.stations.map(station => <li key={station.id}>
          <b>第 {station.number} 站 · {station.label}</b><span>{station.total
            ? `累計正確 ${station.correct}／${station.total} 次（${formatScore(100 * station.correct / station.total)}%）`
            : "尚無提交紀錄"}</span>
        </li>)}</ul>
      </div>
    </div>
    <form className="u4-report-form" onSubmit={prepare}>
      <label htmlFor="u4-certificate-name">姓名</label>
      <input id="u4-certificate-name" value={name} onChange={event => setName(event.target.value)} maxLength={20}
        autoComplete="off" placeholder="輸入要顯示在圖片上的姓名" required />
      {image?.signature === signature ? <a className="u4-button u4-gold" href={image.url} download={`五年級第四單元${title}.png`}>
        下載 PNG {mode === "pre" ? "報告" : "證書"}
      </a> : <button type="submit" className="u4-button u4-gold" disabled={!name.trim() || busy}>
        {busy ? "正在產生圖片" : `產生${mode === "pre" ? "報告" : "證書"}`}
      </button>}
      <small>姓名只用來產生圖片。</small>
      {error && <p role="alert">{error}</p>}
    </form>
    {image?.signature === signature && <img className="u4-picture" src={image.url} alt={`${title} PNG 預覽，包含三站雷達圖`} width="1600" height="1100" />}
  </section>;
}
