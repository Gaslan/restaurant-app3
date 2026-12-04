import { NextResponse, type NextRequest } from "next/server";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import {
  DomainError,
  ForbiddenError,
  NotFoundError,
  QuotaExceededError,
  UnauthorizedError,
  ValidationError,
} from "@/core/errors/domain-errors";
import {
  ALLOWED_MENU_SOURCE_MIME_TYPES,
  type AllowedMenuSourceMimeType,
  type MenuSourceFile,
} from "@/core/services/menu-extractor.service";
import { getServerSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

export const maxDuration = 60;

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_SET: ReadonlySet<string> = new Set(
  ALLOWED_MENU_SOURCE_MIME_TYPES,
);

function isAllowedMimeType(value: string): value is AllowedMenuSourceMimeType {
  return ALLOWED_MIME_SET.has(value);
}

function hasValidFileSignature(
  buffer: Buffer,
  mimeType: AllowedMenuSourceMimeType,
): boolean {
  switch (mimeType) {
    case "image/jpeg":
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    case "image/png":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/webp":
      return (
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
      );
    case "application/pdf":
      return buffer.length >= 5 && buffer.toString("ascii", 0, 5) === "%PDF-";
  }
}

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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Yüklenen form verisi okunamadı." },
      { status: 400 },
    );
  }

  const rawEntries = formData.getAll("files");
  const files = rawEntries.filter(
    (entry): entry is File => entry instanceof File,
  );

  if (files.length === 0 || files.length !== rawEntries.length) {
    return NextResponse.json(
      { error: "Lütfen en az 1 geçerli menü dosyası seçin." },
      { status: 400 },
    );
  }

  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: `En fazla ${MAX_FILES} adet dosya yükleyebilirsiniz.` },
      { status: 400 },
    );
  }

  const sourceFiles: MenuSourceFile[] = [];

  for (const file of files) {
    if (file.size === 0) {
      return NextResponse.json(
        { error: `"${file.name || "Dosya"}" boş olamaz.` },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `"${file.name || "Dosya"}" boyutu en fazla 5 MB olabilir.`,
        },
        { status: 400 },
      );
    }

    if (!isAllowedMimeType(file.type)) {
      return NextResponse.json(
        {
          error:
            "Yalnızca JPG, PNG, WebP görselleri veya PDF dosyaları kabul edilmektedir.",
        },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!hasValidFileSignature(buffer, file.type)) {
      return NextResponse.json(
        {
          error: `"${file.name || "Dosya"}" içeriği bildirilen dosya formatıyla eşleşmiyor.`,
        },
        { status: 400 },
      );
    }

    sourceFiles.push({
      buffer,
      mimeType: file.type,
      fileName: file.name || "menu-page",
    });
  }

  try {
    const result = await container.menuImportService.extractFromFiles(
      parsedRestaurantId.data,
      session.user.id,
      sourceFiles,
    );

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

    console.error("[menu-import/extract] Beklenmeyen hata:", error);
    return NextResponse.json(
      { error: "Menü analizi sırasında beklenmeyen bir hata oluştu." },
      { status: 500 },
    );
  }
}
