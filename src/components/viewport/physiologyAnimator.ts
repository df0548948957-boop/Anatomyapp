import * as THREE from 'three';

export interface PhysiologyRig {
  heartMeshes: THREE.Object3D[];
  lungMeshes: THREE.Object3D[];
  thoraxMeshes: THREE.Object3D[];
  baseScales: WeakMap<THREE.Object3D, THREE.Vector3>;
  basePositions: WeakMap<THREE.Object3D, THREE.Vector3>;
}

const HEART_KEYWORDS = ['heart', 'myocard', 'ventricle', 'atrium', 'cor'];
const LUNG_KEYWORDS = ['lung', 'pulmo', 'alveol'];
const THORAX_KEYWORDS = ['rib', 'sternum', 'thorax', 'diaphragm', 'intercostal'];

export function buildPhysiologyRig(root: THREE.Object3D): PhysiologyRig {
  const rig: PhysiologyRig = {
    heartMeshes: [],
    lungMeshes: [],
    thoraxMeshes: [],
    baseScales: new WeakMap(),
    basePositions: new WeakMap(),
  };

  root.traverse((obj) => {
    const name = obj.name.toLowerCase();
    if (!name) return;

    const isHeart = HEART_KEYWORDS.some((kw) => name.includes(kw));
    const isLung = LUNG_KEYWORDS.some((kw) => name.includes(kw));
    const isThorax = THORAX_KEYWORDS.some((kw) => name.includes(kw));

    if (isHeart) {
      rig.heartMeshes.push(obj);
      rig.baseScales.set(obj, obj.scale.clone());
    } else if (isLung) {
      rig.lungMeshes.push(obj);
      rig.baseScales.set(obj, obj.scale.clone());
    } else if (isThorax) {
      rig.thoraxMeshes.push(obj);
      rig.baseScales.set(obj, obj.scale.clone());
      rig.basePositions.set(obj, obj.position.clone());
    }
  });

  return rig;
}

/**
 * Two-phase realistic cardiac cycle curve (0..1):
 * - Fast ventricular/atrial systole contraction (0..0.32)
 * - Soft elastic diastole relaxation (0.32..1.0)
 */
function cardiacWave(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.18) {
    // Rapid systolic contraction
    return Math.sin((p / 0.18) * (Math.PI / 2));
  }
  if (p < 0.36) {
    // Secondary atrial kick / dicrotic notch
    const t = (p - 0.18) / 0.18;
    return 1 - 0.35 * Math.sin(t * Math.PI);
  }
  // Gradual diastolic filling & relaxation
  const t = (p - 0.36) / 0.64;
  return (1 - t) * (1 - t);
}

/**
 * Smooth respiratory cycle (0..1):
 * - Active inspiration (0..0.42)
 * - Passive slower expiration (0.42..1.0)
 */
function respiratoryWave(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.42) {
    const t = p / 0.42;
    return 0.5 - 0.5 * Math.cos(t * Math.PI);
  }
  const t = (p - 0.42) / 0.58;
  return 0.5 + 0.5 * Math.cos(t * Math.PI);
}

export function applyLivePhysiology(
  rig: PhysiologyRig,
  elapsedSeconds: number,
  heartRateBpm: number,
  respiratoryRateRpm: number
): void {
  const cardiacPhase = (elapsedSeconds * heartRateBpm) / 60;
  const cWave = cardiacWave(cardiacPhase);
  const heartScaleFactor = 1 - cWave * 0.065; // Contraction inward during systole

  for (const h of rig.heartMeshes) {
    const base = rig.baseScales.get(h);
    if (!base) continue;
    h.scale.set(
      base.x * heartScaleFactor,
      base.y * (1 - cWave * 0.045),
      base.z * heartScaleFactor
    );
  }

  const respPhase = (elapsedSeconds * respiratoryRateRpm) / 60;
  const rWave = respiratoryWave(respPhase);

  for (const l of rig.lungMeshes) {
    const base = rig.baseScales.get(l);
    if (!base) continue;
    l.scale.set(
      base.x * (1 + rWave * 0.065),
      base.y * (1 + rWave * 0.04),
      base.z * (1 + rWave * 0.075)
    );
  }

  for (const th of rig.thoraxMeshes) {
    const baseScale = rig.baseScales.get(th);
    const basePos = rig.basePositions.get(th);
    if (baseScale) {
      th.scale.set(
        baseScale.x * (1 + rWave * 0.025),
        baseScale.y,
        baseScale.z * (1 + rWave * 0.03)
      );
    }
    if (basePos) {
      th.position.y = basePos.y + rWave * 0.008;
    }
  }
}

export function resetPhysiologyRig(rig: PhysiologyRig): void {
  for (const list of [rig.heartMeshes, rig.lungMeshes, rig.thoraxMeshes]) {
    for (const obj of list) {
      const baseScale = rig.baseScales.get(obj);
      if (baseScale) obj.scale.copy(baseScale);
      const basePos = rig.basePositions.get(obj);
      if (basePos) obj.position.copy(basePos);
    }
  }
}

/**
 * Normalizes any external GLB (e.g. NIH HRA) so the body stands upright
 * from Y=0 to Y=1.75 centered at X=0, Z=0.
 */
export function normalizeAnatomyScaleAndCenter(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim <= 0) return;

  const targetHeight = 1.75;
  const scaleFactor = targetHeight / maxDim;

  root.scale.multiplyScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y -= scaledBox.min.y;
}

/**
 * Upgrades standard materials to photorealistic wet-tissue MeshPhysicalMaterial
 * with clearcoat, subtle sheen, and surgical lighting response.
 */
export function upgradeToPhotorealisticPhysicalMaterial(
  sourceMat: THREE.Material,
  meshName: string
): THREE.MeshPhysicalMaterial {
  const std = sourceMat as THREE.MeshStandardMaterial;
  const name = meshName.toLowerCase();
  const isBone =
    name.includes('bone') || name.includes('skull') || name.includes('rib') ||
    name.includes('femur') || name.includes('spine') || name.includes('pelvis') ||
    name.includes('vertebra') || name.includes('sternum');
  const isSkin = name.includes('skin') || name.includes('integument') || name.includes('epidermis');
  const isAdipose = name.includes('adipose') || name.includes('fat') || name.includes('subcutaneous');
  const isNerve = name.includes('nerve') || name.includes('brain') || name.includes('spinal');
  const isMuscle = name.includes('muscle') || name.includes('pectoral') || name.includes('deltoid');

  return new THREE.MeshPhysicalMaterial({
    color: std.color ? std.color.clone() : new THREE.Color(isAdipose ? '#FDE68A' : isNerve ? '#FACC15' : '#cbd5e1'),
    map: std.map ?? null,
    normalMap: std.normalMap ?? null,
    roughnessMap: std.roughnessMap ?? null,
    roughness: isBone ? 0.5 : isSkin ? 0.65 : isAdipose ? 0.45 : isMuscle ? 0.42 : 0.3,
    metalness: 0.03,
    clearcoat: isBone ? 0.16 : isSkin ? 0.14 : isAdipose ? 0.45 : isMuscle ? 0.48 : 0.84,
    clearcoatRoughness: isBone ? 0.45 : isSkin ? 0.55 : 0.2,
    sheen: isBone || isSkin ? 0.12 : 0.32,
    sheenRoughness: 0.48,
    ior: isAdipose ? 1.46 : 1.4,
    transparent: std.transparent ?? false,
    opacity: std.opacity ?? 1,
    side: std.side ?? THREE.FrontSide,
  });
}
