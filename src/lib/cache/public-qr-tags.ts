export function getPublicQrCacheTag(slug: string): string {
  return `qr-menu:${slug.trim().toLowerCase()}`;
}
