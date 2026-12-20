"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { roleNav, activeHref, type NavItem } from "@/lib/role-nav";

/**
 * แถบล่างบนมือถือ — ติดขอบล่างของจอเล็ก ซ่อนบนจอกว้าง (md ขึ้นไป)
 *
 * รายการมาจาก src/lib/role-nav.ts ชุดเดียวกับเมนูข้าง เดิมแถบนี้มีรายการ
 * ของตัวเอง อาจารย์กับผู้บริจาคจึงตกไปใช้ค่า default ที่ชี้ไป /dashboard
 * ซึ่งไม่มีอยู่จริง และปุ่มสแกนของ admin พาไปหน้า Wallets
 *
 * ปุ่มกลางเป็นงานหลักของแต่ละบทบาท: สแกน QR สำหรับนักศึกษา ผู้ว่าจ้าง
 * คณะทำงาน · ประเมินสำหรับอาจารย์ · บริจาคสำหรับผู้บริจาค · งานสำหรับ admin
 */
export function MobileTabBar() {
  const pathname = usePathname() ?? "";
  const [role, setRole] = useState<string | null>(null);

  // role ไม่เปลี่ยนระหว่างใช้งาน — ดึงครั้งเดียว และอัปเดตเมื่อ login/logout
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!user) {
        setRole(null);
        return;
      }
      const { data: profile } = await supabase
        .from("skc_users")
        .select("role")
        .eq("id", user.id)
        .single();
      if (!cancelled) setRole((profile?.role as string) ?? null);
    }

    load();
    // ห้ามคืน promise หรือเรียก supabase ตรง ๆ ใน callback — supabase รอ callback
    // ทั้งที่ยังถือ lock ของ auth อยู่ load() ที่ขอ lock เดียวกันจะค้างทั้งหน้า (deadlock)
    // จึงเลื่อนไปทำหลัง callback จบด้วย setTimeout ตามที่เอกสาร supabase แนะนำ
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setTimeout(load, 0);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  // หน้าที่ไม่ต้องมีแถบ: หน้าแรก · login/สมัคร · ตรวจใบรับรอง · หน้าพิมพ์
  const HIDE_ON = ["/login", "/register", "/verify", "/quick-login", "/j/", "/guides/"];
  if (pathname === "/" || HIDE_ON.some((p) => pathname.startsWith(p))) return null;

  const nav = roleNav(role);
  if (!nav) return null;

  const [l1, l2, r1, r2] = nav.tabs;
  const current = activeHref(pathname, [...nav.tabs, nav.primary]);
  const Primary = nav.primary.icon;
  const primaryActive = current === nav.primary.href;

  return (
    <>
      {/* กันเนื้อหาท้ายหน้าไม่ให้ถูกแถบบัง */}
      <div className="md:hidden h-20" aria-hidden />

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="เมนูหลัก"
      >
        <div className="relative mx-auto grid h-16 max-w-md grid-cols-5 items-stretch">
          <TabLink item={l1} active={current === l1.href} />
          <TabLink item={l2} active={current === l2.href} />

          {/* ปุ่มกลาง ยกขึ้นเหนือแถบ */}
          <div className="relative flex justify-center">
            <Link
              href={nav.primary.href}
              aria-label={nav.primary.label}
              aria-current={primaryActive ? "page" : undefined}
              className={cn(
                "absolute -top-5 flex size-14 items-center justify-center rounded-full",
                "bg-primary text-primary-foreground shadow-lg ring-4 ring-card",
                "transition-transform active:scale-95"
              )}
            >
              <Primary className="size-6" />
            </Link>
            <span
              className={cn(
                "self-end pb-1.5 text-[0.68rem]",
                primaryActive ? "font-semibold text-primary" : "text-muted-foreground"
              )}
            >
              {nav.primary.label}
            </span>
          </div>

          <TabLink item={r1} active={current === r1.href} />
          <TabLink item={r2} active={current === r2.href} />
        </div>
      </nav>
    </>
  );
}

function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-0.5 text-[0.68rem] transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className={cn("size-5", active && "stroke-[2.5]")} />
      <span className={cn("max-w-full truncate px-1", active && "font-semibold")}>
        {item.label}
      </span>
    </Link>
  );
}
