import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/current-user";
import { pushConfigured } from "@/lib/web-push";

/**
 * POST   /api/push/subscribe  { endpoint, keys: { p256dh, auth } }  — เครื่องนี้เปิดรับแจ้งเตือน
 * DELETE /api/push/subscribe  { endpoint }                          — เครื่องนี้เลิกรับ
 *
 * เขียนด้วย service role หลังยืนยันตัวผู้ใช้ฝั่ง server แล้ว เพราะผู้ที่เข้าด้วย PIN
 * ไม่มี auth.uid() ให้ RLS ตรวจ — ตารางนี้จึงไม่เปิด policy ให้ anon/authenticated เลย
 */
export const dynamic = "force-dynamic";

function db() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

function isPushEndpoint(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 1000) return false;
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!pushConfigured()) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าการแจ้งเตือนบนเซิร์ฟเวอร์" }, { status: 503 });
  }
  const me = await getCurrentUser(await createClient());
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (!isPushEndpoint(endpoint) || typeof p256dh !== "string" || typeof auth !== "string") {
    return NextResponse.json({ error: "ข้อมูลการสมัครรับแจ้งเตือนไม่ถูกต้อง" }, { status: 400 });
  }

  // endpoint เดียวกันอาจเคยเป็นของคนอื่นบนเครื่องเดียวกัน — ผูกกับคนที่เข้าระบบอยู่ตอนนี้
  const { error } = await db()
    .from("skc_push_subscriptions")
    .upsert(
      {
        user_id: me.id,
        endpoint,
        p256dh,
        auth,
        user_agent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
        failure_count: 0,
      },
      { onConflict: "endpoint" }
    );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const me = await getCurrentUser(await createClient());
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!isPushEndpoint(body?.endpoint)) {
    return NextResponse.json({ error: "ไม่มี endpoint" }, { status: 400 });
  }
  if (!pushConfigured()) return NextResponse.json({ ok: true });
  await db()
    .from("skc_push_subscriptions")
    .delete()
    .eq("endpoint", body.endpoint)
    .eq("user_id", me.id);
  return NextResponse.json({ ok: true });
}
