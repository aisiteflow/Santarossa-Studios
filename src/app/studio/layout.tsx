import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Studio Staff Portal",
  robots: { index: false, follow: false },
};

export default function StudioAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
