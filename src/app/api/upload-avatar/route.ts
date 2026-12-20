import { NextRequest, NextResponse } from "next/server";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { randomUUID } from "crypto";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { ok: false, error: "فرمت درخواست آپلود نامعتبر است" },
        { status: 400 },
      );
    }
    const file = formData.get("avatar");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { ok: false, error: "فایلی ارسال نشده است" },
        { status: 400 },
      );
    }

    // Validate type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          error: `نوع فایل مجاز نیست. فرمت‌های مجاز: ${ALLOWED_TYPES.join(", ")}`,
        },
        { status: 400 },
      );
    }

    // Validate size
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { ok: false, error: "حجم فایل نباید بیشتر از ۵ مگابایت باشد" },
        { status: 400 },
      );
    }

    // Ensure directory exists
    const uploadDir = join(process.cwd(), "public", "uploads", "avatars");
    try {
      mkdirSync(uploadDir, { recursive: true });
    } catch {
      // Directory already exists
    }

    // Generate unique filename
    const ext = EXTENSIONS[file.type];
    const filename = `${randomUUID()}.${ext}`;
    const filepath = join(uploadDir, filename);

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    writeFileSync(filepath, buffer);

    // Return public URL
    const url = `/uploads/avatars/${filename}`;

    return NextResponse.json({
      ok: true,
      url,
      filename,
      size: file.size,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { ok: false, error: "خطا در آپلود فایل" },
      { status: 500 },
    );
  }
}
