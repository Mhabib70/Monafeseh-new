"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { AvatarUploader } from "../avatar-uploader";
import { useNoorStore, calculateProfileCompletion } from "@/store/noor-store";
import {
  IRAN_PROVINCES,
  QURAN_INTERESTS,
  RECITATION_SKILLS,
  RECITATION_TYPES,
  getReciters,
  GENDER_OPTIONS,
  EDUCATION_OPTIONS,
} from "@/lib/noorcraft/constants";
import type { NoorUser, RecitationType, ReciterNationality } from "@/lib/noorcraft/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { PLATFORM_RULES, PLEDGE_TEXT } from "@/lib/noorcraft/rules";
import { saveAuthToken } from "@/lib/client-token";

// Phone validation — Iranian format
const phoneRegex = /^09\d{9}$/;

const registerSchema = z.object({
  fullName: z
    .string()
    .min(3, "نام و نام خانوادگی حداقل ۳ نویسه باشد")
    .max(60, "نام بسیار طولانی است"),
  age: z
    .number()
    .int("سن باید عدد صحیح باشد")
    .min(8, "حداقل سن ۸ سال است")
    .max(99, "حداکثر سن ۹۹ سال است"),
  gender: z.string().optional(),
  province: z.string().min(1, "استان را انتخاب کنید"),
  city: z.string().min(1, "شهر را انتخاب کنید"),
  phone: z
    .string()
    .min(1, "شماره تماس الزامی است")
    .regex(phoneRegex, "شماره تماس معتبر نیست (مثال: 09123456789)"),
  email: z.string().email("ایمیل معتبر نیست"),
  password: z.string().optional().default(""),
  telegramId: z.string().optional(),
  education: z.string().optional(),
  bio: z.string().max(280, "معرفی بسیار طولانی است").optional(),
  referredBy: z.string().optional(),
  recitationType: z.string().min(1, "نوع تلاوت را انتخاب کنید"),
  reciterNationality: z.string().min(1, "ملیت قاری را انتخاب کنید"),
  favoriteReciter: z.string().min(1, "قاری مورد اقتدا را انتخاب کنید"),
  recitationSkills: z
    .array(z.string())
    .min(1, "حداقل یک مهارت تلاوت انتخاب کنید"),
  interests: z.array(z.string()).default([]),
});

type RegisterFormInput = z.input<typeof registerSchema>;
type RegisterForm = z.output<typeof registerSchema>;

const loginSchema = z.object({
  identifier: z.string().min(1, "ایمیل یا شماره موبایل را وارد کنید"),
  password: z.string().min(1, "رمز عبور را وارد کنید"),
});

type LoginForm = z.infer<typeof loginSchema>;

export function AuthView() {
  const user = useNoorStore((s) => s.user);
  const isEditMode = !!user;

  const [mode, setMode] = useState<"login" | "register">(
    isEditMode ? "register" : "login",
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.avatarUrl ?? null,
  );
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

  const signIn = useNoorStore((s) => s.signIn);
  const setView = useNoorStore((s) => s.setView);
  const eitaaAvailable = useNoorStore((s) => s.eitaaAvailable);
  const { toast } = useToast();

  const PENDING_EITAA_KEY = "monafaseh_eitaa_pending_init";

  async function handleEitaaLogin() {
    const initData = window.Eitaa?.WebApp?.initData;
    if (!initData) {
      toast({
        title: "ایتا در دسترس نیست",
        description: "برنامک باید از داخل پیام‌رسان ایتا باز شود.",
        variant: "destructive",
      });
      return;
    }
    try {
      const res = await fetch("/api/eitaa/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData }),
      });
      const d = await res.json();
      if (d.ok && d.linked && d.user) {
        saveAuthToken(d.token);
        signIn(d.user);
        toast({ title: "ورود موفق ✓", description: "با حساب ایتا وارد شدید." });
        setView("dashboard");
      } else if (d.ok && !d.linked) {
        try {
          sessionStorage.setItem(PENDING_EITAA_KEY, initData);
        } catch {}
        toast({
          title: "حساب ایتا شناسایی شد",
          description:
            "برای اتصال، یک‌بار با ایمیل و رمز عبور وارد شوید یا ثبت‌نام کنید — بعد از آن برای همیشه با یک ضربه وارد می‌شوید.",
        });
        setMode("login");
      } else {
        throw new Error(d.error);
      }
    } catch (err: unknown) {
      toast({
        title: "خطا در ورود با ایتا",
        description: err instanceof Error ? err.message : "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    }
  }

  async function linkPendingEitaa() {
    let initData: string | null = null;
    try {
      initData = sessionStorage.getItem(PENDING_EITAA_KEY);
    } catch {}
    if (!initData) return;
    try {
      const res = await fetch("/api/eitaa/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData }),
      });
      const d = await res.json();
      if (d.ok) {
        try {
          sessionStorage.removeItem(PENDING_EITAA_KEY);
        } catch {}
        toast({
          title: "حساب ایتا متصل شد ✅",
          description: "از این پس از داخل ایتا بدون رمز عبور وارد می‌شوید.",
        });
      }
    } catch {}
  }

  const registerForm = useForm<RegisterFormInput, any, RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    defaultValues: {
      fullName: user?.fullName ?? "",
      age: user?.age ?? (undefined as unknown as number),
      gender: user?.gender ?? "",
      province: user?.province ?? "",
      city: user?.city ?? "",
      phone: user?.phone ?? "",
      email: user?.email ?? "",
      password: "",
      telegramId: user?.telegramId ?? "",
      education: user?.education ?? "",
      bio: user?.bio ?? "",
      referredBy: user?.referredBy ?? "",
      recitationType: user?.recitationType ?? "",
      reciterNationality: user?.reciterNationality ?? "",
      favoriteReciter: user?.favoriteReciter ?? "",
      recitationSkills: user?.recitationSkills ?? [],
      interests: user?.interests ?? [],
    },
  });

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const selectedProvince = registerForm.watch("province");
  const selectedRecitationType = registerForm.watch("recitationType");
  const selectedNationality = registerForm.watch("reciterNationality");
  const watchedValues = registerForm.watch();

  const liveCompletion = calculateProfileCompletion({
    ...watchedValues,
    avatarUrl,
  } as Partial<NoorUser>);

  const provinceData = IRAN_PROVINCES.find((p) => p.name === selectedProvince);
  const availableCities = provinceData?.cities ?? [];

  const availableReciters =
    selectedRecitationType && selectedNationality
      ? getReciters(
          selectedRecitationType as RecitationType,
          selectedNationality as ReciterNationality,
        )
      : [];

  function onProvinceChange(value: string) {
    registerForm.setValue("province", value, { shouldValidate: true });
    registerForm.setValue("city", "");
  }

  function onRecitationTypeChange(value: string) {
    registerForm.setValue("recitationType", value, { shouldValidate: true });
    registerForm.setValue("reciterNationality", "");
    registerForm.setValue("favoriteReciter", "");
  }

  function onNationalityChange(value: string) {
    registerForm.setValue("reciterNationality", value, { shouldValidate: true });
    registerForm.setValue("favoriteReciter", "");
  }

  function nextStep() {
    const fieldsByStep: Record<number, (keyof RegisterForm)[]> = {
      1: ["fullName", "age", "gender", "province", "city"],
      2: isEditMode ? ["phone", "email"] : ["phone", "email", "password"],
      3: ["recitationType", "reciterNationality", "favoriteReciter", "recitationSkills"],
    };
    const fields = fieldsByStep[step];
    let valid = true;
    for (const f of fields) {
      const err = registerForm.formState.errors[f];
      const val = registerForm.getValues(f);
      if (f === "password" && !isEditMode) {
        if (!val || String(val).length < 6) {
          registerForm.setError("password", {
            type: "manual",
            message: "رمز عبور حداقل ۶ نویسه باشد",
          });
          valid = false;
          continue;
        }
      }
      if (err || (!val && f !== "gender" && f !== "password")) {
        registerForm.trigger(f);
        valid = false;
      }
    }
    if (valid && step < 3) {
      setStep((step + 1) as 1 | 2 | 3);
    }
  }

  function prevStep() {
    if (step > 1) setStep((step - 1) as 1 | 2 | 3);
  }

  const [registering, setRegistering] = useState(false);

  async function handleRegister(values: RegisterForm) {
    if (isEditMode && user) {
      setRegistering(true);
      try {
        const res = await fetch("/api/users/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: values.fullName,
            age: values.age,
            gender: values.gender,
            province: values.province,
            city: values.city,
            phone: values.phone,
            telegramId: values.telegramId,
            education: values.education,
            bio: values.bio,
            referredBy: values.referredBy,
            recitationType: values.recitationType,
            reciterNationality: values.reciterNationality,
            favoriteReciter: values.favoriteReciter,
            recitationSkills: values.recitationSkills,
            interests: values.interests,
            avatarUrl,
          }),
        });
        const data = await res.json();
        if (data.ok) {
          signIn({ ...user, ...data.user });
          toast({
            title: "پروفایل به‌روز شد! ✓",
            description: "تغییرات شما با موفقیت ذخیره شد.",
          });
          setView("dashboard");
        } else {
          throw new Error(data.error || "خطا در به‌روزرسانی");
        }
      } catch (err: unknown) {
        toast({
          title: "خطا در به‌روزرسانی",
          description: err instanceof Error ? err.message : "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
      } finally {
        setRegistering(false);
      }
      return;
    }

    if (!values.password || values.password.length < 6) {
      registerForm.setError("password", {
        type: "manual",
        message: "رمز عبور حداقل ۶ نویسه باشد",
      });
      setStep(2);
      return;
    }

    if (!rulesAccepted) {
      toast({
        title: "پذیرش قوانین الزامی است",
        description: "برای ثبت‌نام باید قوانین و تعهد شرعی-اخلاقی را بپذیرید.",
        variant: "destructive",
      });
      return;
    }
    if (!values.gender) {
      toast({
        title: "انتخاب جنسیت الزامی است",
        description: "برای جداسازی محافل، انتخاب جنسیت حقیقی الزامی است.",
        variant: "destructive",
      });
      return;
    }
    setRegistering(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: values.fullName,
          age: values.age,
          gender: values.gender,
          province: values.province,
          city: values.city,
          email: values.email,
          password: values.password,
          phone: values.phone,
          telegramId: values.telegramId,
          education: values.education,
          bio: values.bio,
          referredBy: values.referredBy,
          recitationType: values.recitationType,
          reciterNationality: values.reciterNationality,
          favoriteReciter: values.favoriteReciter,
          recitationSkills: values.recitationSkills,
          interests: values.interests,
          avatarUrl,
        }),
      });

      const data = await res.json();

      if (!data.ok) {
        toast({
          title: "خطا در ثبت‌نام",
          description: data.error || "ثبت‌نام ناموفق بود",
          variant: "destructive",
        });
        return;
      }

      saveAuthToken(data.token);
      signIn(data.user);
      linkPendingEitaa();
      toast({
        title: "خوش آمدید! ✨",
        description: `حساب کاربری ${values.fullName} با موفقیت ساخته شد.`,
      });
      setView("dashboard");
    } catch {
      toast({
        title: "خطای شبکه",
        description: "اتصال به سرور برقرار نشد.",
        variant: "destructive",
      });
    } finally {
      setRegistering(false);
    }
  }

  const [loggingIn, setLoggingIn] = useState(false);

  async function handleLogin(values: LoginForm) {
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.identifier,
          password: values.password,
        }),
      });

      const data = await res.json();

      if (!data.ok) {
        toast({
          title: "ورود ناموفق",
          description: data.error || "ایمیل یا رمز عبور اشتباه است.",
          variant: "destructive",
        });
        return;
      }

      saveAuthToken(data.token);
      signIn(data.user);
      linkPendingEitaa();
      toast({
        title: "ورود موفق ✓",
        description: "خوشحالیم که بازگشتید!",
      });
      setView("dashboard");
    } catch {
      toast({
        title: "خطای شبکه",
        description: "اتصال به سرور برقرار نشد.",
        variant: "destructive",
      });
    } finally {
      setLoggingIn(false);
    }
  }

  const stepTitles = [
    { num: 1 as const, label: "هویت و تصویر", icon: "badge" },
    { num: 2 as const, label: "تماس و تعهد", icon: "verified_user" },
    { num: 3 as const, label: "مهارت تلاوت", icon: "mic" },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-6 pb-10" dir="rtl">
      {/* ─── Header + Mode Switcher ─── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary text-xs font-bold mb-2">
            <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
            <span>{isEditMode ? "تکمیل و ویرایش پروفایل" : "ورود به محفل قرآنی منافسه"}</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEditMode
              ? "ویرایش پروفایل قاری"
              : mode === "register"
                ? "عضویت در جمع قاریان منافسه"
                : "ورود به حساب کاربری"}
          </h1>
          <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {isEditMode
              ? "اطلاعات خود را به‌روز کنید و امتیاز نور بیشتری کسب کنید"
              : mode === "register"
                ? "در سه گام کوتاه کارت عضویت و حساب قرآنی خود را بسازید"
                : "با ایمیل یا شماره موبایل و رمز عبور وارد محفل شوید"}
          </p>
        </div>

        {!isEditMode && (
          <div
            role="tablist"
            aria-label="حالت ورود یا ثبت‌نام"
            className="inline-flex p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/40 dark:border-dark-outline-variant/30 self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => setMode("login")}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                mode === "login"
                  ? "bg-light-primary dark:bg-dark-primary text-white dark:text-dark-on-primary shadow-sm"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              ورود
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => {
                setMode("register");
                setStep(1);
              }}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                mode === "register"
                  ? "bg-light-primary dark:bg-dark-primary text-white dark:text-dark-on-primary shadow-sm"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              ثبت‌نام جدید
            </button>
          </div>
        )}
      </div>

      {/* ─── Main View ─── */}
      <AnimatePresence mode="wait">
        {mode === "register" || isEditMode ? (
          <motion.div
            key="register"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Sticky Left Column: Live Reciter Membership Card Preview */}
            <aside className="lg:col-span-4 lg:sticky lg:top-6 flex flex-col gap-4">
              <div className="rounded-3xl bg-gradient-to-br from-light-primary via-light-primary-container to-emerald-950 text-white p-5 shadow-md relative overflow-hidden">
                <div className="pointer-events-none absolute -top-12 -left-12 w-36 h-36 rounded-full bg-light-secondary-container/20 blur-2xl" />
                <div className="relative z-10 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wide text-light-secondary-container flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">id_card</span>
                      کارت عضویت قاری
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold tabular-nums">
                      تکمیل: {liveCompletion.toLocaleString("fa-IR")}٪
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 pt-1">
                    <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 overflow-hidden flex items-center justify-center shrink-0">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={watchedValues.fullName || "تصویر قاری"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="material-symbols-outlined text-[28px] text-light-secondary-container">
                          person
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-base truncate">
                        {watchedValues.fullName?.trim() || "نام قاری"}
                      </p>
                      <p className="text-xs text-turquoise-mist/85 truncate mt-0.5">
                        {watchedValues.province
                          ? `${watchedValues.province}${watchedValues.city ? `، ${watchedValues.city}` : ""}`
                          : "استان و شهر"}
                      </p>
                    </div>
                  </div>

                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-secondary-container transition-all duration-300"
                      style={{ width: `${Math.max(8, liveCompletion)}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div className="rounded-xl bg-white/10 px-3 py-2">
                      <span className="block text-turquoise-mist/70">سبک تلاوت</span>
                      <span className="font-bold text-white">
                        {watchedValues.recitationType || "انتخاب نشده"}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white/10 px-3 py-2">
                      <span className="block text-turquoise-mist/70">قاری الگو</span>
                      <span className="font-bold text-white truncate block">
                        {watchedValues.favoriteReciter || "انتخاب نشده"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Vertical Stepper */}
              <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/40 dark:border-dark-outline-variant/30 p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
                {stepTitles.map((st) => {
                  const active = step === st.num;
                  const done = step > st.num;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => {
                        if (st.num < step || isEditMode) setStep(st.num);
                      }}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap text-right ${
                        active
                          ? "bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
                          : done
                            ? "text-light-primary dark:text-dark-primary opacity-85 hover:bg-light-surface-container/70"
                            : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] shrink-0 ${
                          active
                            ? "bg-light-primary dark:bg-dark-primary text-white dark:text-dark-on-primary"
                            : done
                              ? "bg-turquoise-glow text-white"
                              : "bg-light-surface-container dark:bg-dark-surface-container-high"
                        }`}
                      >
                        {done ? "✓" : st.num.toLocaleString("fa-IR")}
                      </span>
                      <span>{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Column: Wizard Form */}
            <div className="lg:col-span-8 rounded-3xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant/40 dark:border-dark-outline-variant/30 p-5 sm:p-7 shadow-xs">
              {/* Progress Bar */}
              <div className="mb-6">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="text-light-primary dark:text-dark-primary">
                    گام {step.toLocaleString("fa-IR")} از ۳
                  </span>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    تکمیل پروفایل: {liveCompletion.toLocaleString("fa-IR")}٪
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-light-surface-container dark:bg-dark-surface-container-high">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-l from-light-secondary-container via-turquoise-glow to-light-primary"
                    animate={{ width: `${(step / 3) * 100}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>

              <form
                onSubmit={registerForm.handleSubmit(handleRegister)}
                className="space-y-5"
              >
                <AnimatePresence mode="wait">
                  {/* STEP 1 */}
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      className="space-y-5"
                    >
                      <div className="flex justify-center">
                        <AvatarUploader
                          value={avatarUrl}
                          onChange={setAvatarUrl}
                          userName={registerForm.watch("fullName")}
                          size="lg"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          label="نام و نام خانوادگی"
                          icon="person"
                          error={registerForm.formState.errors.fullName?.message}
                        >
                          <Input
                            placeholder="مثال: محمد رضایی"
                            className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                            {...registerForm.register("fullName")}
                          />
                        </Field>

                        <Field
                          label="سن"
                          icon="cake"
                          error={registerForm.formState.errors.age?.message}
                        >
                          <Input
                            type="number"
                            min={8}
                            max={99}
                            placeholder="۲۵"
                            className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                            {...registerForm.register("age", {
                              valueAsNumber: true,
                            })}
                          />
                        </Field>
                      </div>

                      <Field
                        label="جنسیت (الزامی برای تفکیک شرعی محافل)"
                        icon="diversity_3"
                        error={registerForm.formState.errors.gender?.message}
                      >
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          {GENDER_OPTIONS.map((g) => {
                            const selected = registerForm.watch("gender") === g.value;
                            return (
                              <button
                                key={g.value}
                                type="button"
                                onClick={() =>
                                  registerForm.setValue("gender", g.value, {
                                    shouldValidate: true,
                                  })
                                }
                                className={`rounded-2xl border-2 p-3 text-sm font-bold transition-all ${
                                  selected
                                    ? "border-light-primary bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
                                    : "border-light-outline-variant/40 dark:border-dark-outline-variant/30 hover:border-light-primary/50"
                                }`}
                              >
                                {g.label}
                              </button>
                            );
                          })}
                        </div>
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          label="استان"
                          icon="location_on"
                          error={registerForm.formState.errors.province?.message}
                        >
                          <Select
                            value={selectedProvince}
                            onValueChange={onProvinceChange}
                          >
                            <SelectTrigger className="rounded-xl">
                              <SelectValue placeholder="ابتدا استان را انتخاب کنید" />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {IRAN_PROVINCES.map((p) => (
                                <SelectItem key={p.name} value={p.name}>
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field
                          label="شهر"
                          icon="location_city"
                          error={registerForm.formState.errors.city?.message}
                        >
                          <Select
                            value={registerForm.watch("city")}
                            onValueChange={(v) =>
                              registerForm.setValue("city", v, {
                                shouldValidate: true,
                              })
                            }
                            disabled={!selectedProvince}
                          >
                            <SelectTrigger className="rounded-xl">
                              <SelectValue
                                placeholder={
                                  selectedProvince
                                    ? "شهر را انتخاب کنید"
                                    : "ابتدا استان را انتخاب کنید"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {availableCities.map((c) => (
                                <SelectItem key={c} value={c}>
                                  {c}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="تحصیلات (اختیاری)" icon="school">
                          <Select
                            value={registerForm.watch("education")}
                            onValueChange={(v) =>
                              registerForm.setValue("education", v)
                            }
                          >
                            <SelectTrigger className="rounded-xl">
                              <SelectValue placeholder="انتخاب تحصیلات" />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {EDUCATION_OPTIONS.map((e) => (
                                <SelectItem key={e} value={e}>
                                  {e}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field label="معرف (اختیاری)" icon="card_giftcard">
                          <Input
                            placeholder="نام یا کد معرف"
                            className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                            {...registerForm.register("referredBy")}
                          />
                        </Field>
                      </div>

                      <Field label="معرفی کوتاه (اختیاری)" icon="notes">
                        <Textarea
                          rows={2}
                          placeholder="درباره خودتان و علاقه‌تان به قرآن چند خط بنویسید..."
                          className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                          {...registerForm.register("bio")}
                        />
                      </Field>

                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={nextStep}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-white dark:text-dark-on-primary text-sm font-bold hover:brightness-110 transition-all shadow-sm"
                        >
                          <span>گام بعد</span>
                          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2 */}
                  {step === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      className="space-y-5"
                    >
                      <div className="rounded-2xl bg-light-secondary-container/25 border border-accent/25 p-4 flex items-center gap-3">
                        <span className="material-symbols-outlined text-[24px] text-accent">
                          call
                        </span>
                        <div>
                          <p className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                            اطلاعات تماس و امنیت حساب
                          </p>
                          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            با تکمیل این اطلاعات، ۳۰ امتیاز نور دریافت می‌کنید!
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          label="شماره تماس"
                          icon="phone_iphone"
                          error={registerForm.formState.errors.phone?.message}
                        >
                          <Input
                            type="tel"
                            dir="ltr"
                            placeholder="09123456789"
                            className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                            {...registerForm.register("phone")}
                          />
                        </Field>

                        <Field
                          label="ایمیل"
                          icon="mail"
                          error={registerForm.formState.errors.email?.message}
                        >
                          <Input
                            type="email"
                            dir="ltr"
                            placeholder="you@example.com"
                            className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                            {...registerForm.register("email")}
                          />
                        </Field>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        {!isEditMode && (
                          <Field
                            label="رمز عبور"
                            icon="lock"
                            error={registerForm.formState.errors.password?.message}
                          >
                            <div className="relative">
                              <Input
                                type={showRegPass ? "text" : "password"}
                                dir="ltr"
                                placeholder="حداقل ۶ نویسه"
                                className="rounded-xl pl-10 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                                {...registerForm.register("password")}
                              />
                              <button
                                type="button"
                                onClick={() => setShowRegPass((v) => !v)}
                                aria-label={showRegPass ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {showRegPass ? "visibility_off" : "visibility"}
                                </span>
                              </button>
                            </div>
                          </Field>
                        )}

                        <Field label="آیدی تلگرام (اختیاری)" icon="send">
                          <Input
                            dir="ltr"
                            placeholder="@username"
                            className="rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                            {...registerForm.register("telegramId")}
                          />
                        </Field>
                      </div>

                      <Field
                        label="جنسیت (تأیید نهایی — برای جداسازی محافل)"
                        icon="verified_user"
                        error={registerForm.formState.errors.gender?.message}
                      >
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          {[
                            { value: "male", label: "آقا" },
                            { value: "female", label: "خانم" },
                          ].map((g) => {
                            const selected = registerForm.watch("gender") === g.value;
                            return (
                              <button
                                key={g.value}
                                type="button"
                                onClick={() =>
                                  registerForm.setValue("gender", g.value, {
                                    shouldValidate: true,
                                  })
                                }
                                className={`rounded-2xl border-2 p-3.5 text-sm font-bold transition-all ${
                                  selected
                                    ? "border-light-primary bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
                                    : "border-light-outline-variant/40 dark:border-dark-outline-variant/30 hover:border-light-primary/50"
                                }`}
                              >
                                {g.label}
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-2 text-[11px] text-light-tertiary dark:text-dark-tertiary leading-relaxed">
                          انتخاب جنسیت واقعی برای حفظ حریم محافل الزامی است و تخلف از آن موجب مسدودسازی حساب می‌شود.
                        </p>
                      </Field>

                      {!isEditMode && (
                        <div className="rounded-2xl border border-light-outline-variant/40 dark:border-dark-outline-variant/30 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/40 p-4 space-y-3">
                          <div className="flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface">
                            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
                              gavel
                            </span>
                            <h4 className="text-sm font-bold">
                              قوانین و تعهد شرعی-اخلاقی منافسه
                            </h4>
                          </div>

                          <div className="max-h-48 space-y-2.5 overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container p-3 border border-light-outline-variant/25">
                            {PLATFORM_RULES.map((rule) => (
                              <div key={rule.id} className="text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-light-primary text-[9px] font-bold text-white">
                                    {rule.id.toLocaleString("fa-IR")}
                                  </span>
                                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                                    {rule.title}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                      rule.category === "شرعی"
                                        ? "bg-turquoise-soft text-light-primary dark:bg-emerald-950/60 dark:text-dark-primary"
                                        : rule.category === "اخلاقی"
                                          ? "bg-light-secondary-container/35 text-accent"
                                          : "bg-light-surface-container text-light-on-surface-variant"
                                    }`}
                                  >
                                    {rule.category}
                                  </span>
                                </div>
                                <p className="mt-1 pr-6 leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                  {rule.description}
                                </p>
                              </div>
                            ))}
                          </div>

                          <div className="rounded-xl bg-light-secondary-container/25 border border-accent/25 p-3 text-center">
                            <p className="text-xs font-bold leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                              {PLEDGE_TEXT}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-1">
                            <div>
                              <span className="block text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                                می‌پذیرم و متعهد می‌شوم
                              </span>
                              <span className="block text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                بدون پذیرش قوانین، ثبت‌نام امکان‌پذیر نیست.
                              </span>
                            </div>
                            <Switch
                              checked={rulesAccepted}
                              onCheckedChange={setRulesAccepted}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={prevStep}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-light-outline-variant/50 text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                          <span>گام قبل</span>
                        </button>
                        <button
                          type="button"
                          onClick={nextStep}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-white dark:text-dark-on-primary text-sm font-bold hover:brightness-110 transition-all shadow-sm"
                        >
                          <span>گام بعد</span>
                          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3 */}
                  {step === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      className="space-y-5"
                    >
                      <div className="rounded-2xl bg-turquoise-soft/60 dark:bg-emerald-950/40 border border-turquoise-glow/30 p-4 flex items-center gap-3">
                        <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary">
                          mic
                        </span>
                        <div>
                          <p className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                            اطلاعات تخصصی تلاوت
                          </p>
                          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            تا هم‌محفلی‌ها و حریفان هم‌سبک خود را دقیق‌تر پیدا کنید
                          </p>
                        </div>
                      </div>

                      <Field
                        label="نوع تلاوت"
                        icon="graphic_eq"
                        error={registerForm.formState.errors.recitationType?.message}
                      >
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          {RECITATION_TYPES.map((t) => {
                            const selected = selectedRecitationType === t;
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => onRecitationTypeChange(t)}
                                className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-4 transition-all ${
                                  selected
                                    ? "border-light-primary bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
                                    : "border-light-outline-variant/40 dark:border-dark-outline-variant/30 hover:border-light-primary/50"
                                }`}
                              >
                                <span className="text-base font-bold">{t}</span>
                                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                  {t === "تحقیق"
                                    ? "تلاوت با رعایت دقیق قواعد"
                                    : "تلاوت آرام و تأمل‌برانگیز"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          label="ملیت قاری مورد اقتدا"
                          icon="public"
                          error={registerForm.formState.errors.reciterNationality?.message}
                        >
                          <Select
                            value={selectedNationality}
                            onValueChange={onNationalityChange}
                            disabled={!selectedRecitationType}
                          >
                            <SelectTrigger className="rounded-xl">
                              <SelectValue
                                placeholder={
                                  selectedRecitationType
                                    ? "ملیت قاری را انتخاب کنید"
                                    : "ابتدا نوع تلاوت را انتخاب کنید"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="iranian">قاریان ایرانی</SelectItem>
                              <SelectItem value="foreign">قاریان غیرایرانی</SelectItem>
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field
                          label="قاری مورد اقتدا"
                          icon="record_voice_over"
                          error={registerForm.formState.errors.favoriteReciter?.message}
                        >
                          <Select
                            value={registerForm.watch("favoriteReciter")}
                            onValueChange={(v) =>
                              registerForm.setValue("favoriteReciter", v, {
                                shouldValidate: true,
                              })
                            }
                            disabled={availableReciters.length === 0}
                          >
                            <SelectTrigger className="rounded-xl">
                              <SelectValue
                                placeholder={
                                  availableReciters.length > 0
                                    ? "قاری را انتخاب کنید"
                                    : "ابتدا نوع تلاوت و ملیت را انتخاب کنید"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {availableReciters.map((r) => (
                                <SelectItem key={r} value={r}>
                                  {r}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>

                      <Field
                        label={`مهارت‌های تلاوت (${registerForm.watch("recitationSkills").length.toLocaleString("fa-IR")} انتخاب شده)`}
                        icon="check_circle"
                        error={registerForm.formState.errors.recitationSkills?.message}
                      >
                        <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto pt-1">
                          {RECITATION_SKILLS.map((skill) => {
                            const selected = registerForm
                              .watch("recitationSkills")
                              .includes(skill);
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => {
                                  const cur = registerForm.getValues("recitationSkills");
                                  const next = selected
                                    ? cur.filter((s) => s !== skill)
                                    : [...cur, skill];
                                  registerForm.setValue("recitationSkills", next, {
                                    shouldValidate: true,
                                  });
                                }}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                                  selected
                                    ? "border-light-primary bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
                                    : "border-light-outline-variant/40 hover:border-light-primary/50 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                                }`}
                              >
                                {selected ? "✓ " : ""}
                                {skill}
                              </button>
                            );
                          })}
                        </div>
                      </Field>

                      <Field
                        label={`علاقه‌مندی‌های قرآنی (${(registerForm.watch("interests") ?? []).length.toLocaleString("fa-IR")} انتخاب شده)`}
                        icon="sell"
                      >
                        <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto pt-1">
                          {QURAN_INTERESTS.map((interest) => {
                            const selected = (registerForm
                              .watch("interests") ?? [])
                              .includes(interest);
                            return (
                              <button
                                key={interest}
                                type="button"
                                onClick={() => {
                                  const cur = registerForm.getValues("interests") ?? [];
                                  const next = selected
                                    ? cur.filter((i) => i !== interest)
                                    : [...cur, interest];
                                  registerForm.setValue("interests", next);
                                }}
                                className={`rounded-full px-3.5 py-1 text-xs font-medium transition-all ${
                                  selected
                                    ? "bg-light-secondary-container text-light-on-secondary-container font-bold"
                                    : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-turquoise-soft/60"
                                }`}
                              >
                                {interest}
                              </button>
                            );
                          })}
                        </div>
                      </Field>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={prevStep}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-light-outline-variant/50 text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                          <span>گام قبل</span>
                        </button>
                        <button
                          type="submit"
                          disabled={registering || (!isEditMode && !rulesAccepted)}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-secondary-container text-light-on-secondary-container text-sm font-bold hover:brightness-105 disabled:opacity-50 transition-all shadow-md"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            {registering ? "progress_activity" : "person_add"}
                          </span>
                          <span>
                            {registering
                              ? isEditMode
                                ? "در حال ذخیره..."
                                : "در حال ثبت‌نام..."
                              : isEditMode
                                ? "ذخیره تغییرات"
                                : !rulesAccepted
                                  ? "ابتدا قوانین را بپذیرید"
                                  : "ساخت حساب کاربری"}
                          </span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="login"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            {/* Login Form Card */}
            <div className="lg:col-span-7 rounded-3xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant/40 dark:border-dark-outline-variant/30 p-6 sm:p-8 shadow-xs flex flex-col justify-center">
              <form
                onSubmit={loginForm.handleSubmit(handleLogin)}
                className="space-y-5"
              >
                {eitaaAvailable && (
                  <button
                    type="button"
                    onClick={handleEitaaLogin}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-light-primary dark:bg-dark-primary px-4 py-3 text-sm font-bold text-white dark:text-dark-on-primary shadow-sm hover:brightness-110 transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                    <span>ورود سریع با ایتا</span>
                  </button>
                )}

                <Field
                  label="ایمیل یا شماره موبایل"
                  icon="mail"
                  error={loginForm.formState.errors.identifier?.message}
                >
                  <Input
                    dir="ltr"
                    placeholder="you@example.com یا 0912..."
                    className="rounded-xl h-11 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                    {...loginForm.register("identifier")}
                  />
                </Field>

                <Field
                  label="رمز عبور"
                  icon="lock"
                  error={loginForm.formState.errors.password?.message}
                >
                  <div className="relative">
                    <Input
                      type={showLoginPass ? "text" : "password"}
                      dir="ltr"
                      placeholder="••••••"
                      className="rounded-xl h-11 pl-10 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 border-light-outline-variant/50"
                      {...loginForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showLoginPass ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </Field>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    className="font-semibold text-light-primary dark:text-dark-primary hover:underline"
                    onClick={() =>
                      toast({
                        title: "بازیابی رمز عبور",
                        description: "برای بازیابی رمز عبور با پشتیبانی منافسه در ارتباط باشید.",
                      })
                    }
                  >
                    رمز عبور را فراموش کرده‌اید؟
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-sm font-bold hover:brightness-105 disabled:opacity-50 transition-all shadow-md"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {loggingIn ? "progress_activity" : "login"}
                  </span>
                  <span>{loggingIn ? "در حال ورود..." : "ورود به منافسه"}</span>
                </button>

                <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-3.5 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  هنوز حساب قرآنی ندارید؟{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setStep(1);
                    }}
                    className="font-bold text-light-primary dark:text-dark-primary hover:underline"
                  >
                    ثبت‌نام سریع در ۳ گام
                  </button>
                </div>
              </form>
            </div>

            {/* Emerald Sanctuary Info Panel */}
            <aside className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-light-primary via-light-primary-container to-emerald-950 text-white p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
              <div className="pointer-events-none absolute -bottom-14 -left-14 w-48 h-48 rounded-full bg-light-secondary-container/20 blur-3xl" />
              <div className="relative z-10 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-light-secondary-container">
                  <span className="material-symbols-outlined text-[26px]">menu_book</span>
                </div>
                <p className="font-quran text-xl sm:text-2xl leading-loose text-white">
                  فَاسْتَبِقُوا الْخَيْرَاتِ
                </p>
                <p className="text-xs text-turquoise-mist/85">
                  «پس در کارهای نیک از یکدیگر پیشی بگیرید» — سوره بقره، آیه ۱۴۸
                </p>
              </div>

              <ul className="relative z-10 space-y-3 text-xs sm:text-sm text-turquoise-mist/90">
                <li className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-light-secondary-container">
                    podcasts
                  </span>
                  <span>شرکت رایگان در محافل زنده و عمومی</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-light-secondary-container">
                    emoji_events
                  </span>
                  <span>منافسه دوستانه و کسب امتیاز نور و نشان</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-light-secondary-container">
                    school
                  </span>
                  <span>ارزیابی و دریافت بازخورد از اساتید معتبر</span>
                </li>
              </ul>
            </aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({
  label,
  icon,
  error,
  children,
}: {
  label: string;
  icon?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
        {icon && (
          <span className="material-symbols-outlined text-[17px] text-light-primary dark:text-dark-primary">
            {icon}
          </span>
        )}
        <span>{label}</span>
      </label>
      {children}
      {error && (
        <p className="text-xs font-medium text-light-error dark:text-dark-error">
          {error}
        </p>
      )}
    </div>
  );
}
