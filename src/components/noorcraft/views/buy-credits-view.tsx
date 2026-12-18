"use client";

// ============================================================
// خرید امتیاز — محاسبه‌گر هوشمند + درگاه سپ بانک سامان + تاریخچه
// ============================================================

import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useNoorStore } from "@/store/noor-store";
import {
  CREDIT_VALUE_TOMAN,
  creditsPriceToman,
  creditsDiscountPercent,
  MAX_BUY_CREDITS,
} from "@/lib/payment/credit-plans";

const PREFILL_KEY = "monafaseh_buy_credits";

interface Txn {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: number;
}

const typeLabels: Record<string, { label: string; badgeClass: string; textClass: string }> = {
  purchase: {
    label: "خرید",
    badgeClass: "bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary border-turquoise-glow/30",
    textClass: "text-light-primary dark:text-dark-primary",
  },
  spend: {
    label: "مصرف",
    badgeClass: "bg-light-error-container/60 text-light-error border-light-error/20",
    textClass: "text-light-error dark:text-dark-error",
  },
  refund: {
    label: "بازگشت",
    badgeClass: "bg-light-surface-container text-light-on-surface border-light-outline-variant/30",
    textClass: "text-light-on-surface dark:text-dark-on-surface",
  },
  bonus: {
    label: "هدیه",
    badgeClass: "bg-light-secondary-container/40 text-accent border-accent/30",
    textClass: "text-accent",
  },
};

export function BuyCreditsView() {
  const user = useNoorStore((s) => s.user);
  const setView = useNoorStore((s) => s.setView);
  const updateUser = useNoorStore((s) => s.updateUser);
  const { toast } = useToast();

  const [balance, setBalance] = useState<number>(user?.creditBalance ?? 0);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [buying, setBuying] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(1);

  useEffect(() => {
    try {
      const pref = parseInt(sessionStorage.getItem(PREFILL_KEY) ?? "", 10);
      if (Number.isFinite(pref) && pref >= 1 && pref <= MAX_BUY_CREDITS) {
        setAmount(pref);
        sessionStorage.removeItem(PREFILL_KEY);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetch("/api/credits/balance", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setBalance(d.balance);
      })
      .catch(() => {});
    fetch("/api/credits/transactions", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setTxns(d.transactions ?? []);
      })
      .catch(() => {});
  }, []);

  async function buyCredits() {
    const credits = Math.floor(Number(amount));
    if (!Number.isFinite(credits) || credits < 1 || credits > MAX_BUY_CREDITS) {
      toast({
        title: "تعداد نامعتبر است",
        description: `بین ۱ تا ${MAX_BUY_CREDITS} امتیاز انتخاب کنید.`,
        variant: "destructive",
      });
      return;
    }
    setBuying("custom");
    try {
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credits }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error);

      if (typeof d.token === "string" && d.token) {
        // درگاه سپ بانک سامان — ارسال فرم POST با فیلد Token به OnlinePG
        const form = document.createElement("form");
        form.method = "POST";
        form.action = "https://sep.shaparak.ir/OnlinePG/OnlinePG";
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = "Token";
        input.value = d.token;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
      } else {
        throw new Error("پاسخ درگاه پرداخت نامعتبر است");
      }
    } catch (e: unknown) {
      toast({
        title: "خطا در ایجاد تراکنش",
        description: e instanceof Error ? e.message : "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setBuying(null);
    }
  }

  useEffect(() => {
    const onFocus = () => {
      fetch("/api/credits/balance", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) {
            setBalance(d.balance);
            updateUser({ creditBalance: d.balance });
          }
        })
        .catch(() => {});
      fetch("/api/credits/transactions", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setTxns(d.transactions ?? []);
        })
        .catch(() => {});
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const credits = Math.max(1, Math.min(MAX_BUY_CREDITS, Math.floor(Number(amount) || 1)));
  const price = creditsPriceToman(credits);
  const discount = creditsDiscountPercent(credits);
  const base = credits * CREDIT_VALUE_TOMAN;

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 pb-8" dir="rtl">
      {/* Header & Wallet Balance */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView("dashboard")}
            className="w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/40 flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-turquoise-soft transition-colors"
            aria-label="بازگشت به داشبورد"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
              کیف پول و خرید امتیاز
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              هر امتیاز {CREDIT_VALUE_TOMAN.toLocaleString("fa-IR")} تومان — پرداخت امن از درگاه سپ بانک سامان
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-light-primary to-emerald-800 text-white px-5 py-3 flex items-center gap-3 shadow-md">
          <span className="material-symbols-outlined text-[24px] text-light-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
            account_balance_wallet
          </span>
          <div>
            <div className="text-[10px] text-turquoise-soft">موجودی فعلی شما</div>
            <div className="font-headline text-xl font-bold tabular-nums">
              {balance.toLocaleString("fa-IR")} امتیاز
            </div>
          </div>
        </div>
      </div>

      {/* Main Credit Calculator Card */}
      <div className="rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-6 flex flex-col gap-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              چند امتیاز نیاز دارید؟
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              هر قاری قیمت جلسه خصوصی خودش را تعیین می‌کند؛ به تعداد مورد نیاز امتیاز تهیه کنید.
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-light-secondary-container/30 text-accent flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">stars</span>
          </span>
        </div>

        {/* Quick Amount Chips + Custom Numeric Input */}
        <div className="flex flex-wrap items-center gap-2.5">
          {[1, 2, 3, 5, 10].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setAmount(n)}
              className={`px-4 py-2 rounded-full text-sm font-bold transition-all tabular-nums ${
                amount === n
                  ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-sm"
                  : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/30 text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
              }`}
            >
              {n.toLocaleString("fa-IR")} امتیاز
            </button>
          ))}

          <div className="flex items-center gap-2 mr-auto">
            <label htmlFor="custom-credit-input" className="text-xs text-light-on-surface-variant">
              تعداد دلخواه:
            </label>
            <input
              id="custom-credit-input"
              type="number"
              min={1}
              max={MAX_BUY_CREDITS}
              value={amount}
              onChange={(e) => {
                const v = parseInt(e.target.value) || 1;
                setAmount(Math.max(1, Math.min(MAX_BUY_CREDITS, v)));
              }}
              className="w-24 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/40 px-3 py-2 text-center text-sm font-bold tabular-nums focus:outline-hidden focus:border-light-primary"
              aria-label="تعداد امتیاز"
            />
          </div>
        </div>

        {/* Live Price Preview */}
        <div className="rounded-2xl bg-turquoise-mist/70 dark:bg-emerald-950/35 border border-turquoise-glow/25 p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              <span>{credits.toLocaleString("fa-IR")} امتیاز</span>
              {discount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold">
                  {discount.toLocaleString("fa-IR")}٪ تخفیف ویژه
                </span>
              )}
            </div>
            <div className="font-headline text-2xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
              {price.toLocaleString("fa-IR")}{" "}
              <span className="text-xs font-body font-bold">تومان</span>
            </div>
          </div>
          {discount > 0 && (
            <div className="text-left text-xs text-light-on-surface-variant line-through tabular-nums">
              {base.toLocaleString("fa-IR")} تومان
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={buyCredits}
          disabled={buying !== null}
          className="w-full py-3.5 px-6 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold text-sm hover:bg-light-primary-container transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[20px]">
            {buying ? "progress_activity" : "shopping_cart_checkout"}
          </span>
          <span>{buying ? "در حال اتصال به درگاه سپ..." : "پرداخت امن از درگاه سپ بانک سامان"}</span>
        </button>
      </div>

      {/* Donation Card */}
      <div className="rounded-2xl bg-gradient-to-l from-turquoise-soft/60 to-light-surface-container-lowest/90 dark:from-emerald-950/40 dark:to-dark-surface-container/90 border border-turquoise-glow/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-light-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">volunteer_activism</span>
          </div>
          <div>
            <h3 className="font-title text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              دوستدار رشد منافسه هستید؟
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              با هر مبلغ دلخواه از توسعه و نگهداری این محفل قرآنی حمایت کنید.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setView("donate")}
          className="px-5 py-2.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs sm:text-sm font-bold hover:brightness-105 transition-all"
        >
          حمایت مالی
        </button>
      </div>

      {/* Transactions History */}
      <div className="flex flex-col gap-3">
        <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">receipt_long</span>
          تاریخچه تراکنش‌ها
        </h2>

        {txns.length === 0 ? (
          <div className="rounded-3xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-8 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[32px] text-light-on-surface-variant/40">
              receipt
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              هنوز تراکنشی ثبت نشده است
            </span>
          </div>
        ) : (
          <div className="rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 divide-y divide-light-outline-variant/20 overflow-hidden shadow-xs">
            {txns.map((t) => {
              const meta = typeLabels[t.type] ?? {
                label: t.type,
                badgeClass: "bg-light-surface-container text-light-on-surface",
                textClass: "text-light-on-surface",
              };
              return (
                <div key={t.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                        {t.description}
                      </span>
                    </div>
                    <span className="text-[11px] text-light-on-surface-variant" dir="ltr">
                      {new Date(t.createdAt).toLocaleString("fa-IR")}
                    </span>
                  </div>
                  <div className="text-left shrink-0">
                    <div className={`font-headline text-lg font-bold tabular-nums ${meta.textClass}`} dir="ltr">
                      {t.type === "spend" ? "-" : "+"}
                      {t.amount.toLocaleString("fa-IR")}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant tabular-nums">
                      موجودی: {t.balanceAfter.toLocaleString("fa-IR")}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
