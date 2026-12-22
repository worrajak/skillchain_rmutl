/**
 * แรงจูงใจแบบเกมสำหรับนักศึกษา — คำนวณล้วน ไม่แตะฐานข้อมูล
 *
 * แนวคิดจากแอป habit tracker ที่ผสมเกม RPG: งานจริงคือภารกิจ ทำสำเร็จแล้ว
 * เลเวลขึ้น ทำต่อเนื่องได้รางวัล และครั้งแรกให้ "ลงมือทำ" แทนอ่านคำอธิบาย
 *
 * ทุกอย่างคิดจากข้อมูลที่มีอยู่แล้ว (งานที่เสร็จ การเข้าร่วมกิจกรรม คะแนนรีวิว
 * ใบรับรอง แต้มทักษะ) จึงไม่ต้องมีตารางใหม่ และย้อนคิดใหม่ได้เสมอ
 *
 * งานช่างไม่ได้เกิดทุกวัน streak จึงนับเป็น "สัปดาห์" ไม่ใช่วัน
 */

export interface QuestInput {
  now: Date;
  /** วันที่งานเสร็จ (updated_at ของงาน COMPLETED/CLOSED/IN_WARRANTY) */
  completedAt: string[];
  /** วันที่เข้าร่วมกิจกรรม (attended_at หรือ checked_in_at) */
  attendedAt: string[];
  /** จำนวนครั้งที่ขอรับงาน (skc_job_assignment_requests) */
  requestCount: number;
  /** คะแนนรวมจาก skc_student_rating_summary (0–5) และจำนวนรีวิว */
  ratingScore: number | null;
  reviewCount: number;
  /** เลขระดับใบรับรองสูงสุดที่ใช้งานอยู่ (1–5) */
  credentialNum: number;
  hasAvatar: boolean;
  hasStudentCard: boolean;
}

// ---------------------------------------------------------------------------
// Streak รายสัปดาห์ (สัปดาห์เริ่มวันจันทร์ ตามเวลาไทย)
// ---------------------------------------------------------------------------

const BKK_OFFSET_MS = 7 * 3600 * 1000;
const WEEK_MS = 7 * 24 * 3600 * 1000;
// 5 ม.ค. 1970 เป็นวันจันทร์ — ใช้เป็นจุดอ้างอิงนับเลขสัปดาห์
const MONDAY_EPOCH_MS = 4 * 24 * 3600 * 1000;

export function weekIndex(d: Date): number {
  return Math.floor((d.getTime() + BKK_OFFSET_MS - MONDAY_EPOCH_MS) / WEEK_MS);
}

/**
 * จำนวนสัปดาห์ติดกันที่มีกิจกรรม นับย้อนจากสัปดาห์นี้
 * สัปดาห์นี้ยังไม่มีอะไรก็ยังไม่นับว่าขาด (เริ่มนับจากสัปดาห์ที่แล้ว)
 */
export function weeklyStreak(dates: string[], now: Date): { current: number; best: number; activeThisWeek: boolean } {
  const weeks = new Set(
    dates.map((s) => new Date(s)).filter((d) => !Number.isNaN(d.getTime())).map(weekIndex)
  );
  const thisWeek = weekIndex(now);
  const activeThisWeek = weeks.has(thisWeek);

  let current = 0;
  for (let w = activeThisWeek ? thisWeek : thisWeek - 1; weeks.has(w); w--) current++;

  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const w of [...weeks].sort((a, b) => a - b)) {
    run = prev !== null && w === prev + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = w;
  }
  return { current, best, activeThisWeek };
}

// ---------------------------------------------------------------------------
// ตราความสำเร็จ
// ---------------------------------------------------------------------------

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  hint: string;
  unlocked: boolean;
  /** ความคืบหน้า 0–1 สำหรับตราที่ยังไม่ได้ */
  progress: number;
}

const ratio = (have: number, need: number) => Math.max(0, Math.min(1, have / need));

export function achievements(input: QuestInput): Achievement[] {
  const jobs = input.completedAt.length;
  const events = input.attendedAt.length;
  const streak = weeklyStreak([...input.completedAt, ...input.attendedAt], input.now);
  const goodRating = input.reviewCount > 0 && (input.ratingScore ?? 0) >= 4.5;

  type Rule = Pick<Achievement, "id" | "icon" | "title" | "hint"> & { have: number; need: number };
  const list: Rule[] = [
    { id: "first-job", icon: "🔧", title: "งานแรกสำเร็จ", hint: "ทำงานแรกให้เสร็จ", have: jobs, need: 1 },
    { id: "five-jobs", icon: "🧰", title: "มือขึ้นแล้ว", hint: "ทำงานเสร็จ 5 งาน", have: jobs, need: 5 },
    { id: "twenty-jobs", icon: "🏗️", title: "ช่างประจำ", hint: "ทำงานเสร็จ 20 งาน", have: jobs, need: 20 },
    { id: "first-event", icon: "🤝", title: "ร่วมกิจกรรมแรก", hint: "เข้าร่วมกิจกรรมจิตอาสา/ฝึกอบรม 1 ครั้ง", have: events, need: 1 },
    { id: "streak-4", icon: "🔥", title: "ต่อเนื่อง 4 สัปดาห์", hint: "มีงานหรือกิจกรรมทุกสัปดาห์ 4 สัปดาห์ติด", have: streak.best, need: 4 },
    { id: "five-star", icon: "⭐", title: "ลูกค้าประทับใจ", hint: "คะแนนรีวิวเฉลี่ย 4.5 ขึ้นไป", have: goodRating ? 1 : 0, need: 1 },
    { id: "cred-3", icon: "🎓", title: "อาจารย์รับรอง", hint: "ได้ใบรับรองขั้น 3", have: input.credentialNum, need: 3 },
  ];

  return list.map(({ have, need, ...a }) => ({
    ...a,
    unlocked: have >= need,
    progress: ratio(have, need),
  }));
}

// ---------------------------------------------------------------------------
// ภารกิจแรก — ให้ผู้ใช้ใหม่ลงมือทำทีละขั้นแทนการอ่านคู่มือ
// ---------------------------------------------------------------------------

export interface Quest {
  id: string;
  title: string;
  why: string;
  href: string;
  done: boolean;
}

export function firstQuests(input: QuestInput): Quest[] {
  return [
    {
      id: "avatar",
      title: "ใส่รูปโปรไฟล์",
      why: "ผู้ว่าจ้างเห็นหน้าคุณก่อนตัดสินใจ",
      href: "/student/profile",
      done: input.hasAvatar,
    },
    {
      id: "student-card",
      title: "กรอกรหัสนักศึกษา",
      why: "ใช้ยืนยันตัวตนตอนออกใบรับรอง",
      href: "/student/profile",
      done: input.hasStudentCard,
    },
    {
      id: "request",
      title: "ขอรับงานแรก",
      why: "เลือกงานที่เปิดรับแล้วกดขอรับงาน",
      href: "/student/jobs",
      done: input.requestCount > 0 || input.completedAt.length > 0,
    },
    {
      id: "finish",
      title: "ทำงานแรกให้เสร็จ",
      why: "ได้แต้มทักษะและเลเวลแรก",
      href: "/student/jobs",
      done: input.completedAt.length > 0,
    },
  ];
}

// ---------------------------------------------------------------------------
// คำทักทายตามช่วงเวลา (เวลาไทย)
// ---------------------------------------------------------------------------

export function greeting(now: Date): { text: string; icon: string } {
  const h = new Date(now.getTime() + BKK_OFFSET_MS).getUTCHours();
  if (h >= 5 && h < 12) return { text: "อรุณสวัสดิ์", icon: "☀️" };
  if (h >= 12 && h < 17) return { text: "สวัสดีตอนบ่าย", icon: "🛠️" };
  if (h >= 17 && h < 21) return { text: "สวัสดีตอนเย็น", icon: "🌇" };
  return { text: "ดึกแล้วนะ พักบ้าง", icon: "🌙" };
}

/** ตราที่เพิ่งได้ — เทียบกับรายการที่เคยฉลองไปแล้ว */
export function newlyUnlocked(list: Achievement[], seen: string[]): Achievement[] {
  const s = new Set(seen);
  return list.filter((a) => a.unlocked && !s.has(a.id));
}
