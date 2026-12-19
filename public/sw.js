/*
 * Service worker ของ SkillChain — ตั้งใจให้ทำน้อยที่สุด
 *
 * ทำสองอย่าง: (1) ให้เบราว์เซอร์ยอมรับว่าเป็นแอปที่ติดตั้งได้ (2) แสดงหน้า
 * ออฟไลน์เมื่อเปิดหน้าใหม่ตอนไม่มีสัญญาณ เช่นอยู่หน้างานในอาคาร
 *
 * ไม่เก็บหน้าเว็บหรือผล API ไว้ในเครื่อง เพราะเกือบทุกหน้าต้องเข้าระบบ
 * และแสดงข้อมูลเฉพาะคน ถ้าเก็บไว้ คนที่ใช้เครื่องต่อหรือคนที่ออกจากระบบแล้ว
 * อาจเห็นข้อมูลเก่าหรือของคนอื่น ทุกคำขอจึงวิ่งไปที่เซิร์ฟเวอร์ตามปกติ
 *
 * แจ้งเตือนเข้ามือถือ: เซิร์ฟเวอร์ส่ง push แบบไม่มีเนื้อหา (lib/web-push.ts)
 * เครื่องจึงถาม /api/push/latest ด้วย cookie ของคนที่เข้าระบบอยู่ แล้วแสดงข้อความนั้น
 * iPhone บังคับให้แสดงข้อความทุกครั้งที่ได้ push — ถามไม่สำเร็จก็ต้องแสดงข้อความกลาง
 *
 * เปลี่ยน CACHE เมื่อแก้ offline.html หรือไอคอน เพื่อล้างของเก่า
 */
const CACHE = "skillchain-shell-v2";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  // จับเฉพาะการเปิดหน้า (navigation) — ไฟล์อื่นและ API ปล่อยผ่านตามปกติ
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(OFFLINE_URL).then((r) => r || Response.error())
    )
  );
});

self.addEventListener("push", (event) => {
  event.waitUntil(
    fetch("/api/push/latest", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((data) => {
        const n = data && data.notification;
        return self.registration.showNotification(n ? n.title : "SkillChain", {
          body: n ? n.body : "มีการแจ้งเตือนใหม่ แตะเพื่อเปิดดู",
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: n ? n.id : "skillchain",
          lang: "th",
          data: { url: (n && n.link) || "/start" },
        });
      })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // เปิดได้เฉพาะหน้าในเว็บเรา — ลิงก์ที่ชี้ออกนอกโดเมนให้กลับหน้าแอปแทน
  let url = new URL(event.notification.data?.url || "/start", self.location.origin);
  if (url.origin !== self.location.origin) url = new URL("/start", self.location.origin);
  url = url.href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("focus" in w) {
          w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
