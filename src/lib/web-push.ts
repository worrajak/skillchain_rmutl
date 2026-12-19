import { createPrivateKey, sign as cryptoSign } from "crypto";
import { createClient } from "@supabase/supabase-js";

/**
 * ส่งการแจ้งเตือนเข้ามือถือ (Web Push) โดยไม่ใช้แพ็กเกจภายนอก
 *
 * ส่งแบบ "ไม่มีเนื้อหา" (payload ว่าง) ซึ่งมาตรฐาน RFC 8030 อนุญาต และไม่ต้อง
 * เข้ารหัสเนื้อหาตาม RFC 8291 — มีแค่ลายเซ็น VAPID (RFC 8292) แบบ ES256
 * เมื่อเครื่องได้รับ service worker จะถาม /api/push/latest เองว่าข้อความ
 * ล่าสุดคืออะไร ข้อความจริงจึงไม่ผ่านบริการ push ของ Google/Apple เลย
 *
 * ต้องตั้งค่า env สามตัว (สร้างด้วย scripts/make-vapid-keys.mjs):
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY  base64url ของจุดสาธารณะ P-256 แบบไม่บีบอัด (65 ไบต์)
 *   VAPID_PRIVATE_KEY             base64url ของค่า d (32 ไบต์) — ห้ามเผยแพร่
 *   VAPID_SUBJECT                 URL ของเว็บ หรือ mailto: สำหรับให้บริการ push ติดต่อ
 * และ SUPABASE_SERVICE_ROLE_KEY เพื่ออ่าน subscription ของผู้รับ
 * ขาดตัวใดตัวหนึ่ง ฟังก์ชันนี้จะไม่ส่งและไม่ throw — ระบบอื่นทำงานต่อได้
 */

const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT ?? process.env.NEXT_PUBLIC_APP_URL;

export function pushConfigured(): boolean {
  return Boolean(
    PUBLIC && PRIVATE && SUBJECT &&
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

const b64url = (buf: Buffer) => buf.toString("base64url");

/** คีย์ส่วนตัวในรูป KeyObject จากค่า raw base64url (สาธารณะ 65 ไบต์ + d 32 ไบต์) */
function privateKeyObject() {
  const pub = Buffer.from(PUBLIC!, "base64url");
  return createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      x: b64url(pub.subarray(1, 33)),
      y: b64url(pub.subarray(33, 65)),
      d: PRIVATE!,
    },
    format: "jwk",
  });
}

/** JWT ของ VAPID — aud คือ origin ของบริการ push อายุ 12 ชั่วโมง */
export function vapidJwt(endpoint: string, nowSec = Math.floor(Date.now() / 1000)): string {
  const header = b64url(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64url(
    Buffer.from(
      JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSec + 12 * 3600, sub: SUBJECT })
    )
  );
  const data = `${header}.${claims}`;
  // ES256 ใน JWT ต้องเป็นลายเซ็นแบบ r||s 64 ไบต์ ไม่ใช่ DER
  const sig = cryptoSign("sha256", Buffer.from(data), {
    key: privateKeyObject(),
    dsaEncoding: "ieee-p1363",
  });
  return `${data}.${b64url(sig)}`;
}

function serviceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

/**
 * ส่งแจ้งเตือนเข้ามือถือทุกเครื่องที่ผู้ใช้เหล่านี้เปิดรับไว้ — best-effort
 * เครื่องที่บริการ push ตอบ 404/410 (ยกเลิกแล้ว) จะถูกลบออกจากตาราง
 */
export async function sendPushToUsers(userIds: string[]): Promise<void> {
  if (!pushConfigured() || userIds.length === 0) return;
  try {
    const db = serviceClient();
    const { data: subs } = await db
      .from("skc_push_subscriptions")
      .select("id, endpoint")
      .in("user_id", [...new Set(userIds)]);
    if (!subs?.length) return;

    await Promise.all(
      subs.map(async (s: { id: string; endpoint: string }) => {
        try {
          const res = await fetch(s.endpoint, {
            method: "POST",
            headers: {
              TTL: "86400",
              Urgency: "normal",
              Authorization: `vapid t=${vapidJwt(s.endpoint)}, k=${PUBLIC}`,
              "Content-Length": "0",
            },
          });
          if (res.status === 404 || res.status === 410) {
            await db.from("skc_push_subscriptions").delete().eq("id", s.id);
          } else if (res.ok) {
            await db
              .from("skc_push_subscriptions")
              .update({ last_success_at: new Date().toISOString(), failure_count: 0 })
              .eq("id", s.id);
          } else {
            console.warn(`[web-push] ${res.status} จาก ${new URL(s.endpoint).host}`);
          }
        } catch (e) {
          console.warn("[web-push] ส่งไม่สำเร็จ", e instanceof Error ? e.message : e);
        }
      })
    );
  } catch (e) {
    console.warn("[web-push] อ่าน subscription ไม่ได้", e instanceof Error ? e.message : e);
  }
}
