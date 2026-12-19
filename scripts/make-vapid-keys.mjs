// สร้างคีย์ VAPID สำหรับแจ้งเตือนเข้ามือถือ (Web Push) แล้วเขียนลง .env.local
//
//   node scripts/make-vapid-keys.mjs           สร้างเฉพาะถ้ายังไม่มี
//   node scripts/make-vapid-keys.mjs --force   สร้างใหม่ทับ (เครื่องที่สมัครไว้ต้องสมัครใหม่)
//
// คีย์ส่วนตัวไม่พิมพ์ออกหน้าจอ ดูค่าจาก .env.local เพื่อนำไปใส่ Vercel
import { generateKeyPairSync } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const file = new URL("../.env.local", import.meta.url);
const env = existsSync(file) ? readFileSync(file, "utf8") : "";
const has = (k) => new RegExp(`^${k}=.+`, "m").test(env);

if (has("VAPID_PRIVATE_KEY") && !process.argv.includes("--force")) {
  console.log("มีคีย์ VAPID ใน .env.local อยู่แล้ว — ไม่สร้างใหม่ (ใช้ --force ถ้าต้องการ)");
  process.exit(0);
}

const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const pub = publicKey.export({ format: "jwk" });
const priv = privateKey.export({ format: "jwk" });
const raw = Buffer.concat([
  Buffer.from([0x04]),
  Buffer.from(pub.x, "base64url"),
  Buffer.from(pub.y, "base64url"),
]).toString("base64url");

const set = {
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: raw,
  VAPID_PRIVATE_KEY: priv.d,
  VAPID_SUBJECT: "https://skillchain-rmutl.vercel.app",
};
let out = env;
for (const [k, v] of Object.entries(set)) {
  out = new RegExp(`^${k}=.*$`, "m").test(out)
    ? out.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${v}`)
    : `${out.replace(/\n?$/, "\n")}${k}=${v}\n`;
}
writeFileSync(file, out);
console.log("เขียน NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT ลง .env.local แล้ว");
console.log("ความยาวคีย์สาธารณะ", Buffer.from(raw, "base64url").length, "ไบต์ (ต้องเป็น 65)");
