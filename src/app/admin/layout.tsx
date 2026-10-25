"use client";

import { RoleShell } from "@/components/role-shell";
import PermissionsBadge from "@/components/permissions-badge";

// เมนูของบทบาทนี้อยู่ที่ src/lib/role-nav.ts — ใช้ร่วมกับแถบล่างบนมือถือ
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell role="admin" notifications headerExtra={<PermissionsBadge />}>
      {children}
    </RoleShell>
  );
}
