// ตรวจตัวเซ็น VAPID: npx tsx scripts/test-vapid.ts (ต้องโหลด .env.local ก่อน)

import { createPublicKey, verify } from "crypto";
import { vapidJwt, pushConfigured } from "../src/lib/web-push";
const endpoint = "https://fcm.googleapis.com/fcm/send/abc123";
const jwt = vapidJwt(endpoint, 1_800_000_000);
const [h, c, s] = jwt.split(".");
const header = JSON.parse(Buffer.from(h, "base64url").toString());
const claims = JSON.parse(Buffer.from(c, "base64url").toString());
const pub = Buffer.from(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, "base64url");
const key = createPublicKey({ key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33, 65).toString("base64url") }, format: "jwk" });
const ok = verify("sha256", Buffer.from(`${h}.${c}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url"));
console.log("header", header);
console.log("aud", claims.aud, "| exp-iat ชม.", (claims.exp - 1_800_000_000) / 3600, "| sub", claims.sub);
console.log("ลายเซ็นยาว", Buffer.from(s, "base64url").length, "ไบต์ (ต้อง 64)");
console.log("ตรวจลายเซ็นด้วยคีย์สาธารณะ:", ok ? "ผ่าน" : "ไม่ผ่าน");
console.log("pushConfigured (ค่าจาก .env.local):", pushConfigured());
