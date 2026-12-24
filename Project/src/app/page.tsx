import type { Metadata } from "next";
import { RibbonHero } from "@/components/intro/RibbonHero";

export const metadata: Metadata = {
  title: "WORKSPACE — All Work in One Place",
  description: "แนะนำระบบ WORKSPACE รวมงาน แชท ไฟล์ และทีมไว้ในที่เดียว",
};

export default function HomeIntroPage() {
  return <RibbonHero />;
}
