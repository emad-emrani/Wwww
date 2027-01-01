import React from 'react';
import { ObstacleType } from '../types';

export const ProceduralBus: React.FC<{ color: string; nitroActive: boolean }> = ({ color, nitroActive }) => {
  return (
    <group>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.75, 1.05, 4.2]} />
        <meshPhysicalMaterial color={color} roughness={0.25} metalness={0.15} clearcoat={0.7} />
      </mesh>
      <mesh position={[0, 1.48, -0.05]} castShadow>
        <boxGeometry args={[1.68, 0.58, 3.95]} />
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.2} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 1.42, -2.04]}>
        <boxGeometry args={[1.52, 0.48, 0.06]} />
        <meshPhysicalMaterial color="#0F172A" roughness={0.1} metalness={0.8} />
      </mesh>
      <mesh position={[0, 1.42, 0]}>
        <boxGeometry args={[1.71, 0.42, 3.4]} />
        <meshPhysicalMaterial color="#1E293B" roughness={0.1} metalness={0.75} />
      </mesh>
      <mesh position={[0, 1.82, 0.2]} castShadow>
        <boxGeometry args={[1.1, 0.16, 1.5]} />
        <meshStandardMaterial color="#FACC15" roughness={0.4} />
      </mesh>
      <mesh position={[-0.6, 0.55, -2.12]}>
        <boxGeometry args={[0.3, 0.18, 0.08]} />
        <meshStandardMaterial color="#FEF08A" emissive="#FEF08A" emissiveIntensity={3} />
      </mesh>
      <mesh position={[0.6, 0.55, -2.12]}>
        <boxGeometry args={[0.3, 0.18, 0.08]} />
        <meshStandardMaterial color="#FEF08A" emissive="#FEF08A" emissiveIntensity={3} />
      </mesh>
      <mesh position={[-0.62, 0.62, 2.12]}>
        <boxGeometry args={[0.28, 0.16, 0.06]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[0.62, 0.62, 2.12]}>
        <boxGeometry args={[0.28, 0.16, 0.06]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={2.5} />
      </mesh>
      {[
        [-0.88, 0.35, -1.35],
        [0.88, 0.35, -1.35],
        [-0.88, 0.35, 1.35],
        [0.88, 0.35, 1.35]
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.26, 20]} />
          <meshStandardMaterial color="#111827" roughness={0.8} />
        </mesh>
      ))}
      {nitroActive && (
        <group position={[0, 0.38, 2.45]}>
          <mesh position={[-0.45, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.22, 1.1, 12]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={6} transparent opacity={0.9} />
          </mesh>
          <mesh position={[0.45, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.22, 1.1, 12]} />
            <meshStandardMaterial color="#FACC15" emissive="#F97316" emissiveIntensity={6} transparent opacity={0.9} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const ProceduralObstacle: React.FC<{ type: ObstacleType; color: string }> = ({ type, color }) => {
  if (type === 'camel') {
    return (
      <group>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[0.85, 0.75, 1.55]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.68, -0.05]} castShadow>
          <sphereGeometry args={[0.42, 14, 14]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.65, 0.85]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.95, 0.32]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.08, 1.12]} castShadow>
          <boxGeometry args={[0.34, 0.32, 0.58]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
        {[
          [-0.28, 0.45, -0.52],
          [0.28, 0.45, -0.52],
          [-0.28, 0.45, 0.52],
          [0.28, 0.45, 0.52]
        ].map((pos, i) => (
          <mesh key={i} position={pos as [number, number, number]} castShadow>
            <boxGeometry args={[0.18, 0.95, 0.18]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
        ))}
      </group>
    );
  }

  if (type === 'border_vehicle') {
    return (
      <group>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[1.75, 0.85, 3.2]} />
          <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.4} />
        </mesh>
        <mesh position={[0, 1.28, -0.15]} castShadow>
          <boxGeometry args={[1.55, 0.6, 1.85]} />
          <meshPhysicalMaterial color="#1F2937" roughness={0.2} />
        </mesh>
        <mesh position={[-0.32, 1.64, -0.15]}>
          <boxGeometry args={[0.45, 0.14, 0.25]} />
          <meshStandardMaterial color="#3B82F6" emissive="#2563EB" emissiveIntensity={5} />
        </mesh>
        <mesh position={[0.32, 1.64, -0.15]}>
          <boxGeometry args={[0.45, 0.14, 0.25]} />
          <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={5} />
        </mesh>
      </group>
    );
  }

  if (type === 'accident') {
    return (
      <group rotation={[0, 0.45, 0.08]}>
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[1.65, 0.68, 2.9]} />
          <meshPhysicalMaterial color={color} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.02, -0.1]} castShadow>
          <boxGeometry args={[1.42, 0.5, 1.5]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh position={[0, 1.45, 0]}>
          <octahedronGeometry args={[0.25]} />
          <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={4} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[2.1, 0.95, 0.55]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.72, 0.29]}>
        <boxGeometry args={[1.95, 0.24, 0.04]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
};
