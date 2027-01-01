import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, ContactShadows, Sky } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { BusConfig, GameSettings, ObstacleConfig } from '../types';
import { SmartGLBModel } from './SmartGLBModel';
import { ProceduralBus, ProceduralObstacle } from './ProceduralMeshes';

const LANES = [-2.6, 0, 2.6];

interface ActiveObstacle {
  id: number;
  lane: number;
  z: number;
  config: ObstacleConfig;
}

interface ActiveCoin {
  id: number;
  lane: number;
  z: number;
}

interface SceneProps {
  bus: BusConfig;
  settings: GameSettings;
  targetLane: number;
  nitroActive: boolean;
  isPlaying: boolean;
  onScoreTick: (points: number) => void;
  onCoinCollect: () => void;
  onCrash: () => void;
}

const RahatHighwayScene: React.FC<SceneProps> = ({
  bus,
  settings,
  targetLane,
  nitroActive,
  isPlaying,
  onScoreTick,
  onCoinCollect,
  onCrash
}) => {
  const busGroupRef = useRef<THREE.Group>(null);
  const roadStripesRef = useRef<THREE.Group>(null);
  const sceneryRef = useRef<THREE.Group>(null);

  const [obstacles, setObstacles] = useState<ActiveObstacle[]>([]);
  const [coins, setCoins] = useState<ActiveCoin[]>([]);

  const nextIdRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const distanceAccRef = useRef(0);

  useEffect(() => {
    if (isPlaying) {
      setObstacles([]);
      setCoins([]);
      spawnTimerRef.current = 0;
      distanceAccRef.current = 0;
      if (busGroupRef.current) {
        busGroupRef.current.position.x = 0;
      }
    }
  }, [isPlaying]);

  const pickObstacle = (): ObstacleConfig | null => {
    const active = settings.obstacles.filter((o) => o.enabled && o.spawnWeight > 0);
    if (active.length === 0) return null;
    const total = active.reduce((acc, o) => acc + o.spawnWeight, 0);
    let r = Math.random() * total;
    for (const item of active) {
      if (r < item.spawnWeight) return item;
      r -= item.spawnWeight;
    }
    return active[0];
  };

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.05);
    const currentSpeed = bus.speed * (nitroActive ? bus.nitroBoost : 1);

    if (busGroupRef.current) {
      const targetX = LANES[targetLane];
      const diff = targetX - busGroupRef.current.position.x;
      busGroupRef.current.position.x += diff * Math.min(1, dt * 11);
      busGroupRef.current.rotation.z = -diff * 0.08;
      busGroupRef.current.rotation.y = -diff * 0.05;
    }

    if (roadStripesRef.current) {
      roadStripesRef.current.position.z = (roadStripesRef.current.position.z + currentSpeed * dt) % 8;
    }

    if (sceneryRef.current) {
      sceneryRef.current.position.z = (sceneryRef.current.position.z + currentSpeed * dt) % 24;
    }

    distanceAccRef.current += currentSpeed * dt;
    if (distanceAccRef.current >= 5) {
      const steps = Math.floor(distanceAccRef.current / 5);
      distanceAccRef.current -= steps * 5;
      onScoreTick(steps * settings.pointsPerMeter);
    }

    spawnTimerRef.current += dt * (currentSpeed / 22);
    if (spawnTimerRef.current >= 1.15) {
      spawnTimerRef.current = 0;
      const laneIdx = Math.floor(Math.random() * 3);
      const chosen = pickObstacle();
      if (chosen) {
        setObstacles((prev) => [
          ...prev,
          { id: nextIdRef.current++, lane: laneIdx, z: -85, config: chosen }
        ]);
      }
      const coinLane = (laneIdx + 1 + Math.floor(Math.random() * 2)) % 3;
      setCoins((prev) => [
        ...prev,
        { id: nextIdRef.current++, lane: coinLane, z: -80 }
      ]);
    }

    const busX = busGroupRef.current ? busGroupRef.current.position.x : LANES[targetLane];

    setObstacles((prev) => {
      const next: ActiveObstacle[] = [];
      let hit = false;
      for (const obs of prev) {
        const newZ = obs.z + currentSpeed * dt;
        const obsX = LANES[obs.lane];
        if (Math.abs(newZ - 0) < 2.35 && Math.abs(obsX - busX) < 1.35) {
          hit = true;
        }
        if (newZ < 14) {
          next.push({ ...obs, z: newZ });
        }
      }
      if (hit) {
        onCrash();
      }
      return next;
    });

    setCoins((prev) => {
      const next: ActiveCoin[] = [];
      for (const c of prev) {
        const newZ = c.z + currentSpeed * dt;
        const coinX = LANES[c.lane];
        if (Math.abs(newZ - 0) < 2.1 && Math.abs(coinX - busX) < 1.35) {
          onCoinCollect();
          continue;
        }
        if (newZ < 12) {
          next.push({ ...c, z: newZ });
        }
      }
      return next;
    });
  });

  return (
    <>
      <Sky sunPosition={[80, 35, -60]} turbidity={6} rayleigh={1.2} />
      <ambientLight intensity={0.65} />
      <directionalLight
        position={[18, 28, 12]}
        intensity={1.65}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <Environment preset="sunset" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -35]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial color="#E5C07B" roughness={0.95} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -35]} receiveShadow>
        <planeGeometry args={[9.2, 160]} />
        <meshStandardMaterial color="#1F2937" roughness={0.82} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.75, 0.02, -35]}>
        <planeGeometry args={[0.35, 160]} />
        <meshStandardMaterial color="#FACC15" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4.75, 0.02, -35]}>
        <planeGeometry args={[0.35, 160]} />
        <meshStandardMaterial color="#FACC15" />
      </mesh>

      <group ref={roadStripesRef}>
        {Array.from({ length: 22 }).map((_, idx) => {
          const z = -110 + idx * 8;
          return (
            <group key={idx}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.3, 0.02, z]}>
                <planeGeometry args={[0.14, 3.2]} />
                <meshStandardMaterial color="#FFFFFF" />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.3, 0.02, z]}>
                <planeGeometry args={[0.14, 3.2]} />
                <meshStandardMaterial color="#FFFFFF" />
              </mesh>
            </group>
          );
        })}
      </group>

      <group ref={sceneryRef}>
        {Array.from({ length: 8 }).map((_, idx) => {
          const z = -115 + idx * 24;
          return (
            <group key={idx}>
              <group position={[-9.5, 0, z]}>
                <SmartGLBModel
                  url={settings.houseGlbUrl}
                  targetSize={5.5}
                  tintColor="#FDE68A"
                  fallback={
                    <group>
                      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
                        <boxGeometry args={[4.4, 3.6, 4.4]} />
                        <meshStandardMaterial color="#F3E5AB" roughness={0.85} />
                      </mesh>
                      <mesh position={[1.1, 2.1, 2.22]}>
                        <boxGeometry args={[0.85, 0.85, 0.06]} />
                        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.6} />
                      </mesh>
                    </group>
                  }
                />
              </group>
              <group position={[5.6, 0, z + 6]}>
                <SmartGLBModel
                  url={idx % 2 === 0 ? '/models/bus_stop.glb' : '/models/traffic_light.glb'}
                  targetSize={3.4}
                  tintColor="#FACC15"
                  fallback={null}
                />
              </group>
              <group position={[8.2, 0, z + 12]}>
                <mesh position={[0, 1.7, 0]} castShadow>
                  <cylinderGeometry args={[0.18, 0.28, 3.4, 8]} />
                  <meshStandardMaterial color="#78350F" />
                </mesh>
                <mesh position={[0, 3.5, 0]} castShadow>
                  <dodecahedronGeometry args={[1.15]} />
                  <meshStandardMaterial color="#15803D" />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>

      <group ref={busGroupRef} position={[0, 0, 0]}>
        <SmartGLBModel
          url={bus.glbUrl}
          targetSize={4.2}
          tintColor={bus.color}
          rotationY={Math.PI}
          fallback={<ProceduralBus color={bus.color} nitroActive={nitroActive} />}
        />
      </group>

      {obstacles.map((obs) => (
        <group
          key={obs.id}
          position={[LANES[obs.lane], 0, obs.z]}
          scale={[obs.config.scale, obs.config.scale, obs.config.scale]}
        >
          <SmartGLBModel
            url={obs.config.glbUrl}
            targetSize={2.3}
            tintColor={obs.config.color}
            fallback={<ProceduralObstacle type={obs.config.type} color={obs.config.color} />}
          />
        </group>
      ))}

      {coins.map((c) => (
        <mesh key={c.id} position={[LANES[c.lane], 0.9, c.z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.14, 20]} />
          <meshStandardMaterial color="#FACC15" emissive="#EAB308" emissiveIntensity={2.2} metalness={0.8} roughness={0.2} />
        </mesh>
      ))}

      <ContactShadows position={[0, 0.02, 0]} opacity={0.45} scale={16} blur={1.8} far={6} />

      <EffectComposer>
        <Bloom luminanceThreshold={1.1} mipmapBlur intensity={0.85} />
      </EffectComposer>
    </>
  );
};

export const GameCanvas: React.FC<SceneProps> = (props) => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 4.3, 7.6], fov: props.nitroActive ? 68 : 56 }}
      className="w-full h-full"
    >
      <RahatHighwayScene {...props} />
    </Canvas>
  );
};
