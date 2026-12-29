import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BusModel } from '../types/busTypes';
import { buildMetallicGreyBusMesh, BuiltBus3D } from '../engine/buildBusMesh';
import { soundEngine } from '../engine/soundEffects';

interface Props {
  bus: BusModel;
  coins: number;
  soundEnabled: boolean;
  adMobEnabled: boolean;
  onAddCoinsAndScore: (addedCoins: number, distanceMeters: number) => void;
  onExitToMenu: () => void;
  onOpenAdmin: () => void;
  onOpenLeaderboard: () => void;
}

const STATION_Z_LIST = [-220, -540, -880, -1240, -1600, -1980, -2360];
const STATION_NAMES = [
  'محطة المركز 01',
  'محطة السوق 02',
  'محطة الجامعة 03',
  'المحطة الرئيسية 04',
  'محطة المنتزه 05',
  'محطة المجمع 06',
  'محطة البوابة 07'
];

export const BusDriving3DView: React.FC<Props> = ({
  bus,
  coins,
  soundEnabled,
  adMobEnabled,
  onAddCoinsAndScore,
  onExitToMenu,
  onOpenAdmin,
  onOpenLeaderboard
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [speedKmh, setSpeedKmh] = useState(0);
  const [passengers, setPassengers] = useState(18);
  const [nextStopMeters, setNextStopMeters] = useState(220);
  const [nextStopName, setNextStopName] = useState(STATION_NAMES[0]);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [gear, setGear] = useState<'P' | 'R' | 'N' | 'D'>('D');
  const [cameraMode, setCameraMode] = useState<number>(0); // 0: 3rd person, 1: close, 2: side livery, 3: top
  const [hazardsOn, setHazardsOn] = useState(false);
  const [stationPrompt, setStationPrompt] = useState<string>('');
  const [steerVisualDeg, setSteerVisualDeg] = useState(0);

  const controlsRef = useRef({
    gas: false,
    brake: false,
    steer: 0, // 1 left, -1 right
    doorsOpen: false,
    gear: 'D' as 'P' | 'R' | 'N' | 'D',
    cameraMode: 0,
    hazardsOn: false
  });

  const simRef = useRef({
    velocity: 0,
    distanceMeters: 0,
    passengers: 18,
    servedStations: new Set<number>()
  });

  useEffect(() => {
    controlsRef.current.doorsOpen = doorsOpen;
  }, [doorsOpen]);

  useEffect(() => {
    controlsRef.current.gear = gear;
  }, [gear]);

  useEffect(() => {
    controlsRef.current.cameraMode = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    controlsRef.current.hazardsOn = hazardsOn;
  }, [hazardsOn]);

  // دعم لوحة المفاتيح للحاسوب بالإضافة لأزرار اللمس للآيفون
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') controlsRef.current.gas = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === ' ') controlsRef.current.brake = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') controlsRef.current.steer = 1;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') controlsRef.current.steer = -1;
      if (e.key === 'h' || e.key === 'H') soundEngine.playHorn(soundEnabled);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') controlsRef.current.gas = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === ' ') controlsRef.current.brake = false;
      if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D'].includes(e.key)) controlsRef.current.steer = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [soundEnabled]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#87bce8');
    scene.fog = new THREE.Fog('#9bc7eb', 110, 360);

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 500);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // الإضاءة النهارية الواقعية
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sun.position.set(35, 60, 40);
    sun.castShadow = true;
    scene.add(sun);

    // الأرضية العشبية والطريق الأسفلتي والأرصفة
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 3400),
      new THREE.MeshStandardMaterial({ color: 0x4d6b53, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.05, -1500);
    scene.add(grass);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 3400),
      new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, -1500);
    road.receiveShadow = true;
    scene.add(road);

    // خطوط المسارات البيضاء المتقطعة
    const dashGeo = new THREE.PlaneGeometry(0.18, 4.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let z = 10; z > -2800; z -= 11) {
      [-2.6, 2.6].forEach((laneX) => {
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(laneX, 0.025, z);
        scene.add(dash);
      });
    }

    // الأرصفة على الجانبين
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 });
    [-9.8, 9.8].forEach((sx) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 3400), sidewalkMat);
      sw.position.set(sx, 0.12, -1500);
      scene.add(sw);
    });

    // المباني والأشجار على جانبي الطريق لإعطاء عمق مدينة حقيقي
    const buildingColors = [0xd6d3d1, 0xcbd5e1, 0xe2e8f0, 0xbfd4e8];
    const treeCrownMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.85 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037 });

    for (let z = 0; z > -2700; z -= 38) {
      [-18, 18].forEach((bx, idx) => {
        const bHeight = 14 + ((Math.abs(z) + idx * 7) % 18);
        const bMat = new THREE.MeshStandardMaterial({
          color: buildingColors[Math.abs(z / 38 + idx) % buildingColors.length],
          roughness: 0.7
        });
        const bMesh = new THREE.Mesh(new THREE.BoxGeometry(10, bHeight, 22), bMat);
        bMesh.position.set(bx, bHeight / 2, z);
        scene.add(bMesh);

        // أشجار الرصيف
        const treeX = bx > 0 ? 10.6 : -10.6;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 8), trunkMat);
        trunk.position.set(treeX, 1.3, z + 14);
        scene.add(trunk);

        const crown = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 2.4), treeCrownMat);
        crown.position.set(treeX, 3.3, z + 14);
        scene.add(crown);
      });
    }

    // محطات الحافلات الزجاجية والمربع الأصفر والركاب المنتظرون
    const stationPassengerGroups: Map<number, THREE.Group> = new Map();
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
    const shelterGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a4c,
      transparent: true,
      opacity: 0.68,
      metalness: 0.5,
      roughness: 0.15
    });

    STATION_Z_LIST.forEach((sz, idx) => {
      // تخطيط المربع الأصفر لموقف الحافلة على الأسفلت
      const bayBorder = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 14), yellowLineMat);
      bayBorder.rotation.x = -Math.PI / 2;
      bayBorder.position.set(5.9, 0.022, sz);
      scene.add(bayBorder);

      const bayInner = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 13.5),
        new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.85 })
      );
      bayInner.rotation.x = -Math.PI / 2;
      bayInner.position.set(5.9, 0.026, sz);
      scene.add(bayInner);

      // مظلة المحطة على الرصيف الأيمن
      const shelter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.7, 5.2), shelterGlassMat);
      shelter.position.set(9.3, 1.55, sz);
      scene.add(shelter);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.14, 5.6),
        new THREE.MeshStandardMaterial({ color: 0x475569 })
      );
      roof.position.set(9.1, 2.95, sz);
      scene.add(roof);

      // مجسمات مبسطة للركاب المنتظرين في المحطة
      const paxGroup = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const person = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.22, 1.15, 10),
          new THREE.MeshStandardMaterial({ color: p === 0 ? 0x2563eb : p === 1 ? 0x16a34a : 0xd97706 })
        );
        body.position.y = 0.8;
        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.28, 0.28),
          new THREE.MeshStandardMaterial({ color: 0xf1c27d })
        );
        head.position.y = 1.55;
        person.add(body);
        person.add(head);
        person.position.set(8.35, 0.12, sz - 1.4 + p * 1.35);
        paxGroup.add(person);
      }
      scene.add(paxGroup);
      stationPassengerGroups.set(idx, paxGroup);
    });

    // سيارات مرور متحركة في المسارات المجاورة
    const trafficCars: { mesh: THREE.Group; speed: number }[] = [];
    const carColors = [0xe11d48, 0x2563eb, 0xf8fafc, 0x0f172a];
    for (let i = 0; i < 10; i++) {
      const car = new THREE.Group();
      const cBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.8, 4.2),
        new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], metalness: 0.4, roughness: 0.3 })
      );
      cBody.position.y = 0.6;
      const cCabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.6, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      cCabin.position.y = 1.25;
      car.add(cBody);
      car.add(cCabin);
      const lane = i % 2 === 0 ? -5.2 : 0.0;
      car.position.set(lane, 0, -90 - i * 210);
      scene.add(car);
      trafficCars.push({ mesh: car, speed: 0.22 + (i % 3) * 0.05 });
    }

    // بناء الحافلة الرصاصية المعدنية المختارة
    const busHolder = new THREE.Group();
    busHolder.position.set(5.2, 0, 0);
    scene.add(busHolder);

    const builtBusRef: { current: BuiltBus3D | null } = { current: null };
    const attachBus = (logoImg?: HTMLImageElement | null) => {
      busHolder.clear();
      const created = buildMetallicGreyBusMesh(bus, logoImg);
      builtBusRef.current = created;
      busHolder.add(created.root);
    };

    if (bus.livery.logoImageURL) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => attachBus(img);
      img.onerror = () => attachBus(null);
      img.src = bus.livery.logoImageURL;
    } else {
      attachBus(null);
    }

    const maxVel = bus.maxSpeedKmh / 145;
    let frameCount = 0;
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      frameCount++;

      const ctrl = controlsRef.current;
      const sim = simRef.current;

      // فيزياء التسارع والمكابح والأبواب
      if (ctrl.doorsOpen || ctrl.gear === 'P') {
        sim.velocity *= 0.88;
        if (Math.abs(sim.velocity) < 0.003) sim.velocity = 0;
      } else if (ctrl.gas && ctrl.gear !== 'N') {
        const dir = ctrl.gear === 'R' ? -0.35 : 1.0;
        sim.velocity = Math.max(-0.28, Math.min(maxVel, sim.velocity + 0.0095 * dir));
      } else if (ctrl.brake) {
        sim.velocity *= 0.91;
        if (Math.abs(sim.velocity) < 0.004) sim.velocity = 0;
      } else {
        sim.velocity *= 0.991;
        if (Math.abs(sim.velocity) < 0.002) sim.velocity = 0;
      }

      // حركة الحافلة على الطريق وتدوير العجلات
      if (Math.abs(sim.velocity) > 0.001) {
        busHolder.position.z -= sim.velocity;
        const steerPower = (bus.handling / 100) * 0.115 * Math.min(Math.abs(sim.velocity) * 2.4, 1.0);
        busHolder.position.x = Math.max(-6.4, Math.min(6.4, busHolder.position.x - ctrl.steer * steerPower));
        busHolder.rotation.y = THREE.MathUtils.lerp(busHolder.rotation.y, ctrl.steer * 0.06, 0.12);

        if (builtBusRef.current) {
          builtBusRef.current.wheels.forEach((w) => {
            w.rotation.x -= sim.velocity * 0.65;
          });
        }
      } else {
        busHolder.rotation.y = THREE.MathUtils.lerp(busHolder.rotation.y, 0, 0.15);
      }

      // حركة فتح وإغلاق الباب الجانبي والغمازات
      if (builtBusRef.current) {
        const targetDoorZ = ctrl.doorsOpen ? -0.35 : -1.15;
        const targetDoorX = ctrl.doorsOpen ? 2.55 / 2 + 0.12 : 2.55 / 2 + 0.01;
        builtBusRef.current.doorPanel.position.z = THREE.MathUtils.lerp(builtBusRef.current.doorPanel.position.z, targetDoorZ, 0.14);
        builtBusRef.current.doorPanel.position.x = THREE.MathUtils.lerp(builtBusRef.current.doorPanel.position.x, targetDoorX, 0.14);

        const blink = ctrl.hazardsOn && Math.floor(frameCount / 18) % 2 === 0;
        builtBusRef.current.hazardLights.forEach((hl) => {
          hl.visible = blink;
        });
      }

      // حركة سيارات المرور وإعادة تدويرها أمام الحافلة
      trafficCars.forEach((tc) => {
        tc.mesh.position.z -= tc.speed;
        if (tc.mesh.position.z > busHolder.position.z + 45) {
          tc.mesh.position.z = busHolder.position.z - 280;
        }
      });

      // إعادة تدوير المسار عند نهاية الطريق لاستمرار القيادة بلا حدود
      if (busHolder.position.z < -2480) {
        busHolder.position.z = -40;
        sim.servedStations.clear();
        stationPassengerGroups.forEach((g) => {
          g.visible = true;
        });
      }

      // تحديث كاميرا المنظور الثالث وزوايا المشاهدة
      const bx = busHolder.position.x;
      const bz = busHolder.position.z;
      if (ctrl.cameraMode === 0) {
        // المنظور الثالث القياسي المطابق للصورة
        camera.position.lerp(new THREE.Vector3(bx - 3.6, 5.4, bz + 14.2), 0.14);
        camera.lookAt(bx + 0.8, 1.8, bz - 4.5);
      } else if (ctrl.cameraMode === 1) {
        // منظور ثالث قريب
        camera.position.lerp(new THREE.Vector3(bx - 1.2, 4.1, bz + 10.6), 0.16);
        camera.lookAt(bx, 1.9, bz - 6);
      } else if (ctrl.cameraMode === 2) {
        // منظور جانبي لإبراز اللون الرصاصي والشعار والأقواس أثناء الحركة
        camera.position.lerp(new THREE.Vector3(bx + 10.5, 2.8, bz + 4.2), 0.14);
        camera.lookAt(bx, 1.8, bz - 0.5);
      } else {
        // منظور علوي
        camera.position.lerp(new THREE.Vector3(bx, 22, bz + 6), 0.14);
        camera.lookAt(bx, 0, bz - 8);
      }

      // فحص القرب من محطات الركاب وتحديث واجهة HUD كل بضع إطارات
      if (frameCount % 4 === 0) {
        const kmh = Math.round(Math.abs(sim.velocity) * 145);
        sim.distanceMeters = Math.max(sim.distanceMeters, Math.round(Math.abs(bz)));
        setSpeedKmh(kmh);
        setSteerVisualDeg(-ctrl.steer * 38);

        let nearestIdx = 0;
        let minAbsDist = 99999;
        STATION_Z_LIST.forEach((sz, idx) => {
          const d = Math.round(Math.abs(sz - bz));
          if (d < minAbsDist) {
            minAbsDist = d;
            nearestIdx = idx;
          }
        });

        setNextStopMeters(minAbsDist);
        setNextStopName(STATION_NAMES[nearestIdx]);

        const inStopBay = minAbsDist <= 16 && busHolder.position.x > 2.4;
        if (inStopBay && !sim.servedStations.has(nearestIdx)) {
          if (kmh <= 3 && ctrl.doorsOpen) {
            sim.servedStations.add(nearestIdx);
            const boarded = Math.min(bus.passengerCapacity - sim.passengers, 5);
            sim.passengers += boarded;
            setPassengers(sim.passengers);
            const paxGrp = stationPassengerGroups.get(nearestIdx);
            if (paxGrp) paxGrp.visible = false;
            soundEngine.playPassengerReward(soundEnabled);
            onAddCoinsAndScore(120, sim.distanceMeters);
            setStationPrompt('تم صعود الركاب بنجاح! (+120$) أغلق الباب للانطلاق');
          } else {
            setStationPrompt(kmh <= 3 ? 'اضغط زر الباب الأخضر لصعود الركاب' : 'خفّف السرعة وتوقف داخل المربع الأصفر');
          }
        } else {
          setStationPrompt('');
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [bus, soundEnabled]);

  const toggleDoors = () => {
    if (speedKmh > 4) {
      setStationPrompt('يجب التوقف أولاً قبل فتح أبواب الحافلة!');
      return;
    }
    soundEngine.playDoorChime(soundEnabled);
    setDoorsOpen((prev) => !prev);
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', direction: 'ltr' }}>
      {/* مشهد WebGL ثلاثي الأبعاد */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* الشريط العلوي المطابق لواجهة الآيفون */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 14,
          right: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          pointerEvents: 'none'
        }}
      >
        {/* يسار الشاشة: أزرار الإيقاف والكاميرا ومعلومات الركاب والرصيد */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'auto' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => {
                onAddCoinsAndScore(0, simRef.current.distanceMeters);
                onExitToMenu();
              }}
              style={circleTopBtnStyle}
              title="القائمة الرئيسية"
            >
              ⏸
            </button>
            <button
              onClick={() => setCameraMode((m) => (m + 1) % 4)}
              style={circleTopBtnStyle}
              title="تغيير زاوية الكاميرا"
            >
              🎥
            </button>
            <button
              onClick={onOpenAdmin}
              style={{
                ...circleTopBtnStyle,
                width: 'auto',
                padding: '0 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700
              }}
            >
              ⚙️ لوحة التحكم
            </button>
          </div>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.76)',
              backdropFilter: 'blur(8px)',
              padding: '10px 14px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#f8fafc',
              fontSize: 13,
              fontWeight: 700,
              display: 'flex',
              flexDirection: 'column',
              gap: 5
            }}
          >
            <div>👥 PASSENGERS: {passengers} / {bus.passengerCapacity}</div>
            <div style={{ color: '#4ade80' }}>💵 ${coins.toLocaleString()}</div>
            <div style={{ color: '#38bdf8' }}>📍 {nextStopName} ({nextStopMeters}m)</div>
          </div>

          {stationPrompt && (
            <div
              style={{
                background: 'rgba(22, 163, 74, 0.92)',
                color: '#fff',
                padding: '8px 14px',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 800,
                direction: 'rtl'
              }}
            >
              {stationPrompt}
            </div>
          )}
        </div>

        {/* وسط الشاشة: إعلان AdMob التجريبي القابل للإيقاف من لوحة التحكم */}
        {adMobEnabled && (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.82)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              borderRadius: 10,
              padding: '6px 14px',
              fontSize: 11,
              color: '#fde047',
              pointerEvents: 'auto',
              textAlign: 'center'
            }}
          >
            AdMob Live Placement • {bus.routeLabel}
          </div>
        )}

        {/* يمين الشاشة: خريطة الرادار الدائرية وزر Game Center */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, pointerEvents: 'auto' }}>
          <button
            onClick={onOpenLeaderboard}
            style={{
              background: 'rgba(15, 23, 42, 0.8)',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: 999,
              padding: '5px 12px',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            🏆 Game Center
          </button>

          <div
            style={{
              width: 102,
              height: 102,
              borderRadius: '50%',
              background: 'rgba(15, 23, 42, 0.82)',
              border: '3px solid rgba(148, 163, 184, 0.6)',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <div style={{ width: 5, height: '100%', background: '#facc15', opacity: 0.85 }} />
            <div
              style={{
                position: 'absolute',
                top: Math.max(12, Math.min(46, 50 - nextStopMeters / 6)),
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: '#43b047',
                border: '2px solid #fff'
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 24,
                color: '#38bdf8',
                fontSize: 18,
                fontWeight: 900
              }}
            >
              ▲
            </div>
          </div>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              padding: '3px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 800
            }}
          >
            {speedKmh} km/h
          </div>
        </div>
      </div>

      {/* أزرار القيادة السفلية (التوجيه + عداد السرعة + الأبواب والدواسات) */}
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          pointerEvents: 'none'
        }}
      >
        {/* يسار أسفل: بوق، غمازات، مقود وأزرار يمين/يسار */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, pointerEvents: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                onClick={() => soundEngine.playHorn(soundEnabled)}
                style={smallActionBtnStyle}
                title="بوق الحافلة"
              >
                📯
              </button>
              <button
                onClick={() => setHazardsOn((h) => !h)}
                style={{
                  ...smallActionBtnStyle,
                  borderColor: hazardsOn ? '#f97316' : 'rgba(255,255,255,0.25)',
                  background: hazardsOn ? 'rgba(249, 115, 22, 0.35)' : 'rgba(15,23,42,0.72)'
                }}
                title="إشارات التحذير"
              >
                ⚠️
              </button>
            </div>

            {/* مقود مرئي يتفاعل مع الانعطاف */}
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                border: '7px solid rgba(226, 232, 240, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `rotate(${steerVisualDeg}deg)`,
                transition: 'transform 0.1s ease-out'
              }}
            >
              <div style={{ width: '100%', height: 6, background: 'rgba(226, 232, 240, 0.55)' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onPointerDown={() => { controlsRef.current.steer = 1; }}
              onPointerUp={() => { controlsRef.current.steer = 0; }}
              onPointerLeave={() => { controlsRef.current.steer = 0; }}
              style={steerBtnStyle}
            >
              ◀
            </button>
            <button
              onPointerDown={() => { controlsRef.current.steer = -1; }}
              onPointerUp={() => { controlsRef.current.steer = 0; }}
              onPointerLeave={() => { controlsRef.current.steer = 0; }}
              style={steerBtnStyle}
            >
              ▶
            </button>
          </div>
        </div>

        {/* وسط أسفل: لوحة السرعة الرقمية والغيار والمسافة للمحطة */}
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.84)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 16,
            padding: '10px 22px',
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            pointerEvents: 'auto'
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 900 }}>{speedKmh}</div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>km/h</div>
          </div>
          <div style={{ width: 1, height: 30, background: 'rgba(255,255,255,0.2)' }} />
          <div style={{ fontSize: 26, fontWeight: 900, color: '#facc15' }}>{gear}</div>
          <div style={{ width: 1, height: 30, background: 'rgba(255,255,255,0.2)' }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 17, fontWeight: 800 }}>{nextStopMeters}m</div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>TO STOP</div>
          </div>
        </div>

        {/* يمين أسفل: مبدل الغيارات + زر فتح الباب + الفرامل والبنزين */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, pointerEvents: 'auto' }}>
          <button
            onClick={toggleDoors}
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              border: '2px solid #fff',
              background: doorsOpen ? '#f97316' : '#22c55e',
              color: '#0f172a',
              fontSize: 22,
              fontWeight: 900,
              cursor: 'pointer'
            }}
            title="فتح / إغلاق أبواب الركاب"
          >
            🚪
          </button>

          <button
            onPointerDown={() => { controlsRef.current.brake = true; }}
            onPointerUp={() => { controlsRef.current.brake = false; }}
            onPointerLeave={() => { controlsRef.current.brake = false; }}
            style={{
              width: 62,
              height: 62,
              borderRadius: 14,
              border: '2px solid rgba(255,255,255,0.4)',
              background: 'linear-gradient(180deg, #ef4444, #991b1b)',
              color: '#fff',
              fontWeight: 900,
              fontSize: 13,
              cursor: 'pointer'
            }}
          >
            فرامل
          </button>

          <button
            onPointerDown={() => { controlsRef.current.gas = true; }}
            onPointerUp={() => { controlsRef.current.gas = false; }}
            onPointerLeave={() => { controlsRef.current.gas = false; }}
            style={{
              width: 64,
              height: 92,
              borderRadius: 14,
              border: '2px solid rgba(255,255,255,0.55)',
              background: 'linear-gradient(180deg, #e2e8f0, #94a3b8)',
              color: '#0f172a',
              fontWeight: 900,
              fontSize: 14,
              cursor: 'pointer'
            }}
          >
            بنزين
          </button>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(15, 23, 42, 0.82)',
              borderRadius: 999,
              padding: 4,
              border: '1px solid rgba(255,255,255,0.2)',
              gap: 4
            }}
          >
            {(['P', 'R', 'N', 'D'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGear(g)}
                style={{
                  width: 30,
                  height: 28,
                  borderRadius: '50%',
                  border: 'none',
                  background: gear === g ? '#38bdf8' : 'transparent',
                  color: gear === g ? '#0f172a' : '#cbd5e1',
                  fontWeight: 900,
                  fontSize: 12,
                  cursor: 'pointer'
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const circleTopBtnStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: '50%',
  border: '1px solid rgba(255,255,255,0.25)',
  background: 'rgba(15, 23, 42, 0.75)',
  color: '#fff',
  fontSize: 16,
  cursor: 'pointer'
};

const smallActionBtnStyle: React.CSSProperties = {
  width: 42,
  height: 42,
  borderRadius: '50%',
  border: '1px solid rgba(255,255,255,0.25)',
  background: 'rgba(15, 23, 42, 0.72)',
  color: '#fff',
  fontSize: 17,
  cursor: 'pointer'
};

const steerBtnStyle: React.CSSProperties = {
  width: 64,
  height: 64,
  borderRadius: '50%',
  border: '2px solid rgba(255,255,255,0.38)',
  background: 'rgba(15, 23, 42, 0.76)',
  color: '#fff',
  fontSize: 22,
  fontWeight: 900,
  cursor: 'pointer'
};
