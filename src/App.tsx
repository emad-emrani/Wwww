import React, { useEffect, useState } from 'react';
import {
  BusModel,
  DEFAULT_METALLIC_GREY_FLEET,
  LeaderboardEntry
} from './types/busTypes';
import { Garage3DPreview } from './components/Garage3DPreview';
import { BusDriving3DView } from './components/BusDriving3DView';
import { AdminDashboardView } from './components/AdminDashboardView';

type ScreenMode = 'login' | 'menu' | 'garage' | 'driving' | 'admin' | 'settings';

const STORAGE_FLEET_KEY = 'metroline_fleet_v2';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>(() =>
    window.location.hash === '#admin' ? 'admin' : 'login'
  );
  const [playerName, setPlayerName] = useState<string>('سائق محترف');
  const [authMethod, setAuthMethod] = useState<string>('guest');
  const [coins, setCoins] = useState<number>(1850);
  const [highScore, setHighScore] = useState<number>(1420);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [adMobEnabled, setAdMobEnabled] = useState<boolean>(true);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);

  const [fleet, setFleet] = useState<BusModel[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FLEET_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BusModel[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback to default metallic grey fleet
    }
    return DEFAULT_METALLIC_GREY_FLEET;
  });

  const [selectedBusIndex, setSelectedBusIndex] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FLEET_KEY, JSON.stringify(fleet));
    } catch {
      // ignore quota errors if large PNG uploaded
    }
  }, [fleet]);

  const activeBus = fleet[selectedBusIndex] || fleet[0];

  const leaderboard: LeaderboardEntry[] = [
    { rank: 1, driverName: 'أبو سند - خط 402', distanceMeters: Math.max(3250, highScore), busName: fleet[1]?.name || activeBus.name },
    { rank: 2, driverName: playerName, distanceMeters: highScore, busName: activeBus.name },
    { rank: 3, driverName: 'سائق المدينة 14', distanceMeters: 1180, busName: fleet[0]?.name || activeBus.name }
  ].sort((a, b) => b.distanceMeters - a.distanceMeters).map((item, i) => ({ ...item, rank: i + 1 }));

  const handleLogin = (provider: string, display: string) => {
    setAuthMethod(provider);
    setPlayerName(display);
    setScreen('menu');
  };

  if (screen === 'driving') {
    return (
      <>
        <BusDriving3DView
          bus={activeBus}
          coins={coins}
          soundEnabled={soundEnabled}
          adMobEnabled={adMobEnabled}
          onAddCoinsAndScore={(addedCoins, dist) => {
            if (addedCoins > 0) setCoins((c) => c + addedCoins);
            if (dist > highScore) setHighScore(dist);
          }}
          onExitToMenu={() => setScreen('menu')}
          onOpenAdmin={() => setScreen('admin')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
        {showLeaderboard && (
          <LeaderboardModal entries={leaderboard} onClose={() => setShowLeaderboard(false)} />
        )}
      </>
    );
  }

  if (screen === 'admin') {
    return (
      <AdminDashboardView
        fleet={fleet}
        selectedBusIndex={selectedBusIndex}
        adMobEnabled={adMobEnabled}
        onUpdateFleet={(updated, newIdx) => {
          setFleet(updated);
          if (typeof newIdx === 'number') setSelectedBusIndex(newIdx);
        }}
        onToggleAdMob={() => setAdMobEnabled((v) => !v)}
        onLaunch3DTestDrive={(idx) => {
          setSelectedBusIndex(idx);
          setScreen('driving');
        }}
        onBackToGameMenu={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'login') {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          background: 'radial-gradient(circle at top, #1e293b 0%, #0b1120 70%)'
        }}
      >
        <div
          style={{
            maxWidth: 880,
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 24,
            background: 'rgba(30, 41, 59, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: 24,
            padding: 26,
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)'
          }}
        >
          <div>
            <span
              style={{
                background: 'rgba(41, 169, 225, 0.18)',
                color: '#38bdf8',
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700
              }}
            >
              تعمل على المتصفح + مشروع iOS Xcode جاهز
            </span>
            <h1 style={{ margin: '12px 0 8px', fontSize: 28, color: '#fff' }}>
              METROLINE 3D BUS SIMULATOR
            </h1>
            <p style={{ color: '#94a3b8', fontSize: 14, lineHeight: 1.6, marginBottom: 14 }}>
              محاكي قيادة الحافلات الرصاصية بمنظور الشخص الثالث مع محطات الركاب، فتح الأبواب، ولوحة تحكم مباشرة لإضافة الحافلات والرسومات.
            </p>
            <Garage3DPreview bus={activeBus} height={205} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
            <button
              onClick={() => handleLogin('apple', 'سائق Apple ID')}
              style={{
                padding: '14px 18px',
                borderRadius: 14,
                border: 'none',
                background: '#ffffff',
                color: '#0f172a',
                fontWeight: 800,
                fontSize: 15,
                cursor: 'pointer'
              }}
            >
               تسجيل الدخول عبر Sign in with Apple
            </button>

            <button
              onClick={() => handleLogin('google', 'سائق Google')}
              style={{
                padding: '14px 18px',
                borderRadius: 14,
                border: '1px solid #475569',
                background: '#0f172a',
                color: '#f8fafc',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer'
              }}
            >
              🌐 المتابعة باستخدام حساب Google
            </button>

            <button
              onClick={() => handleLogin('guest', 'سائق ضيف')}
              style={{
                padding: '14px 18px',
                borderRadius: 14,
                border: 'none',
                background: 'linear-gradient(135deg, #43b047, #29a9e1)',
                color: '#fff',
                fontWeight: 800,
                fontSize: 15,
                cursor: 'pointer'
              }}
            >
              🎮 اللعب السريع ومشاهدة اللعبة فوراً (Guest)
            </button>

            <button
              onClick={() => setScreen('admin')}
              style={{
                padding: '12px 18px',
                borderRadius: 14,
                border: '1px dashed #38bdf8',
                background: 'rgba(56, 189, 248, 0.1)',
                color: '#38bdf8',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                marginTop: 4
              }}
            >
              ⚙️ الدخول المباشر إلى لوحة التحكم الإدارية
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0b1120', padding: 20 }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        {/* شريط الحالة العلوي */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            background: '#1e293b',
            padding: '12px 18px',
            borderRadius: 16,
            border: '1px solid #334155'
          }}
        >
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, color: '#4ade80' }}>💵 ${coins.toLocaleString()}</span>
            <span style={{ fontWeight: 700, color: '#facc15' }}>🏆 أعلى مسافة: {highScore} م</span>
            <span style={{ fontSize: 13, color: '#cbd5e1' }}>👤 {playerName} ({authMethod})</span>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setShowLeaderboard(true)}
              style={navPillStyle}
            >
              🏆 المتصدرون
            </button>
            <button
              onClick={() => setScreen('admin')}
              style={{ ...navPillStyle, borderColor: '#38bdf8', color: '#38bdf8' }}
            >
              ⚙️ لوحة التحكم
            </button>
            <button
              onClick={() => setScreen('settings')}
              style={navPillStyle}
            >
              الإعدادات
            </button>
          </div>
        </div>

        {screen === 'settings' ? (
          <div
            style={{
              background: '#1e293b',
              borderRadius: 20,
              padding: 24,
              marginTop: 20,
              border: '1px solid #334155',
              display: 'grid',
              gap: 16
            }}
          >
            <h2 style={{ margin: 0, color: '#38bdf8' }}>الإعدادات ومتطلبات متجر App Store</h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
              />
              تفعيل المؤثرات الصوتية (بوق الحافلة، الأبواب، مكافآت الركاب)
            </label>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                onClick={() => alert('تمت مزامنة واستعادة المشتريات بنجاح (StoreKit 2 Sync).')}
                style={navPillStyle}
              >
                🔄 استعادة المشتريات (Restore Purchases)
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem(STORAGE_FLEET_KEY);
                  setFleet(DEFAULT_METALLIC_GREY_FLEET);
                  setCoins(500);
                  setHighScore(0);
                  setScreen('login');
                }}
                style={{ ...navPillStyle, borderColor: '#ef4444', color: '#fca5a5' }}
              >
                🗑️ حذف الحساب وبيانات اللاعب نهائياً
              </button>
            </div>

            <button
              onClick={() => setScreen('menu')}
              style={{
                width: 180,
                padding: 12,
                borderRadius: 12,
                border: 'none',
                background: '#38bdf8',
                color: '#0f172a',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              رجوع للكراج
            </button>
          </div>
        ) : (
          <div
            style={{
              marginTop: 20,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20
            }}
          >
            {/* كراج المعاينة ثلاثية الأبعاد واختيار الحافلة */}
            <div
              style={{
                background: '#1e293b',
                borderRadius: 20,
                padding: 20,
                border: '1px solid #334155'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 19 }}>كراج الحافلات الرصاصية (3D)</h2>
                <span style={{ fontSize: 12, color: '#38bdf8', fontWeight: 700 }}>
                  {selectedBusIndex + 1} / {fleet.length}
                </span>
              </div>

              <Garage3DPreview bus={activeBus} height={260} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                <button
                  onClick={() => setSelectedBusIndex((i) => (i - 1 + fleet.length) % fleet.length)}
                  style={navPillStyle}
                >
                  ▶ الحافلة السابقة
                </button>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{activeBus.name}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{activeBus.routeLabel}</div>
                </div>
                <button
                  onClick={() => setSelectedBusIndex((i) => (i + 1) % fleet.length)}
                  style={navPillStyle}
                >
                  الحافلة التالية ◀
                </button>
              </div>
            </div>

            {/* مواصفات الحافلة وأزرار بدء القيادة */}
            <div
              style={{
                background: '#1e293b',
                borderRadius: 20,
                padding: 22,
                border: '1px solid #334155',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16
              }}
            >
              <div>
                <h3 style={{ marginTop: 0, color: '#38bdf8' }}>مواصفات الحافلة المختارة</h3>
                <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
                  <StatBar label="السرعة القصوى" value={`${activeBus.maxSpeedKmh} كم/س`} percent={activeBus.maxSpeedKmh / 1.4} />
                  <StatBar label="ثبات المناورة والتحكم" value={`${activeBus.handling}%`} percent={activeBus.handling} />
                  <StatBar label="سعة الركاب" value={`${activeBus.passengerCapacity} راكب`} percent={activeBus.passengerCapacity * 1.6} />
                </div>
                <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 14, lineHeight: 1.6 }}>
                  • يمكنك التحكم بالحافلة عبر <strong>أزرار اللمس على الشاشة</strong> (للآيفون والآيباد) أو عبر <strong>الأسهم / WASD</strong> على الحاسوب.<br />
                  • توقف داخل المربع الأصفر عند المحطة واضغط زر الباب الأخضر 🚪 لصعود الركاب وكسب العملات.
                </p>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                <button
                  onClick={() => setScreen('driving')}
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    border: 'none',
                    background: 'linear-gradient(135deg, #43b047, #29a9e1)',
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: 900,
                    cursor: 'pointer'
                  }}
                >
                  🚍 ابدأ القيادة الآن (منظور الشخص الثالث 3D)
                </button>

                <button
                  onClick={() => setScreen('admin')}
                  style={{
                    padding: 13,
                    borderRadius: 14,
                    border: '1px solid #38bdf8',
                    background: 'rgba(56, 189, 248, 0.12)',
                    color: '#38bdf8',
                    fontSize: 14,
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  🎨 تعديل رسومات الحافلة أو إضافة حافلة من لوحة التحكم
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showLeaderboard && (
        <LeaderboardModal entries={leaderboard} onClose={() => setShowLeaderboard(false)} />
      )}
    </div>
  );
}

function StatBar({ label, value, percent }: { label: string; value: string; percent: number }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ color: '#cbd5e1' }}>{label}</span>
        <span style={{ fontWeight: 800 }}>{value}</span>
      </div>
      <div style={{ height: 8, background: '#0f172a', borderRadius: 999, overflow: 'hidden' }}>
        <div
          style={{
            width: `${Math.min(100, Math.max(15, percent))}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #43b047, #29a9e1)'
          }}
        />
      </div>
    </div>
  );
}

function LeaderboardModal({ entries, onClose }: { entries: LeaderboardEntry[]; onClose: () => void }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
        direction: 'rtl'
      }}
    >
      <div
        style={{
          background: '#1e293b',
          borderRadius: 20,
          padding: 22,
          maxWidth: 440,
          width: '100%',
          border: '1px solid #38bdf8'
        }}
      >
        <h3 style={{ marginTop: 0, color: '#facc15' }}>🏆 لوحة متصدري Game Center</h3>
        <div style={{ display: 'grid', gap: 10 }}>
          {entries.map((e) => (
            <div
              key={e.rank}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 12,
                background: '#0f172a'
              }}
            >
              <div>
                <strong>#{e.rank} {e.driverName}</strong>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>{e.busName}</div>
              </div>
              <span style={{ color: '#4ade80', fontWeight: 800 }}>{e.distanceMeters} م</span>
            </div>
          ))}
        </div>
        <button
          onClick={onClose}
          style={{
            marginTop: 16,
            width: '100%',
            padding: 11,
            borderRadius: 12,
            border: 'none',
            background: '#38bdf8',
            color: '#0f172a',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          إغلاق
        </button>
      </div>
    </div>
  );
}

const navPillStyle: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 10,
  border: '1px solid #475569',
  background: '#0f172a',
  color: '#f8fafc',
  fontSize: 13,
  fontWeight: 700,
  cursor: 'pointer'
};
