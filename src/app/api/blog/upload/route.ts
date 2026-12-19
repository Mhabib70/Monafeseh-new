import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { getCurrentUser } from "@/lib/get-current-user";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "دسترسی غیرمجاز" },
        { status: 403 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "تصویری ارسال نشده است" },
        { status: 400 },
      );
    }

    const extension = ALLOWED_TYPES[file.type];
    if (!extension) {
      return NextResponse.json(
        { ok: false, error: "فرمت تصویر مجاز نیست" },
        { status: 400 },
      );
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { ok: false, error: "حجم تصویر نباید بیشتر از ۵ مگابایت باشد" },
        { status: 400 },
      );
    }

    const directory = path.join(process.cwd(), "public", "uploads", "blog");
    await mkdir(directory, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(
      path.join(directory, filename),
      Buffer.from(await file.arrayBuffer()),
    );

    return NextResponse.json({
      ok: true,
      url: `/api/files/uploads/blog/${filename}`,
    });
  } catch (error) {
    console.error("Blog image upload error:", error);
    return NextResponse.json(
      { ok: false, error: "خطا در آپلود تصویر" },
      { status: 500 },
    );
  }
}
