"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { LocationMapPickerProps } from "./location-map-picker-inner";

export type {
  LocationCoordinates,
  LocationMapPickerProps,
} from "./location-map-picker-inner";

function LocationMapPickerSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Skeleton className="h-7 w-44 rounded-lg" />
        <Skeleton className="h-4 w-40 rounded" />
      </div>
      <Skeleton className="h-[340px] w-full rounded-xl sm:h-[380px]" />
    </div>
  );
}

const DynamicLocationMapPicker = dynamic<LocationMapPickerProps>(
  () =>
    import("./location-map-picker-inner").then(
      (mod) => mod.LocationMapPickerInner,
    ),
  {
    ssr: false,
    loading: () => <LocationMapPickerSkeleton />,
  },
);

export function LocationMapPicker(props: LocationMapPickerProps) {
  return <DynamicLocationMapPicker {...props} />;
}
