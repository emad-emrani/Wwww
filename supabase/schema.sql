-- =====================================================================
-- RAHATBUS 3D (حافلات رهط) - Supabase Cloud Schema, Auth & Storage Policies
-- انسخ هذا الملف بالكامل وشغّله مرة واحدة في Supabase -> SQL Editor
-- =====================================================================

-- 1) جدول الإعدادات العامة للعبة (الحافلات، العوائق، النقاط، إعدادات AdMob، مجسمات .glb)
CREATE TABLE IF NOT EXISTS public.rahatbus_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  config JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2) جدول اللاعبين، النقاط، العملات، الهيبة (Prestige)، ولوحة المتصدرين
CREATE TABLE IF NOT EXISTS public.rahatbus_players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'سائق رهط',
  provider TEXT NOT NULL DEFAULT 'guest',
  coins INTEGER NOT NULL DEFAULT 120,
  high_score INTEGER NOT NULL DEFAULT 0,
  prestige_level INTEGER NOT NULL DEFAULT 1,
  selected_bus_id TEXT NOT NULL DEFAULT 'bus-rahat-1',
  unlocked_bus_ids JSONB NOT NULL DEFAULT '["bus-rahat-1"]'::jsonb,
  total_runs INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rahatbus_players_highscore
  ON public.rahatbus_players (high_score DESC);

-- 3) تفعيل Row Level Security مع سياسات القراءة والمزامنة للتطبيق ولوحة التحكم
ALTER TABLE public.rahatbus_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rahatbus_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read rahatbus_settings" ON public.rahatbus_settings;
CREATE POLICY "Public read rahatbus_settings"
  ON public.rahatbus_settings FOR SELECT
  USING (true);

-- ملاحظة أمنية: إذا أنشأت حساب مشرف في Supabase Authentication -> Users،
-- يمكنك تغيير USING (true) أدناه إلى USING (auth.role() = 'authenticated') لقفل التعديل على حسابك فقط.
DROP POLICY IF EXISTS "Admin upsert rahatbus_settings" ON public.rahatbus_settings;
CREATE POLICY "Admin upsert rahatbus_settings"
  ON public.rahatbus_settings FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public read rahatbus_players" ON public.rahatbus_players;
CREATE POLICY "Public read rahatbus_players"
  ON public.rahatbus_players FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Players upsert own profile" ON public.rahatbus_players;
CREATE POLICY "Players upsert own profile"
  ON public.rahatbus_players FOR ALL
  USING (true)
  WITH CHECK (true);

-- 4) إنشاء حاوية التخزين السحابي لمجسمات ثلاثية الأبعاد (rahatbus-models) لرفع ملفات .glb من /admin
INSERT INTO storage.buckets (id, name, public)
VALUES ('rahatbus-models', 'rahatbus-models', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read rahatbus-models" ON storage.objects;
CREATE POLICY "Public read rahatbus-models"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'rahatbus-models');

DROP POLICY IF EXISTS "Public upload rahatbus-models" ON storage.objects;
CREATE POLICY "Public upload rahatbus-models"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'rahatbus-models');

DROP POLICY IF EXISTS "Public update rahatbus-models" ON storage.objects;
CREATE POLICY "Public update rahatbus-models"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'rahatbus-models');
