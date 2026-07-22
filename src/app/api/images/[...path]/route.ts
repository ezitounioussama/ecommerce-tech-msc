import { getImage } from "@/lib/rustfs/s3-server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const key = path.join("/");
  const result = await getImage(key);

  if (!result) {
    return new Response(null, { status: 404 });
  }

  // Copy into a fresh Uint8Array so we serve exactly the image bytes — not the
  // Buffer's larger pooled ArrayBuffer.
  return new Response(new Uint8Array(result.data), {
    headers: {
      "Content-Type": result.contentType,
      "Content-Length": String(result.data.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
