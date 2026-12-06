import type { Metadata } from "next";
import "../site.css";
import "../site-additions.css";
import SiteChrome from "@/components/site/SiteChrome";
import ImageProtection from "@/components/site/ImageProtection";

export const metadata: Metadata = {
  title: "Umang 2026–27 — Inter-College Sports Fest, GEC Bhojpur",
  description:
    "Umang 2026–27, the Patna Division inter-college sports and cultural fest hosted by GEC Bhojpur on 14, 15 and 16 December. Online registration for students of all six participating colleges.",
};

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ImageProtection />
      <SiteChrome>{children}</SiteChrome>
    </>
  );
}
