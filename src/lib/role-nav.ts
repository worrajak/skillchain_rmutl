import {
  LayoutDashboard, Briefcase, User, Wallet, GraduationCap, PlusCircle,
  ClipboardCheck, Clock, Award, Users, Heart, FileSearch, TrendingUp,
  UserCheck, Coins, FileText, ShieldCheck, AlertTriangle, FileCheck,
  Star, Shield, BarChart3, ScanLine, Home,
  type LucideIcon,
} from "lucide-react";

/**
 * เมนูของแต่ละบทบาท — แหล่งเดียวที่ทั้งเมนูข้าง (drawer) และแถบล่างบนมือถือใช้
 *
 * เดิม layout ทั้ง 6 บทบาทคัดลอกกันมาคนละไฟล์ และแถบล่างบนมือถือ
 * (mobile-tab-bar) มีรายการของตัวเองอีกชุด สองชุดไม่ตรงกัน อาจารย์กับ
 * ผู้บริจาคจึงตกไปใช้ค่า default ที่ชี้ไป /dashboard ซึ่งไม่มีอยู่จริง และ
 * admin บนมือถือเห็นแค่ Wallets กับ TRPB ไม่มีปุ่มอนุมัติหรือจัดการงาน
 */

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface RoleNav {
  /** ชื่อที่หัวเมนูข้าง */
  brand: string;
  /** หน้าแรกของบทบาท — ต้องตรงกับ routes ใน (auth)/login/page.tsx */
  home: string;
  /** เมนูเต็มในเมนูข้าง */
  items: NavItem[];
  /**
   * แถบล่างบนมือถือ — 4 ช่อง แบ่งซ้าย 2 ขวา 2 รอบปุ่มกลาง
   * เลือกเฉพาะงานที่ทำบ่อยที่สุดของบทบาทนั้น ที่เหลืออยู่ในเมนูข้าง
   */
  tabs: [NavItem, NavItem, NavItem, NavItem];
  /** ปุ่มกลางที่ยกขึ้นเหนือแถบ — งานหลักที่สุดของบทบาท */
  primary: NavItem;
}

const PROFILE: NavItem = { href: "/profile", label: "ฉัน", icon: User };
const SCAN: NavItem = { href: "/scan", label: "สแกน QR", icon: ScanLine };

const STUDENT: RoleNav = {
  brand: "SkillChain นักศึกษา",
  home: "/student/dashboard",
  items: [
    { href: "/student/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
    { href: "/student/jobs", label: "งาน", icon: Briefcase },
    { href: "/student/profile", label: "โปรไฟล์", icon: User },
    { href: "/student/wallet", label: "กระเป๋าเงิน", icon: Wallet },
    { href: "/training", label: "หลักสูตรอบรม", icon: GraduationCap },
  ],
  tabs: [
    { href: "/student/dashboard", label: "หน้าหลัก", icon: Home },
    { href: "/student/jobs", label: "งาน", icon: Briefcase },
    { href: "/wallet", label: "กระเป๋า", icon: Wallet },
    PROFILE,
  ],
  primary: SCAN,
};

const EMPLOYER: RoleNav = {
  brand: "SkillChain ผู้ว่าจ้าง",
  home: "/employer/dashboard",
  items: [
    { href: "/employer/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
    { href: "/employer/jobs/new", label: "ลงงานใหม่", icon: PlusCircle },
    { href: "/employer/jobs", label: "งานของฉัน", icon: Briefcase },
  ],
  tabs: [
    { href: "/employer/dashboard", label: "หน้าหลัก", icon: Home },
    { href: "/employer/jobs", label: "งานของฉัน", icon: Briefcase },
    // ลงงานสำคัญกว่ากระเป๋าเงินสำหรับผู้ว่าจ้าง — กระเป๋าเงินยังอยู่ใน /profile
    { href: "/employer/jobs/new", label: "ลงงาน", icon: PlusCircle },
    PROFILE,
  ],
  primary: SCAN,
};

const TEACHER: RoleNav = {
  brand: "SkillChain อาจารย์",
  home: "/teacher/dashboard",
  items: [
    { href: "/teacher/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
    { href: "/teacher/pending", label: "รอประเมิน", icon: Clock },
    { href: "/teacher/evaluation", label: "ประเมินผลงาน", icon: ClipboardCheck },
    { href: "/teacher/students", label: "ประเมินระดับ นศ.", icon: Award },
    { href: "/employer/jobs/new", label: "สร้างงาน", icon: PlusCircle },
    { href: "/training/manage/new", label: "สร้างหลักสูตร", icon: Users },
    { href: "/training", label: "หลักสูตรอบรม", icon: GraduationCap },
  ],
  tabs: [
    { href: "/teacher/dashboard", label: "หน้าหลัก", icon: Home },
    { href: "/teacher/pending", label: "รอประเมิน", icon: Clock },
    { href: "/teacher/students", label: "นักศึกษา", icon: Award },
    PROFILE,
  ],
  // อาจารย์ไม่ต้องสแกน QR — งานหลักคือการประเมิน
  primary: { href: "/teacher/evaluation", label: "ประเมิน", icon: ClipboardCheck },
};

const PROJECT_STAFF: RoleNav = {
  brand: "คณะทำงานใต้ร่มฯ",
  home: "/project-staff/dashboard",
  items: [
    { href: "/project-staff/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
    { href: "/project-staff/jobs/new", label: "สร้างงานใหม่", icon: PlusCircle },
    { href: "/project-staff/review-jobs", label: "พิจารณางานใหม่", icon: ClipboardCheck },
    { href: "/project-staff/approvals", label: "อนุมัติรับงาน", icon: UserCheck },
    { href: "/project-staff/active-jobs", label: "ติดตามงาน", icon: Briefcase },
    { href: "/project-staff/employers", label: "โควต้าผู้ว่าจ้าง", icon: Users },
    { href: "/project-staff/trpb", label: "จ่าย TRPB", icon: Coins },
    { href: "/training/manage/new", label: "สร้างหลักสูตร", icon: GraduationCap },
    { href: "/project-staff/gov-batches", label: "เอกสารขออนุมัติ (รอบ)", icon: FileText },
    { href: "/project-staff/warranty", label: "ประกันงาน", icon: ShieldCheck },
    { href: "/project-staff/disputes", label: "ข้อพิพาท", icon: AlertTriangle },
    { href: "/project-staff/cancellations", label: "คำขอยกเลิก", icon: FileCheck },
  ],
  tabs: [
    { href: "/project-staff/dashboard", label: "หน้าหลัก", icon: Home },
    { href: "/project-staff/approvals", label: "อนุมัติ", icon: UserCheck },
    { href: "/project-staff/active-jobs", label: "ติดตามงาน", icon: Briefcase },
    PROFILE,
  ],
  primary: SCAN,
};

const DONOR: RoleNav = {
  brand: "SkillChain ผู้บริจาค",
  home: "/donor/dashboard",
  items: [
    { href: "/donor/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
    { href: "/donor/donate", label: "บริจาค", icon: Heart },
    { href: "/donor/audit", label: "ตรวจสอบการใช้เงิน", icon: FileSearch },
    { href: "/donor/impact", label: "ผลกระทบ", icon: TrendingUp },
  ],
  tabs: [
    { href: "/donor/dashboard", label: "หน้าหลัก", icon: Home },
    { href: "/donor/audit", label: "ตรวจสอบ", icon: FileSearch },
    { href: "/donor/impact", label: "ผลกระทบ", icon: TrendingUp },
    PROFILE,
  ],
  primary: { href: "/donor/donate", label: "บริจาค", icon: Heart },
};

const ADMIN: RoleNav = {
  brand: "SkillChain Admin",
  home: "/admin/dashboard",
  items: [
    { href: "/admin/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
    { href: "/admin/approvals", label: "ยืนยันผู้ใช้", icon: UserCheck },
    { href: "/admin/jobs", label: "งาน", icon: Briefcase },
    { href: "/admin/users", label: "ผู้ใช้งาน", icon: Users },
    { href: "/admin/disputes", label: "ข้อพิพาท", icon: AlertTriangle },
    { href: "/admin/credentials", label: "ใบรับรอง", icon: Award },
    { href: "/admin/reviews", label: "การประเมิน", icon: Star },
    { href: "/admin/tier", label: "ระดับนักศึกษา", icon: Shield },
    { href: "/admin/fees", label: "ค่าธรรมเนียม TRPB", icon: Coins },
    { href: "/admin/payments", label: "บริจาค / เติมเงิน", icon: Heart },
    { href: "/admin/trpb", label: "TRPB Pool", icon: Coins },
    { href: "/admin/wallets", label: "Wallets (TRON)", icon: Wallet },
    { href: "/admin/reports", label: "รายงาน", icon: BarChart3 },
  ],
  tabs: [
    { href: "/admin/dashboard", label: "หน้าหลัก", icon: Home },
    { href: "/admin/approvals", label: "ยืนยัน", icon: UserCheck },
    { href: "/admin/users", label: "ผู้ใช้", icon: Users },
    PROFILE,
  ],
  // เดิมปุ่มกลางของ admin พาไป /admin/wallets ทั้งที่ไอคอนเป็นสแกน
  primary: { href: "/admin/jobs", label: "งาน", icon: Briefcase },
};

export function roleNav(role: string | null | undefined): RoleNav | null {
  switch (role) {
    case "student": return STUDENT;
    case "employer": return EMPLOYER;
    case "teacher": return TEACHER;
    case "project_staff":
    case "rmutl_staff": return PROJECT_STAFF;
    case "donor": return DONOR;
    case "admin":
    case "superadmin": return ADMIN;
    default: return null;
  }
}

/**
 * หาเมนูที่ตรงกับหน้าปัจจุบันที่สุด (href ยาวที่สุดที่ขึ้นต้นตรงกัน)
 *
 * เดิมใช้ตัวแรกที่ startsWith ตรง หน้า /employer/jobs/new จึงทำให้
 * ทั้ง "ลงงานใหม่" และ "งานของฉัน" ขึ้นสถานะ active พร้อมกัน
 */
export function activeHref(pathname: string, items: NavItem[]): string | null {
  let best: string | null = null;
  for (const { href } of items) {
    const hit = pathname === href || pathname.startsWith(href + "/");
    if (hit && (!best || href.length > best.length)) best = href;
  }
  return best;
}
