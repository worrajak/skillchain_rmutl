import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/current-user";
import { roleNav } from "@/lib/role-nav";

/**
 * ทางเข้าเมื่อเปิดจากไอคอนแอปบนหน้าจอโฮม (start_url ใน manifest.ts)
 *
 * เข้าระบบแล้ว (อีเมลหรือ PIN) → หน้าหลักของบทบาทตาม role-nav
 * ยังไม่เข้าระบบ → /quick-login เพราะนักศึกษาส่วนใหญ่เข้าด้วย QR + PIN
 *                 และหน้านั้นมีลิงก์ไปเข้าด้วยอีเมลสำหรับเจ้าหน้าที่
 */
export const dynamic = "force-dynamic";

export default async function StartPage() {
  const me = await getCurrentUser(await createClient());
  redirect(roleNav(me?.role)?.home ?? "/quick-login?next=/start");
}
