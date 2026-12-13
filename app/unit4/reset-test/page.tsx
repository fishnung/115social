"use client";

import { useState } from "react";
import { clearLocalTestRecords } from "../records";
import "../unit4.css";

export default function ResetUnitFourTest() {
  const [status, setStatus] = useState("");
  const [cleared, setCleared] = useState(false);
  const unit = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/unit4/`;

  return <main className="u4">
    <section className="u4-wrap u4-entry">
      <div className="u4-panel">
        <h1>清除五年級第四單元的本機測試紀錄</h1>
        <p>清除這個瀏覽器裡五年一班 99 號的課前及課後進度、作答和草稿。清除後無法復原。</p>
        <div className="u4-actions">
          <button type="button" className="u4-button" disabled={cleared} onClick={() => {
            try {
              clearLocalTestRecords();
              setCleared(true);
              setStatus("99 號的本機測試紀錄已清除。");
            } catch {
              setStatus("瀏覽器無法清除本機紀錄，請檢查網站儲存設定後再試。");
            }
          }}>清除 99 號課前與課後測試紀錄</button>
          <a className="u4-button u4-secondary" href={unit}>回到五年級第四單元</a>
        </div>
        <p role="status">{status}</p>
      </div>
    </section>
  </main>;
}
