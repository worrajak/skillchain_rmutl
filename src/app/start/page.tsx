import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getQuickSession } from "@/lib/quick-auth";
import { roleNav } from "@/lib/role-nav";

/**
 * ทางเข้าเมื่อเปิดจากไอคอนแอปบนหน้าจอโฮม (start_url ใน manifest.ts)
 *
 * เข้าระบบแล้ว → หน้าหลักของบทบาท (ตาม role-nav ชุดเดียวกับเมนู)
 * ยังไม่เข้าระบบ → /quick-login เพราะนักศึกษาส่วนใหญ่เข้าด้วย QR + PIN
 *                 และหน้านั้นมีลิงก์ไปเข้าด้วยอีเมลสำหรับเจ้าหน้าที่
 *
 * รองรับทั้งสองแบบที่ middleware ถือว่าเข้าระบบแล้ว: Supabase Auth และ
 * cookie skc-quick-session ของการเข้าด้วย PIN
 */
export const dynamic = "force-dynamic";

export default async function StartPage() {
  const supabase = await createClient();
  let role: string | null = null;

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from("skc_users")
      .select("role")
      .eq("id", user.id)
      .single();
    role = profile?.role ?? null;
  } else {
    const token = (await cookies()).get("skc-quick-session")?.value;
    if (token) {
      const session = await getQuickSession(supabase, token);
      role = session?.user?.role ?? null;
    }
  }

  const home = roleNav(role)?.home;
  redirect(home ?? "/quick-login?next=/start");
}
