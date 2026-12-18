import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import sharp from "sharp";
import { getCurrentUser } from "@/lib/get-current-user";

const MAX_SIZE = 5 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "ورود لازم است" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("avatar");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "فایلی ارسال نشده است" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_SIZE) {
      return NextResponse.json(
        { ok: false, error: "حجم فایل باید بین ۱ بایت تا ۵ مگابایت باشد" },
        { status: 400 },
      );
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { ok: false, error: "فرمت فایل باید JPEG، PNG یا WebP باشد" },
        { status: 400 },
      );
    }

    const input = Buffer.from(await file.arrayBuffer());
    let output: Buffer;
    try {
      output = await sharp(input, { limitInputPixels: MAX_PIXELS })
        .rotate()
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      return NextResponse.json(
        { ok: false, error: "محتوای فایل یک تصویر معتبر نیست" },
        { status: 400 },
      );
    }

    const uploadDir = join(process.cwd(), "public", "uploads", "avatars");
    await mkdir(uploadDir, { recursive: true });
    const filename = `${randomUUID()}.webp`;
    await writeFile(join(uploadDir, filename), output, { flag: "wx" });

    return NextResponse.json({
      ok: true,
      url: `/uploads/avatars/${filename}`,
      filename,
      size: output.length,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ ok: false, error: "خطا در آپلود فایل" }, { status: 500 });
  }
}
