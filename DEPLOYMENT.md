# استقرار Docker

## پیش‌نیازها

فایل `.env.production` را بر اساس `.env.example` بسازید و مقادیر زیر را تنظیم کنید:

- `DATABASE_URL="file:/app/db/custom.db"`
- `NEXTAUTH_SECRET` تصادفی و طولانی
- `NEXTAUTH_URL` و `SITE_URL` با آدرس عمومی HTTPS سایت
- مقادیر `SAMAN_MERCHANT_ID` و `SAMAN_TERMINAL_ID` فقط در صورت فعال بودن پرداخت

هیچ رمز ادمین پیش‌فرضی در image ساخته نمی‌شود. برای محیط محلی می‌توانید با `ADMIN_PASSWORD` و اجرای `node scripts/seed-admin.mjs` ادمین بسازید.

## ساخت و اجرای محلی

```bash
docker build -t monafeseh-new .
docker build --target migrator -t monafeseh-new-migrator .
docker volume create monafeseh-db
docker volume create monafeseh-uploads

docker run --rm \
  --env-file .env.production \
  -v monafeseh-db:/app/db \
  monafeseh-new-migrator

docker run -d \
  --name monafeseh-new \
  --env-file .env.production \
  -p 127.0.0.1:3423:3000 \
  -v monafeseh-db:/app/db \
  -v monafeseh-uploads:/app/public/uploads \
  monafeseh-new
```

بررسی سلامت:

```bash
curl http://127.0.0.1:3423/api/health
```

لاگ‌ها:

```bash
docker logs -f monafeseh-new
```

## ملاحظات

- پورت میزبان فقط روی `127.0.0.1` منتشر می‌شود؛ reverse proxy باید به همین آدرس وصل شود.
- migration با `prisma db push` بدون `--accept-data-loss` اجرا می‌شود؛ تغییرات مخرب متوقف می‌شوند.
- SQLite و فایل‌های آپلودی در volumeهای پایدار نگه‌داری می‌شوند. پیش از حذف volumeها backup بگیرید.
