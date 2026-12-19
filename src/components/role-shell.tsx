"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { roleNav, activeHref } from "@/lib/role-nav";
import { TrpbBalance } from "@/components/trpb-balance";
import { UserMenu } from "@/components/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { InstallBanner, PushPrompt } from "@/components/pwa";

/**
 * โครงหน้าของทุกบทบาทหลัง login — เมนูข้าง + แถบบน
 *
 * แทน layout ที่ 6 บทบาทเคยคัดลอกกันคนละไฟล์ บนจอกว้าง (lg) เมนูข้างอยู่กับที่
 * บนมือถือเป็น drawer เลื่อนออกจากซ้าย และงานที่ใช้บ่อยอยู่ในแถบล่าง
 * (MobileTabBar) ซึ่งอ่านเมนูจาก role-nav ชุดเดียวกัน
 *
 * แถบบนบนมือถือเหลือแค่ ปุ่มเมนู · ชื่อหน้า · กระดิ่ง · ผู้ใช้ เพราะจอ 375px
 * ใส่ยอด TRPB กับป้ายสิทธิ์เพิ่มแล้วชื่อหน้าถูกบีบจนอ่านไม่ออก ยอด TRPB
 * ย้ายไปอยู่ท้ายเมนูข้างแทน
 */
export function RoleShell({
  role,
  notifications = false,
  headerExtra,
  children,
}: {
  role: string;
  /** แสดงกระดิ่งแจ้งเตือนที่แถบบน */
  notifications?: boolean;
  /** ของเพิ่มที่แถบบน เฉพาะจอ sm ขึ้นไป เช่นป้ายสิทธิ์ของ admin */
  headerExtra?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  // เก็บว่าเปิด drawer ไว้ที่หน้าไหน — พอเปลี่ยนหน้า (รวมกดย้อนกลับ)
  // ค่านี้ไม่ตรงกับ pathname แล้ว drawer จึงปิดเองโดยไม่ต้องใช้ effect
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const setOpen = (v: boolean) => setOpenedAt(v ? pathname : null);
  const nav = roleNav(role);

  // ปิดเมื่อกด Esc · ล็อกการเลื่อนหน้าหลังขณะเปิด
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenedAt(null);
    };
    document.addEventListener("keydown", onKey);
    // กันหน้าหลังเลื่อนตามนิ้วขณะ drawer เปิด
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!nav) return <>{children}</>;

  const current = activeHref(pathname, nav.items);
  const title = nav.items.find((i) => i.href === current)?.label ?? nav.brand;

  return (
    <div className="flex min-h-screen bg-muted">
      {open && (
        <div
          className="fixed inset-0 z-[45] bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] bg-card border-r transition-transform",
          "lg:static lg:z-auto lg:w-64 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="เมนู"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b px-4 py-4">
            <Link href={nav.home} className="font-bold text-foreground">
              {nav.brand}
            </Link>
            <button
              className="lg:hidden -mr-2 p-2"
              onClick={() => setOpen(false)}
              aria-label="ปิดเมนู"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {nav.items.map((item) => {
              const active = item.href === current;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    // สูง 44px ขึ้นไป ตามขนาดเป้ากดขั้นต่ำบนจอสัมผัส
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="size-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t p-3 space-y-2">
            <div className="sm:hidden">
              <TrpbBalance />
            </div>
            <Link
              href="/"
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Globe className="size-3.5" />
              หน้าเว็บโครงการ
            </Link>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b bg-card px-2 py-2 sm:gap-3 sm:px-4 lg:px-6">
          <button
            className="lg:hidden flex size-11 items-center justify-center rounded-lg hover:bg-muted"
            onClick={() => setOpen(true)}
            aria-label="เปิดเมนู"
            aria-expanded={open}
          >
            <Menu className="size-5" />
          </button>
          <h1 className="flex-1 min-w-0 truncate text-base font-semibold text-foreground sm:text-lg">
            {title}
          </h1>
          {headerExtra && <div className="hidden sm:block">{headerExtra}</div>}
          <div className="hidden sm:block">
            <TrpbBalance />
          </div>
          {notifications && <NotificationBell />}
          <UserMenu />
        </header>

        <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
          <InstallBanner />
          <PushPrompt />
          {children}
        </main>
      </div>
    </div>
  );
}
