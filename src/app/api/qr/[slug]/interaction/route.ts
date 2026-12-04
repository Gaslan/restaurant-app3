import type { NextRequest } from "next/server";
import { handlePublicQrTrackPost } from "../_lib/handle-qr-track";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  return handlePublicQrTrackPost(request, context);
}
