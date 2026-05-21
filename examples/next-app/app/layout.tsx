import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SitePruneTrackerProvider } from "./site-prune/tracker-provider";

export const metadata: Metadata = {
  title: "SitePrune Next.js Example",
  description: "Content pruning analytics example"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f7f7f5", color: "#181818" }}>
        <SitePruneTrackerProvider>{children}</SitePruneTrackerProvider>
      </body>
    </html>
  );
}
