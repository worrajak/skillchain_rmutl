"use client";

import { RoleShell } from "@/components/role-shell";

// เมนูของบทบาทนี้อยู่ที่ src/lib/role-nav.ts — ใช้ร่วมกับแถบล่างบนมือถือ
export default function ProjectStaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell role="project_staff" notifications>
      {children}
    </RoleShell>
  );
}
