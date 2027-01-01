import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CloudAnalyticsSummary, GameSettings, PlayerProfile, SupabaseCloudConfig } from './types';

const CLOUD_CFG_KEY = 'rahatbus_supabase_cfg_v1';
const ADMIN_SESSION_KEY = 'rahatbus_admin_unlocked_v1';

let cachedClient: SupabaseClient | null = null;
let cachedKeySignature = '';

export function simplePinHash(pin: string): string {
  let h = 2166136261;
  const clean = pin.trim();
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `rbpin_${(h >>> 0).toString(16)}`;
}

export function getDefaultAdminPin(): string {
  const envPin = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ADMIN_PIN;
  return (envPin || '2027').trim();
}

export function verifyAdminPin(inputPin: string, settingsPinHash?: string): boolean {
  const trimmed = inputPin.trim();
  if (!trimmed) return false;
  const cfg = loadCloudConfig();
  if (cfg.adminPin && cfg.adminPin.trim().length > 0) {
    return trimmed === cfg.adminPin.trim();
  }
  if (settingsPinHash && settingsPinHash.startsWith('rbpin_')) {
    return simplePinHash(trimmed) === settingsPinHash;
  }
  return trimmed === getDefaultAdminPin();
}

export function isAdminUnlockedInSession(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdminUnlockedInSession(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadCloudConfig(): SupabaseCloudConfig {
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL || '';
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY || '';

  try {
    const raw = localStorage.getItem(CLOUD_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseCloudConfig>;
      return {
        url: (parsed.url || envUrl || '').trim(),
        anonKey: (parsed.anonKey || envKey || '').trim(),
        bucketName: (parsed.bucketName || 'rahatbus-models').trim(),
        adminPin: parsed.adminPin || ''
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    url: envUrl.trim(),
    anonKey: envKey.trim(),
    bucketName: 'rahatbus-models',
    adminPin: ''
  };
}

export function saveCloudConfig(cfg: SupabaseCloudConfig): void {
  localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cfg));
  cachedClient = null;
  cachedKeySignature = '';
}

export function isCloudConfigured(): boolean {
  const cfg = loadCloudConfig();
  return Boolean(cfg.url && cfg.anonKey && cfg.url.startsWith('http'));
}

export function getSupabase(): SupabaseClient | null {
  const cfg = loadCloudConfig();
  if (!cfg.url || !cfg.anonKey || !cfg.url.startsWith('http')) {
    return null;
  }
  const sig = `${cfg.url}::${cfg.anonKey}`;
  if (!cachedClient || cachedKeySignature !== sig) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    cachedKeySignature = sig;
  }
  return cachedClient;
}

export async function signInAdminWithSupabase(
  email: string,
  password: string
): Promise<{ ok: boolean; email?: string; error?: string }> {
  const sb = getSupabase();
  if (!sb) {
    return { ok: false, error: 'Supabase غير مربوط بعد — استخدم رمز الدخول السري (PIN) أولاً' };
  }
  try {
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message || 'بيانات الدخول غير صحيحة' };
    }
    setAdminUnlockedInSession(true);
    return { ok: true, email: data.user.email };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'فشل تسجيل الدخول' };
  }
}

export async function getActiveSupabaseAdminEmail(): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    return data.session?.user?.email || null;
  } catch {
    return null;
  }
}

export async function signOutAdmin(): Promise<void> {
  setAdminUnlockedInSession(false);
  const sb = getSupabase();
  if (sb) {
    try {
      await sb.auth.signOut();
    } catch {
      // ignore
    }
  }
}

export async function fetchCloudSettings(): Promise<GameSettings | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('rahatbus_settings')
      .select('config')
      .eq('id', 'global')
      .maybeSingle();
    if (error || !data?.config) return null;
    return data.config as GameSettings;
  } catch {
    return null;
  }
}

export async function pushCloudSettings(settings: GameSettings): Promise<{ ok: boolean; error?: string }> {
  const sb = getSupabase();
  if (!sb) return { ok: false, error: 'Supabase غير مربوط بعد' };
  try {
    const { error } = await sb
      .from('rahatbus_settings')
      .upsert({ id: 'global', config: settings, updated_at: new Date().toISOString() }, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function syncPlayerToCloud(player: PlayerProfile): Promise<void> {
  const sb = getSupabase();
  if (!sb || !player.id) return;
  try {
    await sb.from('rahatbus_players').upsert(
      {
        id: player.id,
        name: player.name,
        provider: player.provider,
        coins: player.coins,
        high_score: player.highScore,
        prestige_level: player.prestigeLevel,
        selected_bus_id: player.selectedBusId,
        unlocked_bus_ids: player.unlockedBusIds,
        total_runs: player.totalRuns,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
  } catch {
    // fallback silently to local storage when offline
  }
}

export async function fetchPlayerFromCloud(playerId: string): Promise<PlayerProfile | null> {
  const sb = getSupabase();
  if (!sb || !playerId) return null;
  try {
    const { data, error } = await sb
      .from('rahatbus_players')
      .select('*')
      .eq('id', playerId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      name: data.name || 'سائق رهط',
      provider: data.provider || 'guest',
      coins: Number(data.coins ?? 120),
      highScore: Number(data.high_score ?? 0),
      prestigeLevel: Number(data.prestige_level ?? 1),
      selectedBusId: data.selected_bus_id || 'bus-rahat-1',
      unlockedBusIds: Array.isArray(data.unlocked_bus_ids) ? data.unlocked_bus_ids : ['bus-rahat-1'],
      totalRuns: Number(data.total_runs ?? 0),
      updatedAt: data.updated_at
    };
  } catch {
    return null;
  }
}

export async function uploadGlbToSupabase(
  file: File,
  category: string
): Promise<{ url: string; isCloud: boolean; error?: string }> {
  const sb = getSupabase();
  const cfg = loadCloudConfig();
  if (!sb) {
    return {
      url: URL.createObjectURL(file),
      isCloud: false,
      error: 'تم التحميل محلياً (اربط Supabase لحفظ المجسم سحابياً لكل اللاعبين)'
    };
  }

  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${category}/${Date.now()}_${cleanName}`;
  const bucket = cfg.bucketName || 'rahatbus-models';

  try {
    const { error: uploadError } = await sb.storage.from(bucket).upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: 'model/gltf-binary'
    });

    if (uploadError) {
      return {
        url: URL.createObjectURL(file),
        isCloud: false,
        error: `تعذّر الرفع السحابي (${uploadError.message}) — تم استخدام معاينة محلية`
      };
    }

    const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
    return { url: data.publicUrl, isCloud: true };
  } catch (err) {
    return {
      url: URL.createObjectURL(file),
      isCloud: false,
      error: err instanceof Error ? err.message : 'Upload failed'
    };
  }
}

export async function fetchCloudAnalytics(): Promise<CloudAnalyticsSummary | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('rahatbus_players')
      .select('*')
      .order('high_score', { ascending: false })
      .limit(25);

    if (error || !data) return null;

    const topPlayers: PlayerProfile[] = data.map((row) => ({
      id: row.id,
      name: row.name || 'سائق رهط',
      provider: row.provider || 'guest',
      coins: Number(row.coins ?? 0),
      highScore: Number(row.high_score ?? 0),
      prestigeLevel: Number(row.prestige_level ?? 1),
      selectedBusId: row.selected_bus_id || 'bus-rahat-1',
      unlockedBusIds: Array.isArray(row.unlocked_bus_ids) ? row.unlocked_bus_ids : ['bus-rahat-1'],
      totalRuns: Number(row.total_runs ?? 0),
      updatedAt: row.updated_at
    }));

    const totalRunsAllPlayers = topPlayers.reduce((sum, p) => sum + p.totalRuns, 0);
    const topScore = topPlayers.length > 0 ? topPlayers[0].highScore : 0;

    return {
      totalPlayers: topPlayers.length,
      totalRunsAllPlayers,
      topScore,
      topPlayers
    };
  } catch {
    return null;
  }
}
