import { NextResponse, type NextRequest } from "next/server";
import { qrPrintOptionsSchema } from "@/application/validators/qr-print.schema";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import {
  DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/core/errors/domain-errors";
import { getServerSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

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

  const parsedOptions = qrPrintOptionsSchema.safeParse(body);
  if (!parsedOptions.success) {
    return NextResponse.json(
      {
        error: "Baskı ayarları doğrulanamadı.",
        fieldErrors: parsedOptions.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const { pdfBytes, filename } =
      await container.qrPrintService.generateRestaurantQrPdf(
        parsedRestaurantId.data,
        session.user.id,
        parsedOptions.data,
      );

    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "-");

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Cache-Control": "no-store",
      },
    });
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
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: 400 },
      );
    }
    if (error instanceof DomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("[qr/pdf] PDF üretilirken beklenmeyen hata:", error);
    return NextResponse.json(
      { error: "PDF oluşturulurken beklenmeyen bir hata oluştu." },
      { status: 500 },
    );
  }
}
