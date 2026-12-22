"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  achievements as computeAchievements,
  firstQuests,
  greeting,
  newlyUnlocked,
  weeklyStreak,
  type QuestInput,
} from "@/lib/quests";

/**
 * แผงแรงจูงใจแบบเกมบนหน้าหลักนักศึกษา
 *
 * คำทักทายตามช่วงเวลา · เลเวลจากแต้มทักษะ (lib/terminology) · streak รายสัปดาห์ ·
 * ภารกิจแรกสำหรับคนใหม่ · ตราความสำเร็จ · ฉลองเมื่อได้ตราหรือเลเวลใหม่
 * ทุกค่าคิดจากข้อมูลเดิม (lib/quests.ts) ไม่มีตารางใหม่
 */

interface LevelInfo {
  nameTh: string;
  icon: string;
  color: string;
}
interface CreditInfo {
  lifetimeEarned: number;
  levelInfo: LevelInfo;
  progressToNext: { next: LevelInfo | null; progressPercent: number; creditsToNext: number };
}

const CRED_NUM: Record<string, number> = { LEVEL_1: 1, LEVEL_2: 2, LEVEL_3: 3, LEVEL_4: 4, LEVEL_5: 5 };
const DONE_STATUSES = ["COMPLETED", "CLOSED", "IN_WARRANTY"];

export function StudentQuests({ userId, name }: { userId: string; name?: string | null }) {
  const [input, setInput] = useState<QuestInput | null>(null);
  const [credit, setCredit] = useState<CreditInfo | null>(null);
  const [celebrate, setCelebrate] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function load() {
      const [jobs, workers, requests, rating, cred, profile, creditRes] = await Promise.all([
        supabase.from("skc_jobs").select("updated_at").eq("student_id", userId).in("status", DONE_STATUSES),
        supabase.from("skc_job_workers").select("attended_at, checked_in_at").eq("student_id", userId),
        supabase.from("skc_job_assignment_requests").select("id", { count: "exact", head: true }).eq("student_id", userId),
        supabase
          .from("skc_student_rating_summary")
          .select("combined_score, teacher_review_count, employer_review_count, mentor_review_count")
          .eq("student_id", userId)
          .maybeSingle(),
        supabase.from("skc_student_credentials").select("credential_level").eq("student_id", userId).eq("is_active", true),
        supabase.from("skc_users").select("avatar_url, student_id_card").eq("id", userId).maybeSingle(),
        fetch(`/api/skill-credits/balance/${userId}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      if (cancelled) return;

      const r = (rating.data ?? {}) as Record<string, unknown>;
      const reviewCount = ["teacher_review_count", "employer_review_count", "mentor_review_count"]
        .map((k) => Number(r[k] ?? 0))
        .reduce((a, b) => a + b, 0);

      setInput({
        now: new Date(),
        completedAt: (jobs.data ?? []).map((j) => j.updated_at as string).filter(Boolean),
        attendedAt: (workers.data ?? [])
          .map((w) => (w.attended_at ?? w.checked_in_at) as string | null)
          .filter((d): d is string => Boolean(d)),
        requestCount: requests.count ?? 0,
        ratingScore: r.combined_score != null ? Number(r.combined_score) : null,
        reviewCount,
        credentialNum: Math.max(1, ...(cred.data ?? []).map((c) => CRED_NUM[c.credential_level as string] ?? 1)),
        hasAvatar: Boolean(profile.data?.avatar_url),
        hasStudentCard: Boolean(profile.data?.student_id_card),
      });
      if (creditRes && !creditRes.error) setCredit(creditRes as CreditInfo);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const view = useMemo(() => {
    if (!input) return null;
    return {
      hello: greeting(input.now),
      streak: weeklyStreak([...input.completedAt, ...input.attendedAt], input.now),
      quests: firstQuests(input),
      badges: computeAchievements(input),
    };
  }, [input]);

  // ฉลองตรา/เลเวลที่เพิ่งได้ — จำว่าเคยฉลองอะไรไปแล้วในเครื่องนี้
  useEffect(() => {
    if (!view) return;
    const key = `skc-celebrated-${userId}`;
    let seen: string[] = [];
    try {
      seen = JSON.parse(localStorage.getItem(key) ?? "[]");
    } catch {
      seen = [];
    }
    const levelId = credit ? `level:${credit.levelInfo.nameTh}` : null;
    const fresh = newlyUnlocked(view.badges, seen);
    const levelUp = levelId && seen.length > 0 && !seen.includes(levelId);
    // ครั้งแรกที่เปิด (ยังไม่เคยจำอะไร) จำไว้เงียบ ๆ ไม่ฉลองย้อนหลังทั้งหมด
    if (seen.length > 0 && (fresh.length > 0 || levelUp)) {
      const timer = setTimeout(() => setCelebrate(Date.now()), 0);
      if (levelUp) toast.success(`เลเวลอัป! ตอนนี้คุณเป็น ${credit!.levelInfo.icon} ${credit!.levelInfo.nameTh}`);
      for (const a of fresh) toast.success(`ได้ตราใหม่ ${a.icon} ${a.title}`);
      saveSeen();
      return () => clearTimeout(timer);
    }
    saveSeen();

    function saveSeen() {
      const ids = view!.badges.filter((a) => a.unlocked).map((a) => a.id);
      if (levelId) ids.push(levelId);
      ids.push("init");
      try {
        localStorage.setItem(key, JSON.stringify([...new Set([...seen, ...ids])]));
      } catch {
        // โหมดส่วนตัว — ไม่ต้องจำ
      }
    }
  }, [view, credit, userId]);

  if (!view) {
    return <div className="mb-4 h-28 animate-pulse rounded-xl bg-muted" aria-hidden />;
  }

  const questsLeft = view.quests.filter((q) => !q.done);
  const unlocked = view.badges.filter((b) => b.unlocked);
  const nextBadge = view.badges.filter((b) => !b.unlocked).sort((a, b) => b.progress - a.progress)[0];
  const lvl = credit?.levelInfo;
  const next = credit?.progressToNext;

  return (
    <section aria-label="ความก้าวหน้าของฉัน" className="relative mb-4 space-y-3">
      {celebrate > 0 && <Confetti key={celebrate} />}

      {/* ทักทาย + เลเวล */}
      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          <span className="mr-1 inline-block origin-bottom motion-safe:animate-[skc-wave_1.6s_ease-in-out_1]">
            {view.hello.icon}
          </span>
          {view.hello.text}
          {name ? ` คุณ${name.split(" ")[0]}` : ""}
        </p>

        {lvl && next ? (
          <div className="mt-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-lg font-bold" style={{ color: lvl.color }}>
                {lvl.icon} {lvl.nameTh}
              </p>
              <p className="text-xs text-muted-foreground">{credit!.lifetimeEarned.toLocaleString()} แต้ม</p>
            </div>
            <div
              className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={next.progressPercent}
              aria-label="ความคืบหน้าสู่เลเวลถัดไป"
            >
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${Math.max(3, next.progressPercent)}%`, backgroundColor: lvl.color }}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {next.next
                ? `อีก ${next.creditsToNext.toLocaleString()} แต้มถึง ${next.next.icon} ${next.next.nameTh}`
                : "เลเวลสูงสุดแล้ว"}
            </p>
          </div>
        ) : null}

        {/* streak */}
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
          <span className={cn("text-xl", view.streak.current === 0 && "grayscale opacity-60")}>🔥</span>
          <span className="flex-1">
            {view.streak.current > 0 ? (
              <>
                ทำต่อเนื่อง <b>{view.streak.current}</b> สัปดาห์
              </>
            ) : (
              "เริ่มสัปดาห์นี้ด้วยงานแรก แล้วไฟจะติด"
            )}
          </span>
          {!view.streak.activeThisWeek && view.streak.current > 0 && (
            <span className="text-xs text-amber-700">สัปดาห์นี้ยังไม่มีงาน</span>
          )}
        </div>
      </div>

      {/* ภารกิจแรก — หายไปเมื่อครบ */}
      {questsLeft.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">ภารกิจแรกของคุณ</h2>
            <span className="text-xs text-muted-foreground">
              {view.quests.length - questsLeft.length}/{view.quests.length}
            </span>
          </div>
          <ol className="mt-2 space-y-1">
            {view.quests.map((q) => (
              <li key={q.id}>
                {q.done ? (
                  <div className="flex min-h-11 items-center gap-3 px-1 text-sm text-muted-foreground line-through">
                    <Check className="size-5 text-emerald-600" aria-hidden />
                    {q.title}
                  </div>
                ) : (
                  <Link
                    href={q.href}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-1 text-sm hover:bg-secondary"
                  >
                    <span className="size-5 shrink-0 rounded-full border-2 border-muted-foreground/40" aria-hidden />
                    <span className="flex-1">
                      <span className="font-medium">{q.title}</span>
                      <span className="block text-xs text-muted-foreground">{q.why}</span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* ตรา */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">ตราของฉัน</h2>
          <span className="text-xs text-muted-foreground">
            {unlocked.length}/{view.badges.length}
          </span>
        </div>
        <ul className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
          {view.badges.map((b) => (
            <li
              key={b.id}
              title={b.unlocked ? b.title : `${b.title} — ${b.hint}`}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg p-1.5 text-center",
                b.unlocked ? "bg-secondary" : "opacity-45 grayscale"
              )}
            >
              <span className="text-2xl" aria-hidden>
                {b.icon}
              </span>
              <span className="text-[0.7rem] leading-tight">{b.title}</span>
              <span className="sr-only">{b.unlocked ? "ได้แล้ว" : `ยังไม่ได้ — ${b.hint}`}</span>
            </li>
          ))}
        </ul>
        {nextBadge && (
          <p className="mt-2 text-xs text-muted-foreground">
            ตราถัดไป {nextBadge.icon} {nextBadge.title}: {nextBadge.hint}
            {nextBadge.progress > 0 && nextBadge.progress < 1 ? ` (${Math.round(nextBadge.progress * 100)}%)` : ""}
          </p>
        )}
      </div>
    </section>
  );
}

/** พลุกระดาษสั้น ๆ ด้วย CSS ล้วน — ไม่แสดงเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 7) * 0.08,
        color: ["#0F4A35", "#C68A2E", "#34D399", "#60A5FA", "#FBBF24"][i % 5],
        rotate: (i * 53) % 360,
      })),
    []
  );
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0 motion-reduce:hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block h-3 w-2 rounded-sm animate-[skc-confetti_1.8s_ease-in_forwards]"
          style={{
            left: `${p.left}%`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
