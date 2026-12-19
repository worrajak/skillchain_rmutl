-- เครื่องที่เปิดรับการแจ้งเตือนเข้ามือถือ (Web Push)
-- 2026-12-19
--
-- หนึ่งแถวต่อหนึ่งเบราว์เซอร์/แอปที่ติดตั้งบนเครื่องหนึ่ง (endpoint ไม่ซ้ำ)
-- ผู้ใช้หนึ่งคนมีได้หลายแถวถ้าใช้หลายเครื่อง
--
-- เขียน/อ่านจากเซิร์ฟเวอร์ด้วย service role เท่านั้น (api/push/* และ lib/web-push.ts)
-- เพราะผู้ที่เข้าด้วย PIN ไม่มี auth.uid() ให้ RLS ตรวจ — จึงเปิด RLS ไว้แต่ไม่มี policy
-- ให้ anon/authenticated เลย เบราว์เซอร์อ่านหรือเขียนตารางนี้ตรง ๆ ไม่ได้
--
-- รันใน Supabase SQL Editor ได้ทั้งไฟล์ รันซ้ำได้ (IF NOT EXISTS)

-- user_id ใช้ชนิดเดียวกับ skc_users.id ในฐานจริง (text หรือ uuid) — ไม่เชื่อไฟล์ schema ในรีโป
DO $$
DECLARE id_type text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO id_type
  FROM pg_attribute a
  WHERE a.attrelid = 'public.skc_users'::regclass AND a.attname = 'id';

  EXECUTE format($f$
    CREATE TABLE IF NOT EXISTS public.skc_push_subscriptions (
      id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id         %s NOT NULL REFERENCES public.skc_users(id) ON DELETE CASCADE,
      endpoint        text NOT NULL UNIQUE,
      p256dh          text NOT NULL,
      auth            text NOT NULL,
      user_agent      text,
      failure_count   integer NOT NULL DEFAULT 0,
      last_success_at timestamptz,
      created_at      timestamptz NOT NULL DEFAULT now()
    )$f$, id_type);
END $$;

CREATE INDEX IF NOT EXISTS skc_push_subscriptions_user_id_idx
  ON public.skc_push_subscriptions (user_id);

ALTER TABLE public.skc_push_subscriptions ENABLE ROW LEVEL SECURITY;

-- ตรวจหลังรัน: ต้องได้ 1 แถว rowsecurity = true และไม่มี policy
SELECT tablename, rowsecurity,
       (SELECT count(*) FROM pg_policies p WHERE p.tablename = t.tablename) AS policies
FROM pg_tables t
WHERE schemaname = 'public' AND tablename = 'skc_push_subscriptions';
