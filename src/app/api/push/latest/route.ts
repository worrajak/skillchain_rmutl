import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/current-user";

/**
 * GET /api/push/latest — service worker ถามเมื่อได้ push แบบไม่มีเนื้อหา
 *
 * คืนการแจ้งเตือนที่ยังไม่อ่านล่าสุดของคนที่เข้าระบบอยู่บนเครื่องนั้น
 * ข้อความจริงจึงมาจากเซิร์ฟเวอร์เราโดยตรง ไม่ผ่านบริการ push ของ Google/Apple
 *
 * อ่านด้วย service role หลังยืนยันตัวแล้ว เพราะผู้ที่เข้าด้วย PIN ไม่มี auth.uid()
 * และกรองด้วย user_id ของคนนั้นเสมอ
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const me = await getCurrentUser(supabase);
  if (!me) return NextResponse.json({ notification: null }, { status: 401 });

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ notification: null });
  }
  const db = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
  const { data } = await db
    .from("skc_notifications")
    .select("id, title, body, link, created_at")
    .eq("user_id", me.id)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return NextResponse.json(
    { notification: data ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
