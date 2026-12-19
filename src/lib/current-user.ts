import { cookies } from "next/headers";
import { getQuickSession } from "@/lib/quick-auth";

/**
 * ผู้ใช้ที่เข้าระบบอยู่ในคำขอนี้ — รองรับทั้งสองแบบที่ middleware ยอมรับ
 * Supabase Auth (อีเมล) และ cookie skc-quick-session (QR + PIN)
 *
 * ใช้ใน server component และ route handler เท่านั้น
 */
export async function getCurrentUser(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any
): Promise<{ id: string; role: string | null } | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from("skc_users")
      .select("role")
      .eq("id", user.id)
      .single();
    return { id: user.id, role: profile?.role ?? null };
  }

  const token = (await cookies()).get("skc-quick-session")?.value;
  if (!token) return null;
  const session = await getQuickSession(supabase, token);
  if (!session) return null;
  return { id: session.userId, role: session.user?.role ?? null };
}
