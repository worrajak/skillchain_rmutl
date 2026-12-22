// ตรวจ lib/quests.ts: npx tsx scripts/test-quests.ts
import { weeklyStreak, achievements, firstQuests, greeting, newlyUnlocked, weekIndex, type QuestInput } from "../src/lib/quests";

let fail = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` — got ${JSON.stringify(got)} want ${JSON.stringify(want)}`}`);
};

// อังคาร 22 ธ.ค. 2026 10:00 เวลาไทย
const now = new Date("2026-12-22T03:00:00Z");
// จันทร์ 00:30 ไทย = อาทิตย์ 17:30 UTC ต้องเป็นสัปดาห์ใหม่ตามเวลาไทย
eq("สัปดาห์ตัดที่วันจันทร์เวลาไทย", weekIndex(new Date("2026-12-20T17:30:00Z")) - weekIndex(new Date("2026-12-20T16:30:00Z")), 1);

const wk = (weeksAgo: number) => new Date(now.getTime() - weeksAgo * 7 * 864e5).toISOString();
eq("ไม่มีข้อมูล", weeklyStreak([], now), { current: 0, best: 0, activeThisWeek: false });
eq("สัปดาห์นี้ + 2 สัปดาห์ก่อน ติดกัน", weeklyStreak([wk(0), wk(1), wk(2)], now), { current: 3, best: 3, activeThisWeek: true });
eq("สัปดาห์นี้ยังว่าง ไม่ตัด streak", weeklyStreak([wk(1), wk(2)], now), { current: 2, best: 2, activeThisWeek: false });
eq("ขาดไปสองสัปดาห์ = 0 แต่ best ยังจำ", weeklyStreak([wk(2), wk(3), wk(4), wk(5)], now), { current: 0, best: 4, activeThisWeek: false });
eq("งานซ้ำในสัปดาห์เดียวนับครั้งเดียว", weeklyStreak([wk(0), wk(0), wk(0)], now).current, 1);
eq("วันที่เสียถูกข้าม", weeklyStreak(["not-a-date", wk(0)], now).current, 1);

const base: QuestInput = { now, completedAt: [], attendedAt: [], requestCount: 0, ratingScore: null, reviewCount: 0, credentialNum: 1, hasAvatar: false, hasStudentCard: false };
eq("คนใหม่ไม่มีตรา", achievements(base).filter((a) => a.unlocked).length, 0);
eq("คนใหม่ภารกิจค้าง 4", firstQuests(base).filter((q) => !q.done).length, 4);

const vet: QuestInput = { ...base, completedAt: [wk(0), wk(1), wk(2), wk(3), wk(8)], attendedAt: [wk(5)], requestCount: 6, ratingScore: 4.6, reviewCount: 3, credentialNum: 3, hasAvatar: true, hasStudentCard: true };
eq("ช่างมีประสบการณ์ได้ตรา", achievements(vet).filter((a) => a.unlocked).map((a) => a.id), ["first-job", "five-jobs", "first-event", "streak-4", "five-star", "cred-3"]);
eq("ความคืบหน้า 20 งาน", achievements(vet).find((a) => a.id === "twenty-jobs")?.progress, 0.25);
eq("ภารกิจครบ", firstQuests(vet).every((q) => q.done), true);
eq("คะแนนดีแต่ไม่มีรีวิว ไม่ได้ตรา", achievements({ ...base, ratingScore: 5, reviewCount: 0 }).find((a) => a.id === "five-star")?.unlocked, false);
eq("ขอรับงานแล้ว ภารกิจขอรับงานผ่าน", firstQuests({ ...base, requestCount: 1 }).find((q) => q.id === "request")?.done, true);

eq("10 โมงเช้าไทย", greeting(now).text, "อรุณสวัสดิ์");
eq("ทุ่มครึ่งไทย", greeting(new Date("2026-12-22T12:30:00Z")).text, "สวัสดีตอนเย็น");
eq("ตีสองไทย", greeting(new Date("2026-12-21T19:00:00Z")).icon, "🌙");

eq("ตราใหม่เทียบที่เคยฉลอง", newlyUnlocked(achievements(vet), ["init", "first-job", "five-jobs"]).map((a) => a.id), ["first-event", "streak-4", "five-star", "cred-3"]);

console.log(fail ? `\n${fail} FAIL` : "\nทั้งหมดผ่าน");
process.exit(fail ? 1 : 0);
