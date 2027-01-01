import { GameSettings, PlayerProfile } from './types';

const SETTINGS_KEY = 'rahatbus_settings_v2';
const PLAYER_KEY = 'rahatbus_player_v2';

function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `rb_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `rb_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export const defaultSettings: GameSettings = {
  pointsPerMeter: 2,
  coinValue: 10,
  prestigeThreshold: 5000,
  houseGlbUrl: '/models/billboard.glb',
  buses: [
    {
      id: 'bus-rahat-1',
      nameAr: 'باص رهط السريع - خط 1',
      nameHe: 'אוטובוס רהט אקספרס - קו 1',
      nameEn: 'Rahat Express - Line 1',
      lineNumber: '1',
      color: '#FACC15',
      speed: 24,
      nitroBoost: 1.65,
      price: 0,
      glbUrl: '/models/bus.glb',
      enabled: true
    },
    {
      id: 'bus-rahat-7',
      nameAr: 'حافلة النقب الذهبية - خط 7',
      nameHe: 'אוטובוס הנגב הזהוב - קו 7',
      nameEn: 'Golden Negev Coach - Line 7',
      lineNumber: '7',
      color: '#F59E0B',
      speed: 29,
      nitroBoost: 1.85,
      price: 250,
      glbUrl: '/models/bus.glb',
      enabled: true
    },
    {
      id: 'bus-turbo-99',
      nameAr: 'تيربو الضواحي - خط 99',
      nameHe: 'טורבו שכונות - קו 99',
      nameEn: 'Suburb Turbo - Line 99',
      lineNumber: '99',
      color: '#FFFFFF',
      speed: 34,
      nitroBoost: 2.1,
      price: 600,
      glbUrl: '/models/bus.glb',
      enabled: true
    }
  ],
  obstacles: [
    {
      type: 'camel',
      nameAr: 'جمل عابر',
      nameHe: 'גמל חוצה',
      nameEn: 'Crossing Camel',
      enabled: true,
      spawnWeight: 35,
      color: '#C28E5C',
      scale: 1.25,
      glbUrl: '/models/camel.glb'
    },
    {
      type: 'barrier',
      nameAr: 'حاجز طريق',
      nameHe: 'מחסום כביש',
      nameEn: 'Road Barrier',
      enabled: true,
      spawnWeight: 35,
      color: '#F97316',
      scale: 1.0,
      glbUrl: '/models/barrier.glb'
    },
    {
      type: 'border_vehicle',
      nameAr: 'مركبة دورية / حرس',
      nameHe: 'רכב משמר גבול',
      nameEn: 'Border Patrol SUV',
      enabled: true,
      spawnWeight: 15,
      color: '#2F4F4F',
      scale: 1.2,
      glbUrl: '/models/police.glb'
    },
    {
      type: 'accident',
      nameAr: 'حادث سير متوقف',
      nameHe: 'תאונת דרכים',
      nameEn: 'Traffic Accident',
      enabled: true,
      spawnWeight: 15,
      color: '#DC2626',
      scale: 1.15,
      glbUrl: ''
    }
  ],
  admob: {
    enabled: false,
    bannerEnabled: false,
    interstitialEnabled: false,
    rewardedEnabled: false,
    iosAppId: '',
    androidAppId: '',
    bannerUnitId: '',
    interstitialUnitId: '',
    rewardedUnitId: ''
  }
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: GameSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadPlayer(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    if (!raw) {
      const fresh: PlayerProfile = {
        id: generatePlayerId(),
        name: 'سائق رهط',
        provider: 'guest',
        coins: 120,
        highScore: 0,
        prestigeLevel: 1,
        selectedBusId: 'bus-rahat-1',
        unlockedBusIds: ['bus-rahat-1'],
        totalRuns: 0
      };
      localStorage.setItem(PLAYER_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const merged: PlayerProfile = {
      id: parsed.id || generatePlayerId(),
      name: parsed.name || 'سائق رهط',
      provider: parsed.provider || 'guest',
      coins: Number(parsed.coins ?? 120),
      highScore: Number(parsed.highScore ?? 0),
      prestigeLevel: Number(parsed.prestigeLevel ?? 1),
      selectedBusId: parsed.selectedBusId || 'bus-rahat-1',
      unlockedBusIds: Array.isArray(parsed.unlockedBusIds) ? parsed.unlockedBusIds : ['bus-rahat-1'],
      totalRuns: Number(parsed.totalRuns ?? 0)
    };
    localStorage.setItem(PLAYER_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return {
      id: generatePlayerId(),
      name: 'سائق رهط',
      provider: 'guest',
      coins: 120,
      highScore: 0,
      prestigeLevel: 1,
      selectedBusId: 'bus-rahat-1',
      unlockedBusIds: ['bus-rahat-1'],
      totalRuns: 0
    };
  }
}

export function savePlayer(player: PlayerProfile) {
  localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
}
