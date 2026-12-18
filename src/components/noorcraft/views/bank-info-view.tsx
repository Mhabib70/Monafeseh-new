"use client";

// ============================================================
// اطلاعات بانکی + درآمد + درخواست تسویه (برای قاریان تأییدشده)
// ============================================================

import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useNoorStore } from "@/store/noor-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  MIN_SETTLEMENT_AMOUNT,
  CREDIT_VALUE_TOMAN,
  PLATFORM_FEE_PERCENT,
} from "@/lib/payment/credit-plans";

interface BankInfo {
  iban: string;
  cardNumber: string;
  accountNumber: string;
  accountHolder: string;
  bankName: string;
  isOfferingPrivateSessions: boolean;
  privateSessionPrice: number;
}

interface Stats {
  totalEarning: number;
  withdrawn: number;
  available: number;
  isVerified: boolean;
}

interface Settlement {
  id: string;
  amount: number;
  status: string;
  bankName: string;
  createdAt: number;
}

const statusLabels: Record<string, { label: string; badgeClass: string }> = {
  pending: {
    label: "در انتظار بررسی",
    badgeClass: "bg-light-secondary-container/40 text-accent border-accent/30",
  },
  approved: {
    label: "تأییدشده",
    badgeClass: "bg-turquoise-soft text-light-primary border-turquoise-glow/30",
  },
  paid: {
    label: "پرداخت‌شده",
    badgeClass: "bg-light-primary text-light-on-primary border-light-primary",
  },
  rejected: {
    label: "ردشده",
    badgeClass: "bg-light-error-container/60 text-light-error border-light-error/30",
  },
};

export function BankInfoView() {
  const setView = useNoorStore((s) => s.setView);
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [bank, setBank] = useState<BankInfo>({
    iban: "",
    cardNumber: "",
    accountNumber: "",
    accountHolder: "",
    bankName: "",
    isOfferingPrivateSessions: false,
    privateSessionPrice: 1,
  });
  const [stats, setStats] = useState<Stats | null>(null);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [settleAmount, setSettleAmount] = useState<string>("");
  const [savingPrice, setSavingPrice] = useState(false);
  const [priceCap, setPriceCap] = useState(5);
  const [rankLabel, setRankLabel] = useState("قاری تأییدشده");

  useEffect(() => {
    load();
  }, []);

  function load() {
    fetch("/api/bank-info", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setBank(d.bankInfo);
          setStats(d.stats);
        }
        fetch("/api/masters/price", { cache: "no-store" })
          .then((r) => r.json())
          .then((p) => {
            if (p.ok) {
              setPriceCap(p.cap ?? 5);
              setRankLabel(p.rankLabel ?? "قاری تأییدشده");
            }
          })
          .catch(() => {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    fetch("/api/settlement/request", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setSettlements(d.settlements ?? []);
      })
      .catch(() => {});
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/bank-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bank),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error);
      toast({ title: "اطلاعات بانکی ذخیره شد ✅" });
      load();
    } catch (e: unknown) {
      toast({
        title: "خطا در ذخیره",
        description: e instanceof Error ? e.message : "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  async function requestSettlement() {
    const amount = parseInt(settleAmount.replace(/[^\d]/g, ""), 10);
    if (!amount) {
      toast({ title: "مبلغ را وارد کنید", variant: "destructive" });
      return;
    }
    setRequesting(true);
    try {
      const res = await fetch("/api/settlement/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error);
      toast({
        title: "درخواست تسویه ثبت شد ✅",
        description: "پس از تأیید ادمین، مبلغ به حساب شما واریز می‌شود.",
      });
      setSettleAmount("");
      load();
    } catch (e: unknown) {
      toast({
        title: "درخواست ناموفق",
        description: e instanceof Error ? e.message : "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setRequesting(false);
    }
  }

  async function savePrice() {
    const price = Math.floor(Number(bank.privateSessionPrice));
    if (!Number.isFinite(price) || price < 1 || price > priceCap) {
      toast({
        title: "قیمت نامعتبر است",
        description: `سقف رنک شما (${rankLabel}): حداکثر ${priceCap.toLocaleString("fa-IR")} امتیاز برای هر جلسه.`,
        variant: "destructive",
      });
      return;
    }
    setSavingPrice(true);
    try {
      const res = await fetch("/api/masters/price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error);
      toast({
        title: "قیمت جلسه ثبت شد ✅",
        description: `هر جلسه خصوصی شما از این لحظه ${price.toLocaleString("fa-IR")} امتیاز است.`,
      });
    } catch (e: unknown) {
      toast({
        title: "خطا در ثبت قیمت",
        description: e instanceof Error ? e.message : "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setSavingPrice(false);
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <span className="material-symbols-outlined text-[32px] animate-spin text-light-primary dark:text-dark-primary">
          progress_activity
        </span>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 pb-8" dir="rtl">
      {/* Header */}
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
            درآمد و اطلاعات بانکی
          </h1>
          <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            مدیریت حساب بانکی، تعرفه جلسات خصوصی و درخواست تسویه
          </p>
        </div>
      </div>

      {/* Revenue Stats Bento Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 p-5 flex items-center gap-3.5 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">trending_up</span>
            </div>
            <div>
              <div className="text-[11px] text-light-on-surface-variant">کل درآمد</div>
              <div className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {stats.totalEarning.toLocaleString("fa-IR")} تومان
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 p-5 flex items-center gap-3.5 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-light-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </div>
            <div>
              <div className="text-[11px] text-light-on-surface-variant">تسویه‌شده</div>
              <div className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {stats.withdrawn.toLocaleString("fa-IR")} تومان
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-light-secondary-container/25 to-light-surface-container-lowest/95 dark:from-amber-950/35 dark:to-dark-surface-container/95 border border-accent/40 p-5 flex items-center gap-3.5 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
            </div>
            <div>
              <div className="text-[11px] text-light-on-surface-variant">قابل تسویه</div>
              <div className="font-headline text-xl font-bold text-accent tabular-nums">
                {stats.available.toLocaleString("fa-IR")} تومان
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bank Form Card */}
      <div className="rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-6 flex flex-col gap-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary">
            account_balance
          </span>
          <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
            اطلاعات بانکی واریز
          </h2>
        </div>

        <div className="grid gap-4">
          <div>
            <Label htmlFor="b-iban" className="text-xs font-bold">شماره شبا (IR + ۲۴ رقم) *</Label>
            <Input
              id="b-iban"
              value={bank.iban}
              onChange={(e) => setBank((b) => ({ ...b, iban: e.target.value.toUpperCase() }))}
              placeholder="IR.........................."
              className="mt-1.5 text-left rounded-xl"
              dir="ltr"
              maxLength={26}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="b-card" className="text-xs font-bold">شماره کارت (۱۶ رقم) *</Label>
              <Input
                id="b-card"
                value={bank.cardNumber}
                onChange={(e) => setBank((b) => ({ ...b, cardNumber: e.target.value.replace(/\D/g, "") }))}
                placeholder="................"
                className="mt-1.5 text-left rounded-xl"
                dir="ltr"
                maxLength={16}
              />
            </div>
            <div>
              <Label htmlFor="b-acc" className="text-xs font-bold">شماره حساب (اختیاری)</Label>
              <Input
                id="b-acc"
                value={bank.accountNumber}
                onChange={(e) => setBank((b) => ({ ...b, accountNumber: e.target.value }))}
                className="mt-1.5 text-left rounded-xl"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="b-holder" className="text-xs font-bold">نام صاحب حساب *</Label>
              <Input
                id="b-holder"
                value={bank.accountHolder}
                onChange={(e) => setBank((b) => ({ ...b, accountHolder: e.target.value }))}
                className="mt-1.5 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="b-bank" className="text-xs font-bold">نام بانک *</Label>
              <Input
                id="b-bank"
                value={bank.bankName}
                onChange={(e) => setBank((b) => ({ ...b, bankName: e.target.value }))}
                placeholder="سامان، ملت، ملی..."
                className="mt-1.5 rounded-xl"
              />
            </div>
          </div>

          {/* Toggle Private Sessions */}
          <div className="flex items-center justify-between rounded-2xl bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/70 border border-light-outline-variant/25 p-4">
            <div>
              <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                پذیرش جلسه خصوصی
              </div>
              <div className="text-xs text-light-on-surface-variant mt-0.5">
                {stats?.isVerified
                  ? "شما در فهرست استادان آنلاین نمایش داده می‌شوید"
                  : "فقط قاریان تأییدشده (تیک آبی) می‌توانند این گزینه را فعال کنند"}
              </div>
            </div>
            <Switch
              checked={bank.isOfferingPrivateSessions}
              disabled={!stats?.isVerified}
              onCheckedChange={(v) => setBank((b) => ({ ...b, isOfferingPrivateSessions: v }))}
            />
          </div>

          {/* Private Session Pricing for Verified Reciters */}
          {stats?.isVerified && (
            <div className="rounded-2xl bg-turquoise-mist/60 dark:bg-emerald-950/30 border border-turquoise-glow/25 p-4 flex flex-col gap-3">
              <div>
                <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  تعرفه هر جلسه خصوصی (امتیاز)
                </div>
                <div className="text-xs text-light-on-surface-variant mt-0.5">
                  هر امتیاز {CREDIT_VALUE_TOMAN.toLocaleString("fa-IR")} تومان ارزش دارد و سهم شما{" "}
                  {PLATFORM_FEE_PERCENT === 15 ? "۸۵٪" : `${100 - PLATFORM_FEE_PERCENT}٪`} است.
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Input
                  type="number"
                  min={1}
                  max={priceCap}
                  value={bank.privateSessionPrice}
                  onChange={(e) =>
                    setBank((b) => ({
                      ...b,
                      privateSessionPrice: parseInt(e.target.value) || 1,
                    }))
                  }
                  className="max-w-32 rounded-xl text-center font-bold"
                />
                <button
                  type="button"
                  onClick={savePrice}
                  disabled={savingPrice}
                  className="px-5 py-2.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs font-bold hover:brightness-105 transition-all disabled:opacity-50"
                >
                  {savingPrice ? "در حال ثبت..." : "ثبت تعرفه"}
                </button>
              </div>

              {(() => {
                const p = Math.floor(Number(bank.privateSessionPrice));
                const valid = Number.isFinite(p) && p >= 1 && p <= 50;
                const credits = valid ? p : 1;
                const gross = credits * CREDIT_VALUE_TOMAN;
                const net = gross - Math.round((gross * PLATFORM_FEE_PERCENT) / 100);
                return (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs leading-6 ${
                      valid
                        ? "bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80"
                        : "bg-light-error-container/50 text-light-error"
                    }`}
                  >
                    {valid ? (
                      <>
                        شاگرد برای هر جلسه{" "}
                        <span className="font-bold">{gross.toLocaleString("fa-IR")} تومان</span>{" "}
                        می‌پردازد ({credits.toLocaleString("fa-IR")} امتیاز ×{" "}
                        {CREDIT_VALUE_TOMAN.toLocaleString("fa-IR")} تومان)
                        <br />
                        سهم خالص شما پس از کسر کارمزد:{" "}
                        <span className="font-bold text-light-primary dark:text-dark-primary">
                          {net.toLocaleString("fa-IR")} تومان
                        </span>
                      </>
                    ) : (
                      <span className="font-bold">عدد بین ۱ تا ۵۰ وارد کنید</span>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="w-full py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold text-sm hover:bg-light-primary-container transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">
              {saving ? "progress_activity" : "save"}
            </span>
            <span>{saving ? "در حال ذخیره..." : "ذخیره اطلاعات بانکی"}</span>
          </button>
        </div>
      </div>

      {/* Settlement Request Card */}
      <div className="rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-6 flex flex-col gap-4 shadow-sm">
        <div>
          <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
            درخواست تسویه حساب
          </h2>
          <p className="text-xs text-light-on-surface-variant mt-1">
            حداقل مبلغ تسویه {MIN_SETTLEMENT_AMOUNT.toLocaleString("fa-IR")} تومان است. کارمزد پلتفرم ۱۵٪ و
            سهم شما از هر جلسه ۸۵٪ است.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Input
            value={settleAmount}
            onChange={(e) => setSettleAmount(e.target.value)}
            placeholder={`مبلغ (تومان) — حداقل ${MIN_SETTLEMENT_AMOUNT.toLocaleString("fa-IR")}`}
            className="flex-1 min-w-[200px] text-left rounded-xl"
            dir="ltr"
            inputMode="numeric"
          />
          <button
            type="button"
            onClick={requestSettlement}
            disabled={requesting}
            className="px-6 py-2.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs sm:text-sm font-bold hover:brightness-105 transition-all flex items-center gap-2 shrink-0 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">payments</span>
            <span>{requesting ? "در حال ثبت..." : "ثبت درخواست تسویه"}</span>
          </button>
        </div>
      </div>

      {/* Settlements History */}
      {settlements.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
              receipt_long
            </span>
            تاریخچه تسویه‌ها
          </h2>
          <div className="rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 divide-y divide-light-outline-variant/20 overflow-hidden shadow-xs">
            {settlements.map((s) => {
              const meta = statusLabels[s.status] ?? {
                label: s.status,
                badgeClass: "bg-light-surface-container text-light-on-surface",
              };
              return (
                <div key={s.id} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <div className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {s.amount.toLocaleString("fa-IR")} تومان
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant" dir="ltr">
                      {new Date(s.createdAt).toLocaleString("fa-IR")} — {s.bankName}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full border text-xs font-bold ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
