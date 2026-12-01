import type { Metadata } from "next";
import { QuickUpdateView } from "@/components/money/quick-update-view";

export const metadata: Metadata = { title: "Quick update" };

export default function QuickUpdatePage() {
  return <QuickUpdateView />;
}
