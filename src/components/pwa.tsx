"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";

/**
 * ส่วนที่ทำให้เว็บติดตั้งเป็นแอปได้ — ใช้คู่กับ src/app/manifest.ts และ public/sw.js
 *
 * ServiceWorkerRegister วางที่ root layout เพื่อลงทะเบียนทุกหน้า
 * InstallBanner วางใน RoleShell ให้คนที่เข้าระบบแล้วเห็นบนมือถือ
 */

/** ลงทะเบียน service worker — เฉพาะ production เพราะ dev ไม่ต้องการ cache */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // ลงทะเบียนไม่ได้ (เช่นเบราว์เซอร์โหมดส่วนตัว) เว็บยังใช้ได้ตามปกติ
      });
  }, []);
  return null;
}

/** Chrome/Edge บน Android ส่ง event นี้เมื่อเว็บติดตั้งได้ — Safari ไม่มี */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "skc-install-dismissed";
const noopSubscribe = () => () => {};

function readDismissed(): string {
  try {
    return localStorage.getItem(DISMISS_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * แถบชวนติดตั้งแอปบนมือถือ
 *
 * Android: ปุ่ม "ติดตั้ง" เรียกกล่องติดตั้งของเบราว์เซอร์
 * iPhone/iPad: ไม่มีปุ่มติดตั้งให้เรียก จึงบอกวิธีกดแชร์ → เพิ่มไปยังหน้าจอโฮม
 * ซ่อนเมื่อเปิดจากไอคอนแอปอยู่แล้ว หรือเคยกดปิดแถบนี้
 *
 * อ่านสถานะเครื่องด้วย useSyncExternalStore แทน setState ใน effect —
 * ฝั่งเซิร์ฟเวอร์ถือว่าซ่อนไว้ก่อน หน้าจึงไม่กระพริบตอน hydrate
 */
export function InstallBanner() {
  const standalone = useSyncExternalStore(
    noopSubscribe,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    () => true
  );
  const ios = useSyncExternalStore(
    noopSubscribe,
    () =>
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    () => false
  );
  const dismissedStored = useSyncExternalStore(noopSubscribe, readDismissed, () => "1");
  const [dismissed, setDismissed] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || dismissed || dismissedStored) return null;
  if (!ios && !installEvent) return null;

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // เก็บไม่ได้ก็แค่แสดงอีกครั้งรอบหน้า
    }
  }

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    setInstallEvent(null);
    if (outcome === "accepted") dismiss();
  }

  return (
    <div
      role="region"
      aria-label="ติดตั้งแอป"
      className="md:hidden mb-3 flex items-start gap-3 rounded-lg border border-[var(--brand-brass)]/40 bg-accent p-3 text-accent-foreground"
    >
      <img src="/icons/icon-192.png" alt="" className="size-10 shrink-0 rounded-lg" />
      <div className="flex-1 min-w-0 text-[0.85rem] leading-relaxed">
        <p className="font-semibold">ติดตั้ง SkillChain ไว้บนหน้าจอโฮม</p>
        {ios ? (
          <p>
            กดปุ่ม <Share className="inline size-4 -mt-1" aria-label="แชร์" /> ด้านล่างของ Safari
            แล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม</strong>
          </p>
        ) : (
          <button
            type="button"
            onClick={install}
            className="mt-1.5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
          >
            <Download className="size-4" />
            ติดตั้งแอป
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="ปิด"
        className="-mr-1 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
