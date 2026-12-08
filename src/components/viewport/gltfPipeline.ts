import * as THREE from 'three';
import { DRACOLoader, GLTFLoader } from 'three-stdlib';
import { ORGANS_REGISTRY } from '../../data/anatomyRegistry';
import { BiologicalSex, OrganMetadata } from '../../types/anatomy';

let sharedGltfLoader: GLTFLoader | null = null;

export function getDracoGltfLoader(): GLTFLoader {
  if (sharedGltfLoader) return sharedGltfLoader;

  const dracoLoader = new DRACOLoader();
  // Free, open-source Google-hosted Draco WASM/JS decoders (cached offline by Vite PWA)
  dracoLoader.setDecoderPath(
    'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
  );
  dracoLoader.preload();

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  sharedGltfLoader = gltfLoader;
  return gltfLoader;
}

export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        for (const value of Object.values(mat)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

export function countTriangles(root: THREE.Object3D): number {
  let triangles = 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const geo = obj.geometry;
      if (geo.index) {
        triangles += geo.index.count / 3;
      } else if (geo.attributes.position) {
        triangles += geo.attributes.position.count / 3;
      }
    }
  });
  return Math.round(triangles);
}

export function resolveOrganFromMesh(
  meshName: string,
  sex: BiologicalSex
): OrganMetadata | undefined {
  const normalized = meshName.toLowerCase().trim();
  return ORGANS_REGISTRY.find((organ) => {
    if (
      organ.sexSpecific &&
      organ.sexSpecific !== 'both' &&
      organ.sexSpecific !== sex
    ) {
      return false;
    }
    return organ.meshNames.some(
      (candidate) =>
        normalized === candidate.toLowerCase() ||
        normalized.includes(candidate.toLowerCase())
    );
  });
}
