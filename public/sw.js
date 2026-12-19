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
 * เปลี่ยน CACHE เมื่อแก้ offline.html หรือไอคอน เพื่อล้างของเก่า
 */
const CACHE = "skillchain-shell-v1";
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
