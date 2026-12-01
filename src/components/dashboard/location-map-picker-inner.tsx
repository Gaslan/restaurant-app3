"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, Loader2, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/i18n/tr";

export interface LocationCoordinates {
  latitude: number | null;
  longitude: number | null;
}

export interface LocationMapPickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (coords: LocationCoordinates) => void;
  disabled?: boolean;
}

const DEFAULT_CENTER: [number, number] = [39.9334, 32.8597];
const DEFAULT_ZOOM = 6;
const SELECTED_ZOOM = 15;

function roundCoordinate(value: number): number {
  return Number(value.toFixed(6));
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: "restaurant-map-pin-icon",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:44px;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.28));">
      <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" fill="none">
        <path d="M18 2C9.163 2 2 9.163 2 18C2 29.4 16.05 40.76 16.648 41.238C17.438 41.87 18.562 41.87 19.352 41.238C19.95 40.76 34 29.4 34 18C34 9.163 26.837 2 18 2Z" fill="#18181b" stroke="#ffffff" stroke-width="2.5"/>
        <circle cx="18" cy="18" r="6" fill="#d97706" stroke="#ffffff" stroke-width="2"/>
      </svg>
    </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 42],
  });
}

export function LocationMapPickerInner({
  latitude,
  longitude,
  onChange,
  disabled = false,
}: LocationMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const disabledRef = useRef(disabled);
  const initialCoordsRef = useRef<LocationCoordinates>({ latitude, longitude });
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    disabledRef.current = disabled;
    const marker = markerRef.current;
    if (marker?.dragging) {
      if (disabled) {
        marker.dragging.disable();
      } else {
        marker.dragging.enable();
      }
    }
  }, [disabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initial = initialCoordsRef.current;
    const hasInitial =
      initial.latitude !== null && initial.longitude !== null;
    const center: [number, number] = hasInitial
      ? [initial.latitude as number, initial.longitude as number]
      : DEFAULT_CENTER;

    const map = L.map(container, {
      center,
      zoom: hasInitial ? SELECTED_ZOOM : DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = createPinIcon();

    function upsertMarker(lat: number, lng: number) {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        return;
      }

      const marker = L.marker([lat, lng], {
        icon: pinIcon,
        draggable: !disabledRef.current,
      }).addTo(map);

      marker.on("dragend", () => {
        if (disabledRef.current) return;
        const pos = marker.getLatLng();
        onChangeRef.current({
          latitude: roundCoordinate(pos.lat),
          longitude: roundCoordinate(pos.lng),
        });
      });

      markerRef.current = marker;
    }

    if (hasInitial) {
      upsertMarker(initial.latitude as number, initial.longitude as number);
    }

    map.on("click", (event: L.LeafletMouseEvent) => {
      if (disabledRef.current) return;
      const lat = roundCoordinate(event.latlng.lat);
      const lng = roundCoordinate(event.latlng.lng);
      upsertMarker(lat, lng);
      onChangeRef.current({ latitude: lat, longitude: lng });
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    const frameId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (latitude !== null && longitude !== null) {
      const nextLatLng: [number, number] = [latitude, longitude];
      if (markerRef.current) {
        const current = markerRef.current.getLatLng();
        if (
          Math.abs(current.lat - latitude) > 1e-6 ||
          Math.abs(current.lng - longitude) > 1e-6
        ) {
          markerRef.current.setLatLng(nextLatLng);
        }
      } else {
        const marker = L.marker(nextLatLng, {
          icon: createPinIcon(),
          draggable: !disabledRef.current,
        }).addTo(map);

        marker.on("dragend", () => {
          if (disabledRef.current) return;
          const pos = marker.getLatLng();
          onChangeRef.current({
            latitude: roundCoordinate(pos.lat),
            longitude: roundCoordinate(pos.lng),
          });
        });

        markerRef.current = marker;
      }
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [latitude, longitude]);

  function handleUseCurrentLocation() {
    if (disabled || isLocating) return;

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast.error("Tarayıcınız konum servisini desteklemiyor.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = roundCoordinate(position.coords.latitude);
        const lng = roundCoordinate(position.coords.longitude);
        onChange({ latitude: lat, longitude: lng });
        mapRef.current?.setView([lat, lng], 16, { animate: true });
        setIsLocating(false);
        toast.success("Mevcut konumunuz haritaya işaretlendi.");
      },
      (geoError) => {
        setIsLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          toast.error("Konum izni reddedildi. Lütfen haritadan manuel seçin.");
        } else {
          toast.error("Mevcut konum alınamadı. Lütfen haritadan seçin.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  }

  function handleClearLocation() {
    if (disabled) return;
    onChange({ latitude: null, longitude: null });
    mapRef.current?.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
  }

  const hasCoordinates = latitude !== null && longitude !== null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || isLocating}
            onClick={handleUseCurrentLocation}
          >
            {isLocating ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Crosshair className="size-3.5" />
            )}
            <span>
              {isLocating
                ? tr.settings.location.locating
                : tr.settings.location.useCurrentLocation}
            </span>
          </Button>

          {hasCoordinates ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={handleClearLocation}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
              <span>{tr.settings.location.clearLocation}</span>
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          {hasCoordinates ? (
            <span className="font-mono font-medium text-foreground tabular-nums">
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </span>
          ) : (
            <span>{tr.settings.location.locationEmpty}</span>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative isolate z-0 h-[340px] w-full overflow-hidden rounded-xl border bg-muted/30 sm:h-[380px]"
      />
    </div>
  );
}
