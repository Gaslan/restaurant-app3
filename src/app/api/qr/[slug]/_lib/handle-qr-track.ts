import { NextResponse, type NextRequest } from "next/server";
import { trackQrEventsBatchSchema } from "@/application/validators/analytics.schema";
import { container } from "@/infrastructure/container";

const MAX_BODY_BYTES = 8192;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const RATE_LIMIT_MAX_ENTRIES = 5000;

const BOT_USER_AGENT_REGEX =
  /(googlebot|bingbot|bingpreview|slurp|duckduckbot|baiduspider|yandexbot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|applebot|lighthouse|pagespeed|pingdom|uptimerobot|curl\/|wget\/|python-requests|go-http-client|^whatsapp\/)/i;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();

function noContentResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function getClientKey(request: NextRequest, slug: string): string {
  const forwardedFor = request.headers.get("x-forwarded-for") ?? "";
  const firstIp = forwardedFor.split(",")[0]?.trim() || "unknown";
  return `${firstIp}:${slug.trim().toLowerCase()}`;
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const existing = rateLimitStore.get(key);

  if (!existing || existing.resetAt <= now) {
    if (rateLimitStore.size >= RATE_LIMIT_MAX_ENTRIES) {
      for (const [entryKey, bucket] of rateLimitStore.entries()) {
        if (bucket.resetAt <= now) {
          rateLimitStore.delete(entryKey);
        }
        if (rateLimitStore.size < RATE_LIMIT_MAX_ENTRIES) {
          break;
        }
      }
      if (rateLimitStore.size >= RATE_LIMIT_MAX_ENTRIES) {
        const oldestKey = rateLimitStore.keys().next().value;
        if (oldestKey !== undefined) {
          rateLimitStore.delete(oldestKey);
        }
      }
    }

    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  existing.count += 1;
  return existing.count > RATE_LIMIT_MAX_REQUESTS;
}

export async function handlePublicQrTrackPost(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await context.params;

  const userAgent = request.headers.get("user-agent") ?? "";
  if (BOT_USER_AGENT_REGEX.test(userAgent)) {
    return noContentResponse();
  }

  const clientKey = getClientKey(request, slug);
  if (isRateLimited(clientKey)) {
    return noContentResponse();
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return noContentResponse();
    }
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return noContentResponse();
  }

  if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
    return noContentResponse();
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return noContentResponse();
  }

  const validated = trackQrEventsBatchSchema.safeParse(parsedJson);
  if (!validated.success) {
    return noContentResponse();
  }

  try {
    await container.analyticsService.recordPublicBatchBySlug(
      slug,
      validated.data,
    );
  } catch (error) {
    console.error(
      "[qr/analytics] Batch işlenemedi:",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return noContentResponse();
}
