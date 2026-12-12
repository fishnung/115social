import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "土地的利用與變遷｜五年級第四單元",
  description: "從臺灣地形、海岸和環境變化找線索，完成三個土地利用自主學習任務。",
};

export default function Unit4Layout({ children }: { children: ReactNode }) {
  return children;
}
