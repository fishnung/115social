import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "生活中的規範與運作｜六年級第四單元",
  description: "從日常規範、憲法保障到公民參與，完成四站社會自主學習。",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
