"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNoorStore } from "@/store/noor-store";
import { useToast } from "@/hooks/use-toast";
import { NoorAvatar } from "../noor-avatar";

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  imageUrl?: string | null;
  category: string;
  tags: string[];
  views: number;
  likes: number;
  dislikes: number;
  commentCount?: number;
  createdAt: number;
}

interface Comment {
  id: string;
  userId: string;
  userName: string;
  avatarColor: string;
  avatarUrl: string | null;
  text: string;
  likes: number;
  createdAt: number;
}

const CATEGORIES = [
  { key: "all", label: "همه یادداشت‌ها", icon: "auto_stories" },
  { key: "general", label: "نکات تجویدی و الحان", icon: "music_note" },
  { key: "story", label: "سرگذشت و تجارب", icon: "menu_book" },
  { key: "innovation", label: "نوآوری در قرائت", icon: "lightbulb" },
  { key: "idea", label: "ایده‌ها و روش‌ها", icon: "psychology" },
];

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function readingTime(content: string): string {
  const words = content.split(/\s+/).length;
  const minutes = Math.max(2, Math.ceil(words / 180));
  return `${minutes.toLocaleString("fa-IR")} دقیقه مطالعه`;
}

export function BlogView() {
  const user = useNoorStore((s) => s.user);
  const setView = useNoorStore((s) => s.setView);
  const { toast } = useToast();

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [postDetail, setPostDetail] = useState<any>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commenting, setCommenting] = useState(false);
  const [hasLiked, setHasLiked] = useState(false);
  const [hasDisliked, setHasDisliked] = useState(false);

  useEffect(() => {
    fetch(`/api/blog${filter !== "all" ? `?category=${filter}` : ""}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.posts)) setPosts(d.posts);
      })
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    if (!selectedPost) return;
    setPostDetail(null);
    fetch(`/api/blog/${selectedPost.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setPostDetail(d.post);
          setComments(d.post.comments || []);
        }
      });
  }, [selectedPost]);

  async function handleLike() {
    if (!user || !selectedPost || hasLiked) return;
    setHasLiked(true);
    await fetch(`/api/blog/${selectedPost.id}/like`, { method: "POST" });
    setPostDetail((p: any) => (p ? { ...p, likes: p.likes + 1 } : p));
  }

  async function handleDislike() {
    if (!user || !selectedPost || hasDisliked) return;
    setHasDisliked(true);
    await fetch(`/api/blog/${selectedPost.id}/dislike`, { method: "POST" });
    setPostDetail((p: any) => (p ? { ...p, dislikes: p.dislikes + 1 } : p));
  }

  async function handleComment() {
    if (!user || !selectedPost || !commentText.trim()) return;
    setCommenting(true);
    try {
      const res = await fetch(`/api/blog/${selectedPost.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: commentText.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        setComments((c) => [data.comment, ...c]);
        setCommentText("");
        toast({ title: "نظر شما ثبت شد ✓" });
      }
    } finally {
      setCommenting(false);
    }
  }

  function handleShare() {
    if (!selectedPost) return;
    const url = `${window.location.origin}/?blog=${selectedPost.id}`;
    navigator.clipboard?.writeText(url).then(() => {
      toast({ title: "لینک کپی شد ✓", description: "لینک مقاله در کلیپ‌بورد ذخیره شد" });
    }).catch(() => {
      toast({ title: "لینک مقاله", description: url });
    });
  }

  const filteredPosts = search
    ? posts.filter((p) => `${p.title} ${p.excerpt} ${(p.tags || []).join(" ")}`.includes(search))
    : posts;

  const featuredPost = filteredPosts[0];
  const restPosts = filteredPosts.slice(1);

  // ============================================================
  // SINGLE POST READER VIEW
  // ============================================================
  if (selectedPost) {
    const content = postDetail?.content || selectedPost.excerpt;
    return (
      <div className="w-full max-w-4xl mx-auto flex flex-col gap-6" dir="rtl">
        {/* Navigation & Actions Top Bar */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/30 dark:border-dark-outline-variant/30">
          <button
            type="button"
            onClick={() => {
              setSelectedPost(null);
              setPostDetail(null);
              setComments([]);
              setHasLiked(false);
              setHasDisliked(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-bold hover:bg-turquoise-soft transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            <span>بازگشت به مقالات</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-turquoise-soft transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">share</span>
              <span>اشتراک‌گذاری</span>
            </button>
          </div>
        </div>

        {/* Article Container */}
        <article className="rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-6 sm:p-8 flex flex-col gap-6 shadow-sm">
          {/* Header Info */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 border border-turquoise-glow/30 text-light-primary dark:text-dark-primary text-xs font-bold">
                {CATEGORIES.find((c) => c.key === selectedPost.category)?.label || "عمومی"}
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {formatDate(selectedPost.createdAt)}
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                • {readingTime(content)}
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {selectedPost.title}
            </h1>
          </div>

          {/* Hero Image if available */}
          {selectedPost.imageUrl && (
            <div className="rounded-2xl overflow-hidden max-h-96 w-full border border-light-outline-variant/20">
              <img
                src={selectedPost.imageUrl}
                alt={selectedPost.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Article Excerpt Banner */}
          <div className="p-4 rounded-2xl bg-turquoise-mist/60 dark:bg-emerald-950/30 border-r-4 border-light-primary dark:border-dark-primary text-sm font-semibold text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {selectedPost.excerpt}
          </div>

          {/* Body Content */}
          <div className="prose dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed text-light-on-surface/90 dark:text-dark-on-surface/90 whitespace-pre-line font-body">
            {content}
          </div>

          {/* Reaction Bar */}
          <div className="flex items-center justify-between pt-6 border-t border-light-outline-variant/20 dark:border-dark-outline-variant/20">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleLike}
                disabled={!user || hasLiked}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                  hasLiked
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface hover:bg-turquoise-soft"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">thumb_up</span>
                <span>{(postDetail?.likes ?? selectedPost.likes).toLocaleString("fa-IR")}</span>
              </button>

              <button
                type="button"
                onClick={handleDislike}
                disabled={!user || hasDisliked}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all ${
                  hasDisliked
                    ? "bg-light-error text-light-on-error"
                    : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">thumb_down</span>
              </button>
            </div>

            <span className="text-xs text-light-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">visibility</span>
              <span>{selectedPost.views.toLocaleString("fa-IR")} بازدید</span>
            </span>
          </div>

          {/* Comments Section */}
          <div className="flex flex-col gap-4 mt-6">
            <h3 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
                comment
              </span>
              <span>نظرات و دیدگاه‌ها ({comments.length.toLocaleString("fa-IR")})</span>
            </h3>

            {/* Comment Composer */}
            {user ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="نظر یا تجربه خود را درباره این یادداشت بنویسید..."
                  className="flex-1 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/40 px-4 py-2 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary"
                />
                <button
                  type="button"
                  onClick={handleComment}
                  disabled={commenting || !commentText.trim()}
                  className="px-4 py-2 rounded-2xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container disabled:opacity-50"
                >
                  {commenting ? "ارسال..." : "ارسال نظر"}
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-light-surface-container-low text-xs text-center text-light-on-surface-variant">
                برای ثبت دیدگاه لطفاً ابتدا وارد حساب کاربری خود شوید.
              </div>
            )}

            {/* Comments List */}
            <div className="flex flex-col gap-2 mt-2">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-2xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60 flex flex-col gap-1 text-right"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                      {c.userName}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant">
                      {new Date(c.createdAt).toLocaleDateString("fa-IR")}
                    </span>
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {c.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>
    );
  }

  // ============================================================
  // BLOG HOME / CATALOG VIEW (Mockup _7)
  // ============================================================
  return (
    <div className="w-full flex flex-col gap-6" dir="rtl">
      {/* Blog Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-[26px]">article</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                بلاگ و یادداشت‌های منافسه
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary text-xs font-bold tabular-nums">
                {posts.length} یادداشت
              </span>
            </div>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              یادداشت‌ها، نکات فنی تجوید و الحان، و تجربیات زیسته اساتید و قاریان منافسه
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/40 px-4 py-2 text-xs">
          <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant">search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در مقالات..."
            className="bg-transparent border-none text-xs focus:outline-hidden"
          />
        </div>
      </div>

      {/* Categories Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((cat) => {
          const active = filter === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setFilter(cat.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                active
                  ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-sm"
                  : "bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 text-light-on-surface-variant hover:bg-light-surface-container-low border border-light-outline-variant/30"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Featured Article + Most Read (2-Column Hero Grid) */}
      {featuredPost && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Main Editorial Spotlight Card (8 cols) */}
          <div className="lg:col-span-8 rounded-3xl bg-gradient-to-br from-light-primary via-light-primary-container to-emerald-900 text-light-on-primary p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-md relative overflow-hidden">
            {/* Ambient gold glow */}
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-accent/20 blur-2xl" />

            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs font-bold leading-tight flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">star</span>
                  یادداشت برگزیده
                </span>
                <span className="text-xs text-turquoise-soft">
                  {formatDate(featuredPost.createdAt)}
                </span>
              </div>

              <h2 className="font-headline text-xl sm:text-3xl font-bold leading-snug">
                {featuredPost.title}
              </h2>

              <p className="text-xs sm:text-sm text-turquoise-mist/90 leading-relaxed max-w-2xl">
                {featuredPost.excerpt}
              </p>
            </div>

            <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/15">
              <span className="text-xs text-turquoise-soft flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">schedule</span>
                {readingTime(featuredPost.content || featuredPost.excerpt)}
              </span>

              <button
                type="button"
                onClick={() => setSelectedPost(featuredPost)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary font-bold text-xs sm:text-sm hover:bg-turquoise-soft transition-colors shadow-sm"
              >
                <span>مطالعه یادداشت</span>
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              </button>
            </div>
          </div>

          {/* Most Read Sidebar Card (4 cols) */}
          <div className="lg:col-span-4 rounded-3xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-5 flex flex-col gap-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-accent">trending_up</span>
                پربازدیدترین یادداشت‌ها
              </h3>
            </div>

            <div className="flex flex-col gap-2.5">
              {posts.slice(0, 4).map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPost(p)}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60 hover:bg-turquoise-soft/40 transition-colors text-right"
                >
                  <span className="w-7 h-7 rounded-lg bg-light-primary text-light-on-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {(idx + 1).toLocaleString("fa-IR")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                      {p.title}
                    </p>
                    <span className="text-[10px] text-light-on-surface-variant">
                      {p.views.toLocaleString("fa-IR")} بازدید
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Grid of Remaining Articles */}
      <div className="flex flex-col gap-4 mt-2">
        <h3 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
          تازه‌ترین مقالات و یادداشت‌ها
        </h3>

        {loading ? (
          <div className="p-12 text-center text-xs text-light-on-surface-variant">
            در حال بارگذاری مقالات...
          </div>
        ) : restPosts.length === 0 ? (
          <div className="rounded-3xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-10 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">auto_stories</span>
            </div>
            <p className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              مقاله‌ای برای نمایش وجود ندارد
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              در این دسته‌بندی هنوز یادداشتی منتشر نشده است. به‌زودی مطالب جدید آموزشی و تجویدی اضافه می‌شود.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {restPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => setSelectedPost(post)}
                className="cursor-pointer rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-5 flex flex-col justify-between gap-4 hover:border-turquoise-glow/40 hover:-translate-y-0.5 transition-all shadow-xs"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary text-[11px] font-bold">
                      {CATEGORIES.find((c) => c.key === post.category)?.label || "عمومی"}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant">
                      {formatDate(post.createdAt)}
                    </span>
                  </div>

                  <h4 className="font-title text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface leading-snug line-clamp-2">
                    {post.title}
                  </h4>

                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/20 dark:border-dark-outline-variant/20 text-[11px] text-light-on-surface-variant">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">thumb_up</span>
                    {post.likes.toLocaleString("fa-IR")}
                  </span>
                  <span className="flex items-center gap-1 text-light-primary dark:text-dark-primary font-bold">
                    <span>مطالعه</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_back</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
