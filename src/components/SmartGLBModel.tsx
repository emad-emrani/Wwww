import React, { useEffect, useState, useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface SmartGLBModelProps {
  url?: string;
  targetSize?: number;
  tintColor?: string;
  fallback: React.ReactNode;
  rotationY?: number;
}

export const SmartGLBModel: React.FC<SmartGLBModelProps> = ({
  url,
  targetSize = 2.4,
  tintColor = '#FACC15',
  fallback,
  rotationY = 0
}) => {
  const [sceneObj, setSceneObj] = useState<THREE.Group | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url || !url.trim()) {
      setSceneObj(null);
      setFailed(false);
      return;
    }

    let cancelled = false;
    const loader = new GLTFLoader();

    loader.load(
      url,
      (gltf) => {
        if (cancelled) return;
        const cloned = gltf.scene.clone(true);

        // Diagnose & enhance every mesh (fixes untextured trimesh .glb without NORMALS or PBR textures)
        cloned.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const geom = mesh.geometry;

            if (geom && !geom.attributes.normal) {
              geom.computeVertexNormals();
            }

            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const mat = mesh.material as THREE.MeshStandardMaterial;
            const hasTexture = Boolean(mat && mat.map);
            const hasVertexColors = Boolean(geom && geom.attributes.color);

            if (!hasTexture && !hasVertexColors) {
              mesh.material = new THREE.MeshPhysicalMaterial({
                color: new THREE.Color(tintColor),
                roughness: 0.32,
                metalness: 0.18,
                clearcoat: 0.55,
                clearcoatRoughness: 0.25
              });
            }
          }
        });

        // Auto-fit scale & align bottom to y = 0
        const box = new THREE.Box3().setFromObject(cloned);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scaleFactor = targetSize / maxDim;

        const wrapper = new THREE.Group();
        cloned.position.set(-center.x, -box.min.y, -center.z);
        wrapper.add(cloned);
        wrapper.scale.setScalar(scaleFactor);

        setSceneObj(wrapper);
        setFailed(false);
      },
      undefined,
      () => {
        if (!cancelled) {
          setFailed(true);
          setSceneObj(null);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [url, targetSize, tintColor]);

  const renderedScene = useMemo(() => {
    if (!sceneObj) return null;
    return <primitive object={sceneObj} rotation={[0, rotationY, 0]} />;
  }, [sceneObj, rotationY]);

  if (!url || failed || !renderedScene) {
    return <>{fallback}</>;
  }

  return renderedScene;
};
