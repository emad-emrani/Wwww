import React, { useState, useEffect } from 'react';
import { BusConfig, CloudAnalyticsSummary, GameSettings, Lang, PlayerProfile, SupabaseCloudConfig } from '../types';
import { translations } from '../i18n';
import {
  fetchCloudAnalytics,
  fetchCloudSettings,
  isCloudConfigured,
  loadCloudConfig,
  pushCloudSettings,
  saveCloudConfig,
  signOutAdmin,
  simplePinHash,
  uploadGlbToSupabase
} from '../supabaseClient';
import {
  Bus,
  ShieldAlert,
  Sparkles,
  BarChart3,
  Tv,
  ArrowRight,
  Upload,
  Trash2,
  Plus,
  Cloud,
  CheckCircle2,
  Copy,
  RefreshCw,
  Lock,
  KeyRound,
  EyeOff
} from 'lucide-react';

const SUPABASE_SQL_SNIPPET = `CREATE TABLE IF NOT EXISTS public.rahatbus_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  config JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

ALTER TABLE public.rahatbus_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rahatbus_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public all settings" ON public.rahatbus_settings;
CREATE POLICY "Public all settings" ON public.rahatbus_settings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public all players" ON public.rahatbus_players;
CREATE POLICY "Public all players" ON public.rahatbus_players FOR ALL USING (true) WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('rahatbus-models', 'rahatbus-models', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read models" ON storage.objects;
CREATE POLICY "Public read models" ON storage.objects FOR SELECT USING (bucket_id = 'rahatbus-models');

DROP POLICY IF EXISTS "Public upload models" ON storage.objects;
CREATE POLICY "Public upload models" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'rahatbus-models');`;

interface AdminDashboardProps {
  settings: GameSettings;
  player: PlayerProfile;
  lang: Lang;
  onSaveSettings: (next: GameSettings) => void;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  settings,
  player,
  lang,
  onSaveSettings,
  onClose
}) => {
  const [tab, setTab] = useState<'buses' | 'obstacles' | 'analytics' | 'points' | 'ads' | 'cloud'>('buses');
  const [draft, setDraft] = useState<GameSettings>(settings);
  const [cloudCfg, setCloudCfg] = useState<SupabaseCloudConfig>(() => loadCloudConfig());
  const [cloudStatus, setCloudStatus] = useState<string>('');
  const [uploadingLabel, setUploadingLabel] = useState<string>('');
  const [cloudSummary, setCloudSummary] = useState<CloudAnalyticsSummary | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [newPin, setNewPin] = useState('');

  const t = translations[lang];
  const cloudReady = isCloudConfigured();

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (tab === 'analytics' && isCloudConfigured()) {
      fetchCloudAnalytics().then((res) => {
        if (res) setCloudSummary(res);
      });
    }
  }, [tab]);

  const commit = async (updated: GameSettings) => {
    setDraft(updated);
    onSaveSettings(updated);
    if (isCloudConfigured()) {
      const res = await pushCloudSettings(updated);
      setCloudStatus(res.ok ? 'تم الحفظ والمزامنة مع Supabase بنجاح ✓' : `تنبيه سحابي: ${res.error}`);
    }
  };

  const handleGlbFile = async (file: File, category: string, onUrl: (url: string) => void) => {
    setUploadingLabel(`جارٍ رفع ${file.name}...`);
    const result = await uploadGlbToSupabase(file, category);
    setUploadingLabel('');
    if (result.error) {
      setCloudStatus(result.error);
    } else if (result.isCloud) {
      setCloudStatus(`تم رفع المجسم سحابياً إلى Supabase Storage ✓`);
    }
    onUrl(result.url);
  };

  const addNewBus = () => {
    const id = `bus-custom-${Date.now()}`;
    const newBus: BusConfig = {
      id,
      nameAr: 'حافلة رهط جديدة',
      nameHe: 'אוטובוס רהט חדש',
      nameEn: 'New Rahat Bus',
      lineNumber: '12',
      color: '#FACC15',
      speed: 28,
      nitroBoost: 1.8,
      price: 150,
      glbUrl: '/models/bus.glb',
      enabled: true
    };
    commit({ ...draft, buses: [...draft.buses, newBus] });
  };

  const handleSaveCloudConfig = async () => {
    saveCloudConfig(cloudCfg);
    if (!isCloudConfigured()) {
      setCloudStatus('تم حفظ الوضع المحلي (أدخل رابط ومفتاح Supabase لتفعيل المزامنة السحابية).');
      return;
    }
    setCloudStatus('جارٍ فحص الاتصال بـ Supabase...');
    const remote = await fetchCloudSettings();
    if (remote) {
      setDraft(remote);
      onSaveSettings(remote);
      setCloudStatus('تم الاتصال واستيراد إعدادات اللعبة السحابية من Supabase ✓');
    } else {
      const pushed = await pushCloudSettings(draft);
      setCloudStatus(
        pushed.ok
          ? 'تم الاتصال بـ Supabase ورفع إعدادات اللعبة الحالية كإعداد افتراضي ✓'
          : `فشل الاتصال أو الجداول غير منشأة بعد (${pushed.error}) — انسخ كود SQL أدناه وشغّله في Supabase.`
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-950 text-white overflow-y-auto">
      <header className="sticky top-0 z-20 bg-gray-900/95 backdrop-blur border-b border-yellow-400/30 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${cloudReady ? 'bg-emerald-400' : 'bg-yellow-400'} animate-pulse`} />
          <div>
            <h1 className="font-black text-base sm:text-lg text-yellow-400">لوحة تحكم حافلات رهط (/admin)</h1>
            <p className="text-[10px] text-gray-400">
              {cloudReady ? 'متصل سحابياً بـ Supabase (تزامن مباشر)' : 'وضع التخزين المحلي (اربط Supabase من تبويب السحابة)'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              await signOutAdmin();
              onClose();
            }}
            className="flex items-center gap-1 bg-red-500/20 border border-red-500/40 text-red-300 font-bold px-3 py-1.5 rounded-xl text-xs"
            title="قفل لوحة التحكم وتسجيل الخروج"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>قفل</span>
          </button>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 bg-yellow-400 text-gray-950 font-bold px-3.5 py-1.5 rounded-xl text-sm shadow"
          >
            <span>{t.backToGame}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <nav className="flex overflow-x-auto gap-2 px-4 py-3 bg-gray-900 border-b border-gray-800">
        {[
          { id: 'buses', label: 'الحافلات و GLB', icon: Bus },
          { id: 'obstacles', label: 'العوائق والمباني', icon: ShieldAlert },
          { id: 'cloud', label: 'الأمان و Supabase', icon: Cloud },
          { id: 'analytics', label: 'إحصائيات اللاعبين', icon: BarChart3 },
          { id: 'points', label: 'النقاط والهيبة', icon: Sparkles },
          { id: 'ads', label: 'AdMob والمتجر', icon: Tv }
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 rounded-xl text-sm font-bold transition ${
                active ? 'bg-yellow-400 text-gray-950' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <main className="max-w-3xl mx-auto p-4 space-y-4 pb-20">
        {(cloudStatus || uploadingLabel) && (
          <div className="bg-gray-900 border border-yellow-400/40 text-yellow-300 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between">
            <span>{uploadingLabel || cloudStatus}</span>
            {cloudStatus && (
              <button onClick={() => setCloudStatus('')} className="text-gray-400 hover:text-white">
                ✕
              </button>
            )}
          </div>
        )}

        {tab === 'cloud' && (
          <div className="space-y-4">
            {/* Admin PIN & Public Visibility Protection Card */}
            <div className="bg-gray-900 border border-yellow-400/40 rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-yellow-400" />
                <div>
                  <h2 className="font-bold text-yellow-400 text-base">حماية مسار /admin من اللاعبين</h2>
                  <p className="text-xs text-gray-400">
                    تغيير الرمز السري (PIN) وإخفاء زر الإدارة عن الجمهور (يمكنك دائماً الدخول عبر الرابط /admin أو الضغط 5 مرات متتالية على عنوان اللعبة).
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  dir="ltr"
                  type="password"
                  inputMode="numeric"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="أدخل رمز PIN جديد (مثلاً: 4 أو 6 أرقام)"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={() => {
                    if (newPin.trim().length < 4) {
                      setCloudStatus('يرجى اختيار رمز سري مكوّن من 4 خانات على الأقل.');
                      return;
                    }
                    const hashed = simplePinHash(newPin.trim());
                    const updatedCfg = { ...cloudCfg, adminPin: newPin.trim() };
                    setCloudCfg(updatedCfg);
                    saveCloudConfig(updatedCfg);
                    commit({ ...draft, adminPinHash: hashed });
                    setNewPin('');
                    setCloudStatus('تم تحديث الرمز السري لقفل /admin وحفظه مشفّراً ✓');
                  }}
                  className="bg-yellow-400 text-gray-950 font-black px-4 py-2 rounded-xl text-xs"
                >
                  تحديث رمز PIN
                </button>
              </div>

              <label className="flex items-center justify-between bg-gray-950 border border-gray-800 p-3 rounded-xl cursor-pointer">
                <div className="flex items-center gap-2 text-xs">
                  <EyeOff className="w-4 h-4 text-yellow-400" />
                  <div>
                    <span className="font-bold block">إخفاء زر «لوحة التحكم» من واجهة اللعب للجمهور</span>
                    <span className="text-[11px] text-gray-400">
                      عند التفعيل يختفي الزر العلوي، وتفتح البوابة فقط عبر الرابط /admin أو الضغط 5 مرات على شعار «حافلات رهط»
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(draft.hideAdminButton)}
                  onChange={(e) => commit({ ...draft, hideAdminButton: e.target.checked })}
                  className="accent-yellow-400 w-5 h-5"
                />
              </label>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-yellow-400 text-base">الربط السحابي المباشر مع Supabase</h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    يحفظ إحصائيات اللاعبين والمتصدرين ويرفع مجسمات .glb إلى Supabase Storage لتظهر فوراً لكل المستخدمين.
                  </p>
                </div>
                {cloudReady && <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />}
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="text-gray-400 block mb-1">Supabase Project URL</label>
                  <input
                    dir="ltr"
                    placeholder="https://xxxxxxxxxxxx.supabase.co"
                    value={cloudCfg.url}
                    onChange={(e) => setCloudCfg({ ...cloudCfg, url: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Supabase Anon Public Key</label>
                  <input
                    dir="ltr"
                    type="password"
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={cloudCfg.anonKey}
                    onChange={(e) => setCloudCfg({ ...cloudCfg, anonKey: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">اسم حاوية المجسمات (Storage Bucket)</label>
                  <input
                    dir="ltr"
                    placeholder="rahatbus-models"
                    value={cloudCfg.bucketName}
                    onChange={(e) => setCloudCfg({ ...cloudCfg, bucketName: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={handleSaveCloudConfig}
                  className="bg-yellow-400 text-gray-950 font-black px-4 py-2.5 rounded-xl text-xs"
                >
                  حفظ وفحص الاتصال السحابي
                </button>
                {cloudReady && (
                  <button
                    onClick={() => pushCloudSettings(draft).then((r) => setCloudStatus(r.ok ? 'تم رفع الإعدادات للسحابة ✓' : r.error || ''))}
                    className="bg-gray-800 border border-gray-700 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>مزامنة الإعدادات الحالية الآن</span>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-yellow-400">كود تهيئة الجداول والتخزين (SQL Editor)</h3>
                  <p className="text-[11px] text-gray-400">
                    موجود أيضاً في المستودع داخل <code className="text-yellow-300">supabase/schema.sql</code> — انسخه وشغّله مرة واحدة في Supabase.
                  </p>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(SUPABASE_SQL_SNIPPET);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 2500);
                  }}
                  className="flex items-center gap-1 bg-yellow-400 text-gray-950 font-bold px-3 py-1.5 rounded-xl text-xs"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedSql ? 'تم النسخ ✓' : 'نسخ SQL'}</span>
                </button>
              </div>
              <pre
                dir="ltr"
                className="bg-gray-950 border border-gray-800 rounded-xl p-3 text-[11px] text-emerald-300 overflow-x-auto max-h-48"
              >
                {SUPABASE_SQL_SNIPPET}
              </pre>
            </div>
          </div>
        )}

        {tab === 'buses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-yellow-400/10 border border-yellow-400/30 rounded-2xl p-4">
              <div>
                <h2 className="font-bold text-yellow-400">إدارة الحافلات ومجسمات 3D (.glb)</h2>
                <p className="text-xs text-gray-300 mt-0.5">
                  عند ربط Supabase يُرفع ملف .glb تلقائياً إلى السحابة ويُحفظ رابطه العام لكل اللاعبين.
                </p>
              </div>
              <button
                onClick={addNewBus}
                className="flex items-center gap-1 bg-yellow-400 text-gray-950 font-bold px-3 py-2 rounded-xl text-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة باص</span>
              </button>
            </div>

            {draft.buses.map((bus, idx) => (
              <div key={bus.id} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="bg-yellow-400 text-gray-950 font-black px-2.5 py-0.5 rounded-lg text-sm">
                      خط {bus.lineNumber}
                    </span>
                    <input
                      value={bus.nameAr}
                      onChange={(e) => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, nameAr: e.target.value };
                        commit({ ...draft, buses });
                      }}
                      className="bg-gray-800 border border-gray-700 rounded-lg px-2.5 py-1 text-sm font-bold"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={bus.enabled}
                      onChange={(e) => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, enabled: e.target.checked };
                        commit({ ...draft, buses });
                      }}
                      className="accent-yellow-400 w-4 h-4"
                    />
                    <span>مفعّل</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-gray-400 block mb-1">رقم الخط</label>
                    <input
                      value={bus.lineNumber}
                      onChange={(e) => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, lineNumber: e.target.value };
                        commit({ ...draft, buses });
                      }}
                      className="w-full bg-gray-800 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 block mb-1">السرعة</label>
                    <input
                      type="number"
                      value={bus.speed}
                      onChange={(e) => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, speed: Number(e.target.value) || 20 };
                        commit({ ...draft, buses });
                      }}
                      className="w-full bg-gray-800 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 block mb-1">السعر (عملات)</label>
                    <input
                      type="number"
                      value={bus.price}
                      onChange={(e) => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, price: Number(e.target.value) || 0 };
                        commit({ ...draft, buses });
                      }}
                      className="w-full bg-gray-800 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 block mb-1">لون الهيكل</label>
                    <input
                      type="color"
                      value={bus.color}
                      onChange={(e) => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, color: e.target.value };
                        commit({ ...draft, buses });
                      }}
                      className="w-full h-8 bg-gray-800 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-800 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <input
                    dir="ltr"
                    placeholder="/models/bus.glb أو رابط Supabase Storage"
                    value={bus.glbUrl || ''}
                    onChange={(e) => {
                      const buses = [...draft.buses];
                      buses[idx] = { ...bus, glbUrl: e.target.value };
                      commit({ ...draft, buses });
                    }}
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs"
                  />
                  <label className="flex items-center justify-center gap-1.5 bg-yellow-400 text-gray-950 font-bold px-3 py-2 rounded-xl text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.uploadGlb}</span>
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleGlbFile(f, 'buses', (url) => {
                            const buses = [...draft.buses];
                            buses[idx] = { ...bus, glbUrl: url };
                            commit({ ...draft, buses });
                          });
                        }
                      }}
                    />
                  </label>
                  {bus.glbUrl && (
                    <button
                      onClick={() => {
                        const buses = [...draft.buses];
                        buses[idx] = { ...bus, glbUrl: '' };
                        commit({ ...draft, buses });
                      }}
                      className="p-2 bg-red-500/20 text-red-400 rounded-xl"
                      title={t.clearGlb}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'obstacles' && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2">
              <h3 className="font-bold text-yellow-400 text-sm">مجسم منازل ولوحات رهط على جوانب الطريق (.glb)</h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  dir="ltr"
                  placeholder="/models/billboard.glb"
                  value={draft.houseGlbUrl || ''}
                  onChange={(e) => commit({ ...draft, houseGlbUrl: e.target.value })}
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs"
                />
                <label className="flex items-center justify-center gap-1.5 bg-yellow-400 text-gray-950 font-bold px-3 py-2 rounded-xl text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع مبنى .glb</span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleGlbFile(f, 'buildings', (url) => commit({ ...draft, houseGlbUrl: url }));
                    }}
                  />
                </label>
              </div>
            </div>

            {draft.obstacles.map((obs, idx) => (
              <div key={obs.type} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base">{obs.nameAr}</span>
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={obs.enabled}
                      onChange={(e) => {
                        const obstacles = [...draft.obstacles];
                        obstacles[idx] = { ...obs, enabled: e.target.checked };
                        commit({ ...draft, obstacles });
                      }}
                      className="accent-yellow-400 w-4 h-4"
                    />
                    <span>مفعّل في الشارع</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-gray-400 block mb-1">نسبة الظهور ({obs.spawnWeight}%)</label>
                    <input
                      type="range"
                      min={5}
                      max={70}
                      value={obs.spawnWeight}
                      onChange={(e) => {
                        const obstacles = [...draft.obstacles];
                        obstacles[idx] = { ...obs, spawnWeight: Number(e.target.value) };
                        commit({ ...draft, obstacles });
                      }}
                      className="w-full accent-yellow-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 block mb-1">الحجم ({obs.scale}x)</label>
                    <input
                      type="range"
                      min={0.7}
                      max={2.0}
                      step={0.05}
                      value={obs.scale}
                      onChange={(e) => {
                        const obstacles = [...draft.obstacles];
                        obstacles[idx] = { ...obs, scale: Number(e.target.value) };
                        commit({ ...draft, obstacles });
                      }}
                      className="w-full accent-yellow-400"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    dir="ltr"
                    placeholder={`/models/${obs.type}.glb`}
                    value={obs.glbUrl || ''}
                    onChange={(e) => {
                      const obstacles = [...draft.obstacles];
                      obstacles[idx] = { ...obs, glbUrl: e.target.value };
                      commit({ ...draft, obstacles });
                    }}
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs"
                  />
                  <label className="flex items-center justify-center gap-1.5 bg-yellow-400 text-gray-950 font-bold px-3 py-2 rounded-xl text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.uploadGlb}</span>
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleGlbFile(f, `obstacles_${obs.type}`, (url) => {
                            const obstacles = [...draft.obstacles];
                            obstacles[idx] = { ...obs, glbUrl: url };
                            commit({ ...draft, obstacles });
                          });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                <p className="text-xs text-gray-400">أعلى نتيجة (جهازك)</p>
                <p className="text-2xl font-black text-yellow-400 mt-1">{player.highScore}</p>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                <p className="text-xs text-gray-400">رصيد العملات</p>
                <p className="text-2xl font-black text-white mt-1">{player.coins}</p>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                <p className="text-xs text-gray-400">لاعبو السحابة</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">
                  {cloudSummary ? cloudSummary.totalPlayers : cloudReady ? '...' : 'محلي'}
                </p>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                <p className="text-xs text-gray-400">إجمالي الجولات السحابية</p>
                <p className="text-2xl font-black text-yellow-400 mt-1">
                  {cloudSummary ? cloudSummary.totalRunsAllPlayers : player.totalRuns}
                </p>
              </div>
            </div>

            {cloudSummary && cloudSummary.topPlayers.length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-yellow-400 text-sm">لوحة المتصدرين السحابية (Supabase Live)</h3>
                  <button
                    onClick={() => fetchCloudAnalytics().then((r) => r && setCloudSummary(r))}
                    className="text-xs text-gray-300 flex items-center gap-1 bg-gray-800 px-2.5 py-1 rounded-lg"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>تحديث</span>
                  </button>
                </div>
                <div className="divide-y divide-gray-800 text-xs">
                  {cloudSummary.topPlayers.map((p, i) => (
                    <div key={p.id} className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-yellow-400/20 text-yellow-400 font-black flex items-center justify-center">
                          {i + 1}
                        </span>
                        <span className="font-bold">{p.name}</span>
                        <span className="text-[10px] text-gray-400">Lv.{p.prestigeLevel}</span>
                      </div>
                      <div className="font-black text-yellow-400">
                        {p.highScore} نقطة <span className="text-gray-400 font-normal">({p.coins} 🪙)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'points' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-4">
            <div>
              <label className="text-xs text-gray-400 block mb-1">النقاط لكل 5 أمتار</label>
              <input
                type="number"
                value={draft.pointsPerMeter}
                onChange={(e) => commit({ ...draft, pointsPerMeter: Number(e.target.value) || 1 })}
                className="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">قيمة العملة الذهبية في الشارع</label>
              <input
                type="number"
                value={draft.coinValue}
                onChange={(e) => commit({ ...draft, coinValue: Number(e.target.value) || 5 })}
                className="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">نقاط ترقية مستوى الهيبة (Prestige)</label>
              <input
                type="number"
                value={draft.prestigeThreshold}
                onChange={(e) => commit({ ...draft, prestigeThreshold: Number(e.target.value) || 5000 })}
                className="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {tab === 'ads' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <div>
                <h3 className="font-bold text-yellow-400">تفعيل إعلانات Google AdMob</h3>
                <p className="text-xs text-gray-400">معطّل افتراضياً حتى تضيف معرفات الوحدات الإعلانية لاحقاً</p>
              </div>
              <input
                type="checkbox"
                checked={draft.admob.enabled}
                onChange={(e) => commit({ ...draft, admob: { ...draft.admob, enabled: e.target.checked } })}
                className="accent-yellow-400 w-5 h-5"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="flex items-center gap-2 bg-gray-800 p-2.5 rounded-xl">
                <input
                  type="checkbox"
                  checked={draft.admob.bannerEnabled}
                  onChange={(e) => commit({ ...draft, admob: { ...draft.admob, bannerEnabled: e.target.checked } })}
                  className="accent-yellow-400"
                />
                <span>بانر سفلي</span>
              </label>
              <label className="flex items-center gap-2 bg-gray-800 p-2.5 rounded-xl">
                <input
                  type="checkbox"
                  checked={draft.admob.interstitialEnabled}
                  onChange={(e) =>
                    commit({ ...draft, admob: { ...draft.admob, interstitialEnabled: e.target.checked } })
                  }
                  className="accent-yellow-400"
                />
                <span>إعلان بيني</span>
              </label>
              <label className="flex items-center gap-2 bg-gray-800 p-2.5 rounded-xl">
                <input
                  type="checkbox"
                  checked={draft.admob.rewardedEnabled}
                  onChange={(e) => commit({ ...draft, admob: { ...draft.admob, rewardedEnabled: e.target.checked } })}
                  className="accent-yellow-400"
                />
                <span>إعلان مكافأة</span>
              </label>
            </div>

            <div className="space-y-2 text-xs">
              <input
                dir="ltr"
                placeholder="iOS AdMob App ID (ca-app-pub-...)"
                value={draft.admob.iosAppId}
                onChange={(e) => commit({ ...draft, admob: { ...draft.admob, iosAppId: e.target.value } })}
                className="w-full bg-gray-800 rounded-xl px-3 py-2"
              />
              <input
                dir="ltr"
                placeholder="Android AdMob App ID (ca-app-pub-...)"
                value={draft.admob.androidAppId}
                onChange={(e) => commit({ ...draft, admob: { ...draft.admob, androidAppId: e.target.value } })}
                className="w-full bg-gray-800 rounded-xl px-3 py-2"
              />
              <input
                dir="ltr"
                placeholder="Rewarded Ad Unit ID"
                value={draft.admob.rewardedUnitId}
                onChange={(e) => commit({ ...draft, admob: { ...draft.admob, rewardedUnitId: e.target.value } })}
                className="w-full bg-gray-800 rounded-xl px-3 py-2"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
