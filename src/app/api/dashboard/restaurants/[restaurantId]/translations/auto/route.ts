import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import { autoTranslateSchema } from "@/application/validators/translation.schema";
import {
  DomainError,
  ForbiddenError,
  NotFoundError,
  QuotaExceededError,
  UnauthorizedError,
  ValidationError,
} from "@/core/errors/domain-errors";
import { getServerSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";

export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ restaurantId: string }> },
): Promise<NextResponse> {
  const [{ restaurantId }, session] = await Promise.all([
    context.params,
    getServerSession(),
  ]);

  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için oturum açmanız gerekiyor." },
      { status: 401 },
    );
  }

  const parsedRestaurantId = entityIdSchema.safeParse(restaurantId);
  if (!parsedRestaurantId.success) {
    return NextResponse.json(
      { error: "Geçersiz restoran kimliği." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Geçersiz istek gövdesi." },
      { status: 400 },
    );
  }

  const parsedBody = autoTranslateSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Lütfen çeviri parametrelerini kontrol edin." },
      { status: 400 },
    );
  }

  try {
    const result = await container.translationService.autoTranslateRestaurant(
      parsedRestaurantId.data,
      session.user.id,
      parsedBody.data.targetLocale,
      parsedBody.data.mode,
    );

    if (!result.skippedAll) {
      revalidatePath(
        `/dashboard/${parsedRestaurantId.data}/translations`,
      );
      revalidatePath(`/qr/${result.restaurantSlug}`, "layout");
      revalidateTag(getPublicQrCacheTag(result.restaurantSlug), { expire: 0 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof QuotaExceededError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof DomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("[translations/auto] Beklenmeyen hata:", error);
    return NextResponse.json(
      { error: "AI menü çevirisi sırasında beklenmeyen bir hata oluştu." },
      { status: 500 },
    );
  }
}
