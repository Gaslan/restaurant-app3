"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { tr } from "@/lib/i18n/tr";

interface DashboardBreadcrumbProps {
  restaurantId: string;
  restaurantName: string;
}

interface BreadcrumbSegment {
  label: string;
  href?: string;
}

function resolveSegments(
  pathname: string,
  restaurantId: string,
  restaurantName: string,
): BreadcrumbSegment[] {
  const basePath = `/dashboard/${restaurantId}`;
  const relativePath = pathname.startsWith(basePath)
    ? pathname.slice(basePath.length)
    : "";
  const parts = relativePath.split("/").filter(Boolean);

  if (parts.length === 0) {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.overview },
    ];
  }

  if (parts[0] === "analytics") {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.analytics },
    ];
  }

  if (parts[0] === "menus") {
    if (parts[1] === "import") {
      return [
        { label: restaurantName, href: basePath },
        { label: tr.dashboard.menus, href: `${basePath}/menus` },
        { label: tr.menuImport.navButton },
      ];
    }

    if (parts.length >= 2) {
      return [
        { label: restaurantName, href: basePath },
        { label: tr.dashboard.menus, href: `${basePath}/menus` },
        { label: "Menü İçeriği" },
      ];
    }

    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.menus },
    ];
  }

  if (parts[0] === "settings") {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.restaurantInfo },
    ];
  }

  if (parts[0] === "pricing") {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.bulkPricingTitle },
    ];
  }

  if (parts[0] === "translations") {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.translations },
    ];
  }

  if (parts[0] === "qr") {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.qrCode },
    ];
  }

  if (parts[0] === "subscription") {
    return [
      { label: restaurantName, href: basePath },
      { label: tr.dashboard.subscription },
    ];
  }

  if (parts[0] === "restaurants" && parts[1] === "new") {
    return [
      { label: restaurantName, href: basePath },
      { label: "Yeni Restoran" },
    ];
  }

  return [
    { label: restaurantName, href: basePath },
    { label: tr.dashboard.title },
  ];
}

export function DashboardBreadcrumb({
  restaurantId,
  restaurantName,
}: DashboardBreadcrumbProps) {
  const pathname = usePathname();
  const segments = resolveSegments(pathname, restaurantId, restaurantName);
  const lastIndex = segments.length - 1;

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {segments.map((segment, index) => {
          const isLast = index === lastIndex;

          if (isLast) {
            return (
              <BreadcrumbItem key={`${segment.label}-${index}`} className="min-w-0">
                <BreadcrumbPage className="truncate font-medium">
                  {segment.label}
                </BreadcrumbPage>
              </BreadcrumbItem>
            );
          }

          return (
            <Fragment key={`${segment.label}-${index}`}>
              <BreadcrumbItem className="hidden md:inline-flex">
                {segment.href ? (
                  <BreadcrumbLink
                    render={
                      <Link
                        href={segment.href}
                        className="max-w-[180px] truncate"
                      />
                    }
                  >
                    {segment.label}
                  </BreadcrumbLink>
                ) : (
                  <span className="max-w-[180px] truncate">{segment.label}</span>
                )}
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
