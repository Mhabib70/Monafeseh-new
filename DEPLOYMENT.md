# استقرار منافسه همراه ودا

سرویس Docker منافسه از ریشهٔ مخزن و همراه سایر سرویس‌های ودا مدیریت می‌شود؛ Compose مستقل این پوشه حذف شده است.

## اجرای محلی

از ریشهٔ پروژه:

```bash
./debug.sh up-d
```

منافِسه روی `http://localhost:3423` در دسترس است. لاگ همهٔ سرویس‌ها با `./debug.sh logs` دیده می‌شود. پورت میزبان را می‌توان با `MONAFASEH_PORT` در `.env.local` تغییر داد.

## استقرار

مقادیر `MONAFASEH_NEXTAUTH_URL` و `MONAFASEH_SITE_URL` را در `.env.production` روی دامنهٔ نهایی تنظیم کنید. اگر برای منافسه secret جدا می‌خواهید، `MONAFASEH_NEXTAUTH_SECRET` را تنظیم کنید؛ در غیر این صورت از `JWT_SECRET` ودا استفاده می‌شود. سپس `./deploy.sh deploy` هر سه image برنامه را می‌سازد و در کنار ودا اجرا می‌کند.

پورت داخلی منافسه `3000` است و پورت میزبان به‌صورت پیش‌فرض `3423` است. در Compose استقرار، پورت فقط روی `127.0.0.1` منتشر می‌شود؛ reverse proxy دامنه باید به `127.0.0.1:3423` وصل شود.

## Verification production

ابتدا در environment هدف، بدون اتصال به دیتابیس یا درگاه، configuration را بررسی کن:

```bash
node scripts/check-production-config.cjs
```

این دستور فقط presence و فرمت متغیرها را چک می‌کند، مقدار secretها را چاپ نمی‌کند و هیچ write یا migration انجام نمی‌دهد. همه موارد باید `PASS` باشند.

قبل از اجرای production این موارد را کامل کن:

- [ ] از volume دیتابیس SQLite و پوشه uploads backup بگیر و روش restore را تست کن.
- [ ] schema و migrationهای Prisma را مرور کن؛ `--accept-data-loss` را بدون تأیید صریح اجرا نکن.
- [ ] seed اولیه و credentialهای پیش‌فرض را قبل از deploy بازبینی کن.
- [ ] نسخه را ابتدا روی loopback یا staging بالا بیاور و `/api/health` را بررسی کن.
- [ ] ثبت‌نام، ورود، خروج و دسترسی admin را تست کن.
- [ ] پرداخت را با terminal تست سامان انجام بده؛ callback نامعتبر نباید امتیاز بدهد.
- [ ] ورود ایتا را با initData امضاشده تست کن.
- [ ] WebRTC را با دو مرورگر و TURN واقعی تست کن.
- [ ] CSP و بارگذاری Jitsi/Eitaa را در مرورگر بررسی کن.
- [ ] فقط بعد از تأیید صریح، migration production را با backup و برنامه rollback اجرا کن.

## نگه‌داری داده

SQLite و فایل‌های آپلودی در volumeهای `monafaseh_monafaseh-db` و `monafaseh_monafaseh-uploads` ذخیره می‌شوند. `./debug.sh reset` آن‌ها را حذف نمی‌کند. حذف دستی volumeها دیتابیس و فایل‌های کاربران را از بین می‌برد؛ پیش از آن backup بگیرید.
