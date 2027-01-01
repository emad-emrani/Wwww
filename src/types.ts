export type Lang = 'ar' | 'he' | 'en';

export interface BusConfig {
  id: string;
  nameAr: string;
  nameHe: string;
  nameEn: string;
  lineNumber: string;
  color: string;
  speed: number;
  nitroBoost: number;
  price: number;
  glbUrl?: string;
  enabled: boolean;
}

export type ObstacleType = 'camel' | 'barrier' | 'border_vehicle' | 'accident';

export interface ObstacleConfig {
  type: ObstacleType;
  nameAr: string;
  nameHe: string;
  nameEn: string;
  enabled: boolean;
  spawnWeight: number;
  color: string;
  scale: number;
  glbUrl?: string;
}

export interface AdMobSettings {
  enabled: boolean;
  bannerEnabled: boolean;
  interstitialEnabled: boolean;
  rewardedEnabled: boolean;
  iosAppId: string;
  androidAppId: string;
  bannerUnitId: string;
  interstitialUnitId: string;
  rewardedUnitId: string;
}

export interface GameSettings {
  pointsPerMeter: number;
  coinValue: number;
  prestigeThreshold: number;
  houseGlbUrl?: string;
  hideAdminButton?: boolean;
  adminPinHash?: string;
  buses: BusConfig[];
  obstacles: ObstacleConfig[];
  admob: AdMobSettings;
}

export interface PlayerProfile {
  id: string;
  name: string;
  provider: 'guest' | 'apple' | 'google' | 'email';
  coins: number;
  highScore: number;
  prestigeLevel: number;
  selectedBusId: string;
  unlockedBusIds: string[];
  totalRuns: number;
  updatedAt?: string;
}

export interface SupabaseCloudConfig {
  url: string;
  anonKey: string;
  bucketName: string;
  adminPin?: string;
}

export interface CloudAnalyticsSummary {
  totalPlayers: number;
  totalRunsAllPlayers: number;
  topScore: number;
  topPlayers: PlayerProfile[];
}
