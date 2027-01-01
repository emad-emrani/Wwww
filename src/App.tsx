import React, { useState, useEffect, useRef } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminAuthGate } from './components/AdminAuthGate';
import { isAdminUnlockedInSession } from './supabaseClient';
import { loadPlayer, loadSettings, savePlayer, saveSettings } from './store';
import {
  fetchCloudAnalytics,
  fetchCloudSettings,
  fetchPlayerFromCloud,
  isCloudConfigured,
  syncPlayerToCloud
} from './supabaseClient';
import { GameSettings, Lang, PlayerProfile } from './types';
import { translations } from './i18n';
import { Flame, Settings, Trophy, Coins, ChevronLeft, ChevronRight, RotateCcw, Bus, Medal } from 'lucide-react';

export const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('ar');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [player, setPlayer] = useState<PlayerProfile>(() => loadPlayer());

  const [screen, setScreen] = useState<'login' | 'playing' | 'crashed' | 'garage' | 'leaderboard'>('login');
  const [showAdmin, setShowAdmin] = useState<boolean>(() => window.location.pathname.startsWith('/admin'));
  const [adminAuthed, setAdminAuthed] = useState<boolean>(() => isAdminUnlockedInSession());
  const titleTapCountRef = useRef<{ count: number; lastTap: number }>({ count: 0, lastTap: 0 });

  const [targetLane, setTargetLane] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [nitroFuel, setNitroFuel] = useState<number>(100);
  const [nitroActive, setNitroActive] = useState<boolean>(false);
  const [crashJoke, setCrashJoke] = useState<string>('');
  const [leaderboardList, setLeaderboardList] = useState<PlayerProfile[]>([]);

  const touchStartX = useRef<number | null>(null);
  const t = translations[lang];
  const isRtl = lang === 'ar' || lang === 'he';

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang, isRtl]);

  // Hydrate global settings & player profile from Supabase Cloud when configured
  useEffect(() => {
    if (!isCloudConfigured()) return;
    fetchCloudSettings().then((remoteSettings) => {
      if (remoteSettings) {
        setSettings(remoteSettings);
        saveSettings(remoteSettings);
      }
    });
    fetchPlayerFromCloud(player.id).then((remotePlayer) => {
      if (remotePlayer) {
        setPlayer((local) => {
          const merged: PlayerProfile = {
            ...local,
            coins: Math.max(local.coins, remotePlayer.coins),
            highScore: Math.max(local.highScore, remotePlayer.highScore),
            prestigeLevel: Math.max(local.prestigeLevel, remotePlayer.prestigeLevel),
            totalRuns: Math.max(local.totalRuns, remotePlayer.totalRuns),
            unlockedBusIds: Array.from(new Set([...local.unlockedBusIds, ...remotePlayer.unlockedBusIds]))
          };
          savePlayer(merged);
          return merged;
        });
      } else {
        syncPlayerToCloud(player);
      }
    });
  }, []);

  useEffect(() => {
    if (screen === 'leaderboard' && isCloudConfigured()) {
      fetchCloudAnalytics().then((summary) => {
        if (summary) setLeaderboardList(summary.topPlayers);
      });
    }
  }, [screen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        setTargetLane((l) => Math.max(0, l - 1));
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        setTargetLane((l) => Math.min(2, l + 1));
      } else if (e.key === ' ') {
        setNitroActive(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') setNitroActive(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [screen]);

  useEffect(() => {
    if (screen !== 'playing') return;
    const timer = setInterval(() => {
      setNitroFuel((prev) => {
        if (nitroActive) {
          if (prev <= 2) {
            setNitroActive(false);
            return 0;
          }
          return prev - 4;
        }
        return Math.min(100, prev + 1.5);
      });
    }, 100);
    return () => clearInterval(timer);
  }, [screen, nitroActive]);

  const activeBuses = settings.buses.filter((b) => b.enabled);
  const currentBus =
    activeBuses.find((b) => b.id === player.selectedBusId) || activeBuses[0] || settings.buses[0];

  const startRace = (provider?: PlayerProfile['provider']) => {
    const updated = provider ? { ...player, provider } : player;
    setPlayer(updated);
    savePlayer(updated);
    syncPlayerToCloud(updated);

    setScore(0);
    setTargetLane(1);
    setNitroFuel(100);
    setNitroActive(false);
    setScreen('playing');
  };

  const handleCrash = () => {
    setNitroActive(false);
    const jokes = t.crashJokes.split('|');
    setCrashJoke(jokes[Math.floor(Math.random() * jokes.length)]);

    const newHigh = Math.max(player.highScore, score);
    const newPrestige = Math.max(player.prestigeLevel, 1 + Math.floor(newHigh / settings.prestigeThreshold));
    const updated: PlayerProfile = {
      ...player,
      highScore: newHigh,
      prestigeLevel: newPrestige,
      totalRuns: player.totalRuns + 1
    };
    setPlayer(updated);
    savePlayer(updated);
    syncPlayerToCloud(updated);
    setScreen('crashed');
  };

  const handleCoinCollect = () => {
    setPlayer((prev) => {
      const updated = { ...prev, coins: prev.coins + settings.coinValue };
      savePlayer(updated);
      return updated;
    });
  };

  const openAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setShowAdmin(true);
  };

  const closeAdmin = () => {
    window.history.pushState({}, '', '/');
    setShowAdmin(false);
  };

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-gray-950"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (screen !== 'playing' || touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(dx) > 36) {
          if (dx > 0) setTargetLane((l) => Math.min(2, l + 1));
          else setTargetLane((l) => Math.max(0, l - 1));
        }
        touchStartX.current = null;
      }}
    >
      <div className="absolute inset-0">
        <GameCanvas
          bus={currentBus}
          settings={settings}
          targetLane={targetLane}
          nitroActive={nitroActive}
          isPlaying={screen === 'playing'}
          onScoreTick={(pts) => setScore((s) => s + pts)}
          onCoinCollect={handleCoinCollect}
          onCrash={handleCrash}
        />
      </div>

      <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-1 bg-gray-950/75 backdrop-blur px-2 py-1 rounded-full border border-white/15">
          {(['ar', 'he', 'en'] as Lang[]).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                lang === l ? 'bg-yellow-400 text-gray-950' : 'text-gray-300'
              }`}
            >
              {l === 'ar' ? 'عربي' : l === 'he' ? 'עברית' : 'EN'}
            </button>
          ))}
        </div>

        {!settings.hideAdminButton && (
          <button
            onClick={openAdmin}
            className="flex items-center gap-1.5 bg-gray-950/80 backdrop-blur border border-yellow-400/50 text-yellow-400 px-3 py-1.5 rounded-full text-xs font-bold shadow"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{t.adminPanel}</span>
          </button>
        )}
      </div>

      {screen === 'login' && (
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-gray-950 via-gray-950/65 to-transparent flex flex-col items-center justify-end pb-10 px-6">
          <div className="text-center mb-5">
            <span className="inline-block bg-yellow-400 text-gray-950 font-black text-xs px-3 py-1 rounded-full mb-2 shadow">
              RAHATBUS 3D • خط رهط
            </span>
            <h1
              onClick={() => {
                const now = Date.now();
                if (now - titleTapCountRef.current.lastTap < 800) {
                  titleTapCountRef.current.count += 1;
                } else {
                  titleTapCountRef.current.count = 1;
                }
                titleTapCountRef.current.lastTap = now;
                if (titleTapCountRef.current.count >= 5) {
                  titleTapCountRef.current.count = 0;
                  openAdmin();
                }
              }}
              className="calligraphy-title text-6xl text-yellow-400 drop-shadow-[0_4px_18px_rgba(250,204,21,0.45)] py-1 cursor-pointer"
            >
              {t.title}
            </h1>
            <p className="text-sm text-gray-200 font-bold mt-1">{t.subtitle}</p>
          </div>

          <div className="w-full max-w-xs space-y-2.5">
            <input
              value={player.name}
              onChange={(e) => {
                const updated = { ...player, name: e.target.value };
                setPlayer(updated);
                savePlayer(updated);
              }}
              placeholder={t.driverNamePlaceholder}
              className="w-full bg-gray-900/90 border border-yellow-400/40 rounded-2xl px-4 py-2.5 text-center text-sm font-bold text-white focus:outline-none focus:border-yellow-400"
            />

            <button
              onClick={() => startRace('guest')}
              className="w-full bg-yellow-400 hover:bg-yellow-300 text-gray-950 font-black py-3.5 rounded-2xl text-base shadow-lg shadow-yellow-400/25 transition active:scale-95"
            >
              {t.playNow}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setScreen('garage')}
                className="bg-white/10 backdrop-blur border border-yellow-400/40 text-yellow-300 font-bold py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
              >
                <Bus className="w-4 h-4" />
                <span>{t.garage} ({currentBus.lineNumber})</span>
              </button>
              <button
                onClick={() => setScreen('leaderboard')}
                className="bg-white/10 backdrop-blur border border-yellow-400/40 text-yellow-300 font-bold py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
              >
                <Medal className="w-4 h-4" />
                <span>{t.leaderboard}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => startRace('apple')}
                className="bg-white text-gray-950 font-bold py-2.5 rounded-xl text-xs"
              >
                {t.appleLogin}
              </button>
              <button
                onClick={() => startRace('google')}
                className="bg-gray-900 border border-gray-700 text-white font-bold py-2.5 rounded-xl text-xs"
              >
                {t.googleLogin}
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'leaderboard' && (
        <div className="absolute inset-0 z-20 bg-gray-950/90 backdrop-blur flex flex-col justify-between p-6 pt-16">
          <div className="max-w-md mx-auto w-full space-y-3 overflow-y-auto">
            <h2 className="text-xl font-black text-yellow-400 flex items-center gap-2">
              <Medal className="w-6 h-6" />
              <span>{t.leaderboard}</span>
            </h2>
            {(leaderboardList.length > 0 ? leaderboardList : [player]).map((p, idx) => (
              <div
                key={p.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                  p.id === player.id ? 'bg-yellow-400/15 border-yellow-400' : 'bg-gray-900 border-gray-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-yellow-400 text-gray-950 font-black text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-bold text-sm">{p.name}</p>
                    <p className="text-[11px] text-gray-400">Prestige Lv.{p.prestigeLevel}</p>
                  </div>
                </div>
                <span className="font-black text-yellow-400">{p.highScore}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => setScreen('login')}
            className="max-w-md mx-auto w-full bg-yellow-400 text-gray-950 font-black py-3 rounded-2xl"
          >
            {t.backToGame}
          </button>
        </div>
      )}

      {screen === 'garage' && (
        <div className="absolute inset-0 z-20 bg-gray-950/90 backdrop-blur flex flex-col justify-between p-6 pt-16">
          <div className="max-w-md mx-auto w-full space-y-3 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-yellow-400">{t.garage}</h2>
              <span className="text-sm font-bold text-yellow-300">{player.coins} 🪙</span>
            </div>
            {activeBuses.map((b) => {
              const unlocked = player.unlockedBusIds.includes(b.id);
              const selected = player.selectedBusId === b.id;
              return (
                <div
                  key={b.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between ${
                    selected ? 'bg-yellow-400/15 border-yellow-400' : 'bg-gray-900 border-gray-800'
                  }`}
                >
                  <div>
                    <span className="text-xs bg-yellow-400 text-gray-950 font-black px-2 py-0.5 rounded">
                      خط {b.lineNumber}
                    </span>
                    <p className="font-bold mt-1">
                      {lang === 'ar' ? b.nameAr : lang === 'he' ? b.nameHe : b.nameEn}
                    </p>
                    <p className="text-xs text-gray-400">Speed: {b.speed} • Nitro: {b.nitroBoost}x</p>
                  </div>
                  {unlocked ? (
                    <button
                      onClick={() => {
                        const updated = { ...player, selectedBusId: b.id };
                        setPlayer(updated);
                        savePlayer(updated);
                        syncPlayerToCloud(updated);
                      }}
                      className="bg-yellow-400 text-gray-950 font-bold px-4 py-2 rounded-xl text-xs"
                    >
                      {selected ? '✓' : t.select}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        if (player.coins >= b.price) {
                          const updated: PlayerProfile = {
                            ...player,
                            coins: player.coins - b.price,
                            unlockedBusIds: [...player.unlockedBusIds, b.id],
                            selectedBusId: b.id
                          };
                          setPlayer(updated);
                          savePlayer(updated);
                          syncPlayerToCloud(updated);
                        }
                      }}
                      className="bg-white text-gray-950 font-bold px-3.5 py-2 rounded-xl text-xs"
                    >
                      {t.buy} ({b.price} 🪙)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            onClick={() => setScreen('login')}
            className="max-w-md mx-auto w-full bg-yellow-400 text-gray-950 font-black py-3 rounded-2xl"
          >
            {t.backToGame}
          </button>
        </div>
      )}

      {screen === 'playing' && (
        <>
          <div className="absolute top-14 inset-x-4 z-10 flex items-center justify-between pointer-events-none">
            <div className="bg-gray-950/75 backdrop-blur border border-yellow-400/40 px-3.5 py-1.5 rounded-2xl">
              <p className="text-[10px] text-gray-300">{t.score}</p>
              <p className="text-xl font-black text-yellow-400">{score}</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="bg-gray-950/75 backdrop-blur border border-white/15 px-3 py-1.5 rounded-2xl flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-yellow-400" />
                <span className="font-black text-sm">{player.coins}</span>
              </div>
              <div className="bg-gray-950/75 backdrop-blur border border-white/15 px-3 py-1.5 rounded-2xl flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-yellow-400" />
                <span className="font-black text-xs">Lv.{player.prestigeLevel}</span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-7 inset-x-5 z-10 flex items-center justify-between">
            <button
              onPointerDown={() => setTargetLane((l) => Math.max(0, l - 1))}
              className="w-16 h-16 rounded-2xl bg-gray-950/70 backdrop-blur border-2 border-white/25 flex items-center justify-center active:scale-90"
            >
              <ChevronLeft className="w-8 h-8 text-white" />
            </button>

            <button
              onPointerDown={() => nitroFuel > 15 && setNitroActive(true)}
              onPointerUp={() => setNitroActive(false)}
              onPointerLeave={() => setNitroActive(false)}
              className={`px-6 py-3.5 rounded-2xl font-black flex flex-col items-center border-2 shadow-lg transition active:scale-95 ${
                nitroActive
                  ? 'bg-sky-500 border-white text-white shadow-sky-400/50'
                  : 'bg-yellow-400 border-white text-gray-950 shadow-yellow-400/40'
              }`}
            >
              <div className="flex items-center gap-1 text-sm">
                <Flame className="w-4 h-4" />
                <span>{t.nitro}</span>
              </div>
              <div className="w-20 h-1.5 bg-gray-950/30 rounded-full overflow-hidden mt-1">
                <div className="h-full bg-gray-950" style={{ width: `${nitroFuel}%` }} />
              </div>
            </button>

            <button
              onPointerDown={() => setTargetLane((l) => Math.min(2, l + 1))}
              className="w-16 h-16 rounded-2xl bg-gray-950/70 backdrop-blur border-2 border-white/25 flex items-center justify-center active:scale-90"
            >
              <ChevronRight className="w-8 h-8 text-white" />
            </button>
          </div>
        </>
      )}

      {screen === 'crashed' && (
        <div className="absolute inset-0 z-20 bg-gray-950/85 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-gray-900 border-2 border-yellow-400 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <div className="text-5xl">🐪🚌💥</div>
            <h2 className="text-2xl font-black text-yellow-400">{t.crashTitle}</h2>
            <p className="text-sm text-gray-200 bg-gray-800/80 rounded-2xl p-3 font-bold leading-relaxed">
              "{crashJoke}"
            </p>
            <div className="flex justify-around bg-gray-950 rounded-2xl py-3">
              <div>
                <p className="text-xs text-gray-400">{t.score}</p>
                <p className="text-xl font-black text-yellow-400">{score}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Best</p>
                <p className="text-xl font-black text-white">{player.highScore}</p>
              </div>
            </div>

            <button
              onClick={() => startRace()}
              className="w-full bg-yellow-400 text-gray-950 font-black py-3.5 rounded-2xl flex items-center justify-center gap-2 text-base"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{t.retry}</span>
            </button>

            {settings.admob.enabled && settings.admob.rewardedEnabled && (
              <button
                onClick={() => setScreen('playing')}
                className="w-full bg-sky-500 text-white font-bold py-2.5 rounded-2xl text-xs"
              >
                {t.reviveAd}
              </button>
            )}

            <button
              onClick={() => setScreen('login')}
              className="text-xs text-gray-400 underline"
            >
              {t.title}
            </button>
          </div>
        </div>
      )}

      {settings.admob.enabled && settings.admob.bannerEnabled && !showAdmin && (
        <div className="absolute bottom-0 inset-x-0 z-30 bg-gray-900 border-t border-yellow-400/30 text-center py-1 text-[10px] text-gray-300">
          AdMob Banner Active ({settings.admob.bannerUnitId || 'Test Unit'})
        </div>
      )}

      {showAdmin && !adminAuthed && (
        <AdminAuthGate
          settingsPinHash={settings.adminPinHash}
          onAuthenticated={() => setAdminAuthed(true)}
          onCancel={closeAdmin}
        />
      )}

      {showAdmin && adminAuthed && (
        <AdminDashboard
          settings={settings}
          player={player}
          lang={lang}
          onSaveSettings={(next) => {
            setSettings(next);
            saveSettings(next);
          }}
          onClose={() => {
            setAdminAuthed(isAdminUnlockedInSession());
            closeAdmin();
          }}
        />
      )}
    </div>
  );
};

export default App;
