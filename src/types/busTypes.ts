export type BusChassisPreset = 'city' | 'intercity';

export interface BusLiveryConfig {
  busLengthMeters: number;
  sidePanelHeightMeters: number;
  baseColorHex: string;
  brandText: string;
  logoPhysicalWidthMeters: number; // مقاس فيزيائي ثابت (1.45 متر) لا يتشوه بين الحافلات
  logoNormalizedPositionX: number;
  logoNormalizedPositionY: number;
  logoImageURL: string;            // يدعم DataURL لصور PNG المرفوعة من لوحة التحكم أو رابط سحابي
  wheelArchPrimaryHex: string;     // الأخضر #43B047
  wheelArchSecondaryHex: string;   // الأزرق السماوي #29A9E1
}

export interface BusModel {
  id: string;
  name: string;
  routeLabel: string;
  preset: BusChassisPreset;
  maxSpeedKmh: number;
  handling: number;
  passengerCapacity: number;
  priceCoins: number;
  isUnlockedByDefault: boolean;
  livery: BusLiveryConfig;
}

export interface LeaderboardEntry {
  rank: number;
  driverName: string;
  distanceMeters: number;
  busName: string;
}

export const DEFAULT_METALLIC_GREY_FLEET: BusModel[] = [
  {
    id: 'metro_city_grey_01',
    name: 'حافلة المدينة الرصاصية 14',
    routeLabel: '14 CENTRAL STATION',
    preset: 'city',
    maxSpeedKmh: 92,
    handling: 88,
    passengerCapacity: 45,
    priceCoins: 0,
    isUnlockedByDefault: true,
    livery: {
      busLengthMeters: 12.0,
      sidePanelHeightMeters: 1.55,
      baseColorHex: '#9EA6AE',
      brandText: 'METROLINE',
      logoPhysicalWidthMeters: 1.45,
      logoNormalizedPositionX: 0.56,
      logoNormalizedPositionY: 0.48,
      logoImageURL: '',
      wheelArchPrimaryHex: '#43B047',
      wheelArchSecondaryHex: '#29A9E1'
    }
  },
  {
    id: 'metro_intercity_grey_02',
    name: 'حافلة السفريات السريعة 402',
    routeLabel: '402 INTERCITY',
    preset: 'intercity',
    maxSpeedKmh: 122,
    handling: 82,
    passengerCapacity: 50,
    priceCoins: 1500,
    isUnlockedByDefault: true,
    livery: {
      busLengthMeters: 12.0,
      sidePanelHeightMeters: 1.95,
      baseColorHex: '#A8B0B8',
      brandText: 'METROLINE',
      logoPhysicalWidthMeters: 1.45,
      logoNormalizedPositionX: 0.54,
      logoNormalizedPositionY: 0.46,
      logoImageURL: '',
      wheelArchPrimaryHex: '#43B047',
      wheelArchSecondaryHex: '#29A9E1'
    }
  }
];
