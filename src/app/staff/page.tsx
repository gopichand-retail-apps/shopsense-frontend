import type { Metadata } from "next";
import { StaffStatus } from "@/components/StaffStatus";
import { bundledModel } from "@/lib/bundled-model";
import { copy } from "@/lib/model";

export const metadata: Metadata = {
  title: copy(bundledModel, "staffTitle"),
  robots: { index: false, follow: false },
};

export default function StaffPage() {
  return <StaffStatus />;
}
