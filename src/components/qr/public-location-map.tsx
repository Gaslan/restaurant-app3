"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicLocationMapProps } from "./public-location-map-inner";

export type { PublicLocationMapProps } from "./public-location-map-inner";

const DynamicPublicLocationMap = dynamic<PublicLocationMapProps>(
  () =>
    import("./public-location-map-inner").then(
      (mod) => mod.PublicLocationMapInner,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-52 w-full rounded-xl sm:h-60" />,
  },
);

export function PublicLocationMap(props: PublicLocationMapProps) {
  return <DynamicPublicLocationMap {...props} />;
}
