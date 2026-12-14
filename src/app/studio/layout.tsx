import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Production Studio",
  robots: { index: false, follow: false },
};

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
