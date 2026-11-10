import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

// Bundled ID-card font, served to standalone print documents.
export async function GET() {
  const font = await readFile(
    path.join(process.cwd(), "assets/fonts/AlanSans-Regular.ttf"),
  );
  return new Response(font, {
    headers: {
      "Content-Type": "font/ttf",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
