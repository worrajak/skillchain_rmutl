import type { MetadataRoute } from "next";

/**
 * Web app manifest — ทำให้ติดตั้งเว็บเป็นแอปบนหน้าจอโฮมได้ทั้ง iPhone และ Android
 *
 * start_url ชี้ /start ไม่ใช่ / เพราะหน้าแรกเป็นหน้าสาธารณะของโครงการ
 * คนที่เปิดจากไอคอนแอปต้องการเข้าหน้าหลักของบทบาทตัวเองทันที
 * (/start ส่งต่อตามบทบาท หรือไป /login ถ้ายังไม่ได้เข้าระบบ)
 *
 * สีต้องตรงกับ --primary / --background ใน globals.css และไอคอนสร้างจาก
 * scripts/make-pwa-icons.py
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/start",
    name: "SkillChain มทร.ล้านนา",
    short_name: "SkillChain",
    description: "ระบบจ้างช่างนักศึกษา มทร.ล้านนา — รับงาน ส่งงาน ประเมิน และใบรับรองทักษะ",
    lang: "th",
    start_url: "/start",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F5F0",
    theme_color: "#0F4A35",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "งานของฉัน", url: "/student/jobs", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "สแกน QR", url: "/scan", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
