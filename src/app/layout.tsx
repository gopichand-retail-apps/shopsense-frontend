import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/roboto/wght.css";
import "@fontsource-variable/roboto-slab/wght.css";
import { bundledModel as model } from "@/lib/bundled-model";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${model.app.name} | ${model.app.descriptor}`,
    template: `%s | ${model.app.name}`,
  },
  description: model.app.description,
};

export default function RootLayout({ children }: { children: ReactNode; params: Promise<Record<string, string>> }) {
  return (
    <html lang={model.app.locale.split("-")[0]}>
      <body>{children}</body>
    </html>
  );
}
