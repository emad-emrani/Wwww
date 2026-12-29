import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BusModel } from '../types/busTypes';
import { buildMetallicGreyBusMesh } from '../engine/buildBusMesh';

interface Props {
  bus: BusModel;
  height?: number;
}

export const Garage3DPreview: React.FC<Props> = ({ bus, height = 250 }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(9.5, 4.2, 11.5);
    camera.lookAt(0, 1.6, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(12, 18, 14);
    scene.add(keyLight);

    // منصة الكراج الدائرية
    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(7.6, 8.0, 0.25, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.35 })
    );
    podium.position.y = -0.12;
    scene.add(podium);

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(7.75, 7.75, 0.05, 48),
      new THREE.MeshBasicMaterial({ color: 0x29a9e1 })
    );
    ring.position.y = 0.01;
    scene.add(ring);

    const turntable = new THREE.Group();
    scene.add(turntable);

    const populateBus = (logoImg?: HTMLImageElement | null) => {
      turntable.clear();
      const built = buildMetallicGreyBusMesh(bus, logoImg);
      turntable.add(built.root);
    };

    if (bus.livery.logoImageURL) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => populateBus(img);
      img.onerror = () => populateBus(null);
      img.src = bus.livery.logoImageURL;
    } else {
      populateBus(null);
    }

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      turntable.rotation.y += 0.0065;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 500;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [bus, height]);

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height,
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid rgba(56, 189, 248, 0.28)'
      }}
    />
  );
};
