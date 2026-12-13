import React from "react";
import { createRoot } from "react-dom/client";
import "../../app/globals.css";
import Home from "../../app/page";
import Courses from "../../app/courses/page";
import Unit2 from "../../app/unit2/page";
import Unit3 from "../../app/unit3/page";
import Unit4 from "../../app/unit4/page";
import Grade6Unit1 from "../../app/grade6/unit1/page";
import Grade6Unit2 from "../../app/grade6/unit2/page";
import Grade6Unit3 from "../../app/grade6/unit3/page";

const repoBase = "/115social";
const pathname = window.location.pathname.replace(repoBase, "").replace(/\/$/, "") || "/";
const Grade6Unit4 = React.lazy(() => import("../../app/grade6/unit4/page"));
const ResetUnitFourTest = React.lazy(() => import("../../app/unit4/reset-test/page"));
const Page = pathname === "/unit4/reset-test"
  ? ResetUnitFourTest
  : pathname === "/grade6/unit4"
  ? Grade6Unit4
  : pathname.startsWith("/grade6/unit3")
  ? Grade6Unit3
  : pathname.startsWith("/grade6/unit2")
  ? Grade6Unit2
  : pathname.startsWith("/grade6/unit1")
  ? Grade6Unit1
  : pathname === "/unit4"
  ? Unit4
  : pathname.startsWith("/unit3")
  ? Unit3
  : pathname.startsWith("/unit2")
  ? Unit2
  : pathname.startsWith("/unit1")
    ? Home
    : Courses;

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <React.Suspense fallback={null}><Page /></React.Suspense>
  </React.StrictMode>,
);
