import { useEffect, useState } from "react";
import type { LearningEvent, Mode } from "./records";
import { scorePercent } from "./assessment";

export type StationScore = { label: string; points: number; total: number };

const axes = [[0, -1], [1, 0], [0, 1], [-1, 0]];

function drawRadar(ctx: CanvasRenderingContext2D, scores: StationScore[]) {
  const centerX = 470;
  const centerY = 720;
  const radius = 182;
  function polygon(values: number[]) {
    ctx.beginPath();
    axes.forEach(([x, y], index) => {
      const point = [centerX + x * radius * values[index], centerY + y * radius * values[index]] as const;
      if (index === 0) ctx.moveTo(...point);
      else ctx.lineTo(...point);
    });
    ctx.closePath();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#9ab9ab";
  for (const level of [0.25, 0.5, 0.75, 1]) {
    polygon(axes.map(() => level));
    ctx.stroke();
  }
  for (const [x, y] of axes) {
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + x * radius, centerY + y * radius);
    ctx.stroke();
  }
  const values = scores.map(score => score.total ? score.points / score.total : 0);
  polygon(values);
  ctx.fillStyle = "#2a8c7970";
  ctx.fill();
  ctx.strokeStyle = "#126653";
  ctx.lineWidth = 5;
  ctx.stroke();
  values.forEach((value, index) => {
    if (!scores[index].total) return;
    const [x, y] = axes[index];
    ctx.beginPath();
    ctx.arc(centerX + radius * value * x, centerY + radius * value * y, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#126653";
    ctx.fill();
  });
  ctx.textAlign = "center";
  ctx.font = "700 25px sans-serif";
  ctx.fillStyle = "#163e43";
  const positions = [[470, 510], [754, 720], [470, 947], [189, 720]];
  scores.forEach((score, index) => ctx.fillText("第 " + (index + 1) + " 站", positions[index][0], positions[index][1]));
}

export function Certificate({ studentKey, completion, mode, summary, scores, chartNote }: {
  studentKey: string; completion: LearningEvent; mode: Mode; summary: string; scores: StationScore[]; chartNote?: string;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [image, setImage] = useState<{ url: string; signature: string }>();
  const title = mode === "pre" ? "自主探索完成證書" : "概念挑戰完成證書";
  const date = new Intl.DateTimeFormat("zh-TW", { dateStyle: "long", timeZone: "Asia/Taipei" }).format(new Date(completion.at));
  const number = "G6U4-" + completion.id.slice(0, 8).toUpperCase();
  const signature = JSON.stringify([name.trim(), summary, scores, chartNote, date, number]);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  function prepareImage() {
    if (!name.trim()) return;
    setError("");
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1130;
    const context = canvas.getContext("2d");
    if (!context) { setError("目前無法產生圖片，請換用其他瀏覽器再試。"); return; }
    const ctx = context;
    ctx.fillStyle = "#fffaeb";
    ctx.fillRect(0, 0, 1600, 1130);
    ctx.strokeStyle = "#115b51";
    ctx.lineWidth = 28;
    ctx.strokeRect(35, 35, 1530, 1060);
    ctx.strokeStyle = "#bf902d";
    ctx.lineWidth = 5;
    ctx.strokeRect(70, 70, 1460, 990);
    ctx.fillStyle = "#115b51";
    ctx.fillRect(113, 108, 1374, 10);

    function line(text: string, x: number, y: number, size: number, align: CanvasTextAlign = "center", width = 1320) {
      ctx.textAlign = align;
      ctx.fillStyle = "#123f45";
      ctx.font = `700 ${size}px sans-serif`;
      ctx.fillText(text, x, y, width);
    }
    line("115 社會自主學習網 · 六年級第四單元", 800, 181, 34);
    line(title, 800, 266, 69);
    line(name.trim(), 800, 360, 66);
    line("生活中的規範與運作", 800, 422, 39);
    line("學習結果報告｜四站雷達圖", 470, 474, 30);
    drawRadar(ctx, scores);
    line(summary, 890, chartNote ? 488 : 513, 30, "left", 540);
    if (chartNote) line(chartNote, 890, 525, 25, "left", 540);
    scores.forEach(({ label, points, total }, index) => {
      const y = 583 + 82 * index;
      ctx.fillStyle = index % 2 ? "#eeeedb" : "#e3f0e7";
      ctx.fillRect(890, y - 39, 542, 60);
      line("第 " + (index + 1) + " 站 · " + label, 913, y, 28, "left", chartNote ? 295 : 390);
      const value = total ? `${scorePercent(points, total)}%（${points}／${total}）` : "無提交紀錄";
      line(value, 1406, y, 28, "right", chartNote ? 180 : 78);
    });
    line(studentKey + "　·　" + date + "　·　" + number, 800, 1013, 26);
    canvas.toBlob(blob => {
      if (!blob) { setError("圖片暫時無法產生，請再試一次。"); return; }
      setImage({ url: URL.createObjectURL(blob), signature });
    }, "image/png");
  }

  return <div className="u4-certificate">
    <div className="u4-certificate-art" aria-hidden="true" />
    <h3>{title}</h3><p>〈生活中的規範與運作〉</p>
    <p>{studentKey} · {date}</p>
    <label htmlFor={"civ-certificate-name-" + mode}>證書姓名</label>
    <input id={"civ-certificate-name-" + mode} value={name} onChange={event => setName(event.target.value)}
      autoComplete="off" maxLength={32} placeholder="輸入顯示在證書上的姓名" />
    <small>姓名只用來產生報告圖片。</small>
    {image?.signature === signature ? <>
      <img className="civ-certificate-image" src={image.url} alt={title + "與四站雷達圖"} width="1600" height="1130" />
      <a className="u4-button u4-gold" href={image.url} download={title + "-" + studentKey + ".png"}>下載 PNG 學習報告</a>
    </> : <button type="button" className="u4-button u4-gold" disabled={!name.trim()} onClick={prepareImage}>產生 PNG 學習報告</button>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
