"use client";

import { createTracker } from "site-prune";
import { useEffect } from "react";

export function SitePruneTrackerProvider() {
  useEffect(() => {
    const tracker = createTracker({
      endpoint: "/api/site-prune"
    });

    return () => tracker.destroy();
  }, []);

  return null;
}
