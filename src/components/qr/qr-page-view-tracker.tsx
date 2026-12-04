"use client";

import { useEffect } from "react";
import {
  trackMenuView,
  trackWelcomeView,
} from "@/lib/analytics/qr-tracker-client";

type QrPageViewTrackerProps =
  | {
      slug: string;
      type: "welcome";
      menuId?: never;
    }
  | {
      slug: string;
      type: "menu";
      menuId: string;
    };

export function QrPageViewTracker({
  slug,
  type,
  menuId,
}: QrPageViewTrackerProps) {
  useEffect(() => {
    if (type === "welcome") {
      trackWelcomeView(slug);
    } else if (menuId) {
      trackMenuView(slug, menuId);
    }
  }, [slug, type, menuId]);

  return null;
}
