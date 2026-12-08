import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import {
  BODY_SYSTEMS,
  MICRO_SUB_SCENES,
  getOrganById,
} from '../../data/anatomyRegistry';
import {
  NIH_HRA_BODY_URLS,
  NIH_HRA_MICRO_URLS,
  classifyMeshToOpacityLayer,
  classifyMeshToSystem,
} from '../../data/remoteAtlasUrls';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useAssetHealthStore } from '../../stores/assetHealthStore';
import { useStudyStore } from '../../stores/studyStore';
import { useViewportStore } from '../../stores/viewportStore';
import { BodySystemId, ClippingAxis, OpacityLayerId } from '../../types/anatomy';
import {
  fetchGlbWithProgress,
  getCachedRemoteGlb,
  getImportedGlb,
} from '../../utils/glbStorage';
import {
  countTriangles,
  disposeObject3D,
  getDracoGltfLoader,
  resolveOrganFromMesh,
} from './gltfPipeline';
import {
  PhysiologyRig,
  applyLivePhysiology,
  buildPhysiologyRig,
  normalizeAnatomyScaleAndCenter,
  resetPhysiologyRig,
  upgradeToPhotorealisticPhysicalMaterial,
} from './physiologyAnimator';

function buildClippingPlane(
  axis: ClippingAxis,
  percent: number
): THREE.Plane | null {
  if (axis === 'none') return null;
  const t = percent / 100;
  if (axis === 'axial') return new THREE.Plane(new THREE.Vector3(0, -1, 0), t * 1.85);
  if (axis === 'sagittal') return new THREE.Plane(new THREE.Vector3(-1, 0, 0), (t - 0.5) * 0.9);
  return new THREE.Plane(new THREE.Vector3(0, 0, -1), (t - 0.5) * 0.7);
}

function applyPhysicalMaterialsToScene(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.material) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.material = Array.isArray(obj.material)
      ? obj.material.map((m) => upgradeToPhotorealisticPhysicalMaterial(m, obj.name))
      : upgradeToPhotorealisticPhysicalMaterial(obj.material, obj.name);
  });
}

export const AnatomyModelGroup: React.FC = () => {
  const sex = useAnatomyStore((s) => s.sex);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const layerOpacities = useAnatomyStore((s) => s.layerOpacities);
  const selectedOrganId = useAnatomyStore((s) => s.selectedOrganId);
  const isolatedOrganId = useAnatomyStore((s) => s.isolatedOrganId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const activeMicroSubSceneId = useAnatomyStore((s) => s.activeMicroSubSceneId);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);

  const clippingAxis = useViewportStore((s) => s.clippingAxis);
  const clippingPercent = useViewportStore((s) => s.clippingPercent);
  const focusCamera = useViewportStore((s) => s.focusCamera);

  const livePhysiologyEnabled = useViewportStore((s) => s.livePhysiologyEnabled);
  const heartRateBpm = useViewportStore((s) => s.heartRateBpm);
  const respiratoryRateRpm = useViewportStore((s) => s.respiratoryRateRpm);

  const activePhysiologyId = useViewportStore((s) => s.activePhysiologyId);
  const physiologyPlaying = useViewportStore((s) => s.physiologyPlaying);
  const physiologySpeed = useViewportStore((s) => s.physiologySpeed);
  const physiologyProgress = useViewportStore((s) => s.physiologyProgress);
  const setPhysiologyProgress = useViewportStore((s) => s.setPhysiologyProgress);
  const setAtlasProgress = useViewportStore((s) => s.setAtlasProgress);

  const updateAssetStatus = useAssetHealthStore((s) => s.updateAssetStatus);
  const reloadTokens = useAssetHealthStore((s) => s.reloadTokens);

  const studyMode = useStudyStore((s) => s.studyMode);
  const practicalTargetOrganId = useStudyStore((s) => s.practicalTargetOrganId);
  const evaluatePracticalTap = useStudyStore((s) => s.evaluatePracticalTap);

  const [bodyScene, setBodyScene] = useState<THREE.Group | null>(null);
  const [microScene, setMicroScene] = useState<THREE.Group | null>(null);
  const physiologyRigRef = useRef<PhysiologyRig | null>(null);

  const clipPlane = useMemo(
    () => buildClippingPlane(clippingAxis, clippingPercent),
    [clippingAxis, clippingPercent]
  );

  const sexReloadKey = useMemo(() => {
    return BODY_SYSTEMS.map((sys) => {
      const p = sex === 'male' ? sys.maleModelPath : sys.femaleModelPath;
      return reloadTokens[p] ?? 0;
    }).join(',');
  }, [sex, reloadTokens]);

  // 1. Load Real Sex-Specific Anatomical GLBs (Imported Local GLBs -> NIH HRA CDN + IndexedDB Cache)
  // Never fabricates fake primitive shapes.
  useEffect(() => {
    let cancelled = false;
    const loader = getDracoGltfLoader();
    const cdnUrl = NIH_HRA_BODY_URLS[sex];

    void (async () => {
      const importedOverrides: Partial<Record<BodySystemId, ArrayBuffer>> = {};
      for (const sys of BODY_SYSTEMS) {
        const p = sex === 'male' ? sys.maleModelPath : sys.femaleModelPath;
        const buf = await getImportedGlb(p);
        if (buf) importedOverrides[sys.id] = buf;
      }

      if (cancelled) return;

      if (Object.keys(importedOverrides).length > 0) {
        setAtlasProgress('cached', 40, 'טוען מודלים אנטומיים שיובאו מהמכשיר...');
        const root = new THREE.Group();
        root.name = `imported-atlas-${sex}`;

        for (const sys of BODY_SYSTEMS) {
          const modelPath = sex === 'male' ? sys.maleModelPath : sys.femaleModelPath;
          const buf = importedOverrides[sys.id];
          if (!buf) continue;
          await new Promise<void>((resolve) => {
            loader.parse(
              buf,
              '',
              (gltf) => {
                normalizeAnatomyScaleAndCenter(gltf.scene);
                applyPhysicalMaterialsToScene(gltf.scene);
                gltf.scene.traverse((obj) => {
                  if (obj instanceof THREE.Mesh) {
                    obj.userData.systemId = sys.id;
                    obj.userData.opacityLayerId = classifyMeshToOpacityLayer(obj.name, sys.id);
                  }
                });
                root.add(gltf.scene);
                updateAssetStatus(modelPath, 'loaded', 100, undefined, countTriangles(gltf.scene), 'imported');
                resolve();
              },
              () => resolve()
            );
          });
        }

        if (cancelled) {
          disposeObject3D(root);
          return;
        }
        physiologyRigRef.current = buildPhysiologyRig(root);
        setBodyScene(root);
        setAtlasProgress('cached', 100, 'מודלים מיובאים נטענו בהצלחה');
        return;
      }

      try {
        const wasCached = Boolean(await getCachedRemoteGlb(cdnUrl));
        setAtlasProgress(
          wasCached ? 'cached' : 'loading',
          wasCached ? 85 : 5,
          wasCached
            ? `טוען מודל ${sex === 'male' ? 'זכר' : 'נקבה'} מהמטמון המקומי...`
            : `מוריד מודל אנטומי רפואי (NIH HRA ${sex === 'male' ? 'זכר' : 'נקבה'})...`
        );

        const buffer = await fetchGlbWithProgress(cdnUrl, (pct) => {
          if (!cancelled) {
            setAtlasProgress(
              wasCached ? 'cached' : 'loading',
              pct,
              `מוריד מודל אנטומי רפואי (NIH HRA ${sex === 'male' ? 'זכר' : 'נקבה'}): ${pct}%`
            );
          }
        });

        if (cancelled) return;

        loader.parse(
          buffer,
          '',
          (gltf) => {
            if (cancelled) {
              disposeObject3D(gltf.scene);
              return;
            }
            normalizeAnatomyScaleAndCenter(gltf.scene);
            applyPhysicalMaterialsToScene(gltf.scene);

            gltf.scene.traverse((obj) => {
              if (obj instanceof THREE.Mesh) {
                const sysId = classifyMeshToSystem(obj.name);
                if (sysId) obj.userData.systemId = sysId;
                obj.userData.opacityLayerId = classifyMeshToOpacityLayer(obj.name, sysId);
              }
            });

            const totalTris = countTriangles(gltf.scene);
            for (const sys of BODY_SYSTEMS) {
              const p = sex === 'male' ? sys.maleModelPath : sys.femaleModelPath;
              updateAssetStatus(p, 'loaded', 100, undefined, Math.round(totalTris / BODY_SYSTEMS.length), 'local');
            }

            physiologyRigRef.current = buildPhysiologyRig(gltf.scene);
            setBodyScene(gltf.scene);
            setAtlasProgress(wasCached ? 'cached' : 'cdn', 100, 'מודל NIH HRA נטען ונשמר אופליין');
          },
          () => {
            setBodyScene(null);
            setAtlasProgress('procedural', 100, 'שגיאה בפענוח קובץ המודל — נסה לייבא GLB או לרענן');
          }
        );
      } catch {
        setBodyScene(null);
        for (const sys of BODY_SYSTEMS) {
          const p = sex === 'male' ? sys.maleModelPath : sys.femaleModelPath;
          updateAssetStatus(p, 'missing', 0, 'נדרש חיבור אינטרנט לטעינה ראשונית או ייבוא GLB מהמכשיר');
        }
        setAtlasProgress('procedural', 100, 'אין חיבור להורדת מודל NIH — ייבא GLB מהטלפון או התחבר לרשת');
      }
    })();

    return () => {
      cancelled = true;
      physiologyRigRef.current = null;
      setBodyScene((prev) => {
        if (prev) disposeObject3D(prev);
        return null;
      });
    };
  }, [sex, sexReloadKey, setAtlasProgress, updateAssetStatus]);

  // 2. Load Micro Sub-Scene if active
  const activeMicroPath = activeMicroSubSceneId
    ? MICRO_SUB_SCENES.find((m) => m.id === activeMicroSubSceneId)?.modelPath
    : undefined;
  const microReloadToken = activeMicroPath ? reloadTokens[activeMicroPath] ?? 0 : 0;

  useEffect(() => {
    if (!activeMicroSubSceneId || !activeMicroPath) {
      setMicroScene((prev) => {
        if (prev) disposeObject3D(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    const loader = getDracoGltfLoader();
    updateAssetStatus(activeMicroPath, 'loading', 15);

    void (async () => {
      const importedBuffer = await getImportedGlb(activeMicroPath);
      const remoteUrl = NIH_HRA_MICRO_URLS[activeMicroSubSceneId];

      let buffer: ArrayBuffer | undefined = importedBuffer;
      let source: 'imported' | 'local' = 'imported';

      if (!buffer && remoteUrl) {
        try {
          buffer = await fetchGlbWithProgress(remoteUrl, (pct) => {
            if (!cancelled) updateAssetStatus(activeMicroPath, 'loading', pct);
          });
          source = 'local';
        } catch {
          buffer = undefined;
        }
      }

      if (cancelled) return;

      if (buffer) {
        loader.parse(
          buffer,
          '',
          (gltf) => {
            if (cancelled) {
              disposeObject3D(gltf.scene);
              return;
            }
            normalizeAnatomyScaleAndCenter(gltf.scene);
            applyPhysicalMaterialsToScene(gltf.scene);
            physiologyRigRef.current = buildPhysiologyRig(gltf.scene);
            setMicroScene(gltf.scene);
            updateAssetStatus(activeMicroPath, 'loaded', 100, undefined, countTriangles(gltf.scene), source);
          },
          () => {
            setMicroScene(null);
            updateAssetStatus(activeMicroPath, 'error', 0, 'שגיאה בפענוח קובץ GLB');
          }
        );
        return;
      }

      updateAssetStatus(activeMicroPath, 'missing', 0, 'ממתין לקובץ GLB מקומי');
    })();

    return () => {
      cancelled = true;
      setMicroScene((prev) => {
        if (prev) disposeObject3D(prev);
        return null;
      });
    };
  }, [activeMicroSubSceneId, activeMicroPath, microReloadToken, updateAssetStatus]);

  // 3. Apply Independent 12-Layer Opacity (0-100%), System Visibility, ClippingPlanes, X-Ray, and Isolation
  useEffect(() => {
    const activeRoot = activeMicroSubSceneId ? microScene : bodyScene;
    if (!activeRoot) return;

    const selectedOrgan = selectedOrganId ? getOrganById(selectedOrganId) : null;
    const isolatedOrgan = isolatedOrganId ? getOrganById(isolatedOrganId) : null;

    activeRoot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;

      const meshSystemId: BodySystemId | null =
        (obj.userData.systemId as BodySystemId | undefined) ?? classifyMeshToSystem(obj.name);
      const opacityLayerId: OpacityLayerId =
        (obj.userData.opacityLayerId as OpacityLayerId | undefined) ??
        classifyMeshToOpacityLayer(obj.name, meshSystemId);

      const meshName = obj.name.toLowerCase();
      const matchesSelected =
        !!selectedOrgan &&
        selectedOrgan.meshNames.some((n) => meshName.includes(n.toLowerCase()));
      const matchesIsolated =
        !!isolatedOrgan &&
        isolatedOrgan.meshNames.some((n) => meshName.includes(n.toLowerCase()));

      const layerPercent = layerOpacities[opacityLayerId] ?? 100;
      const layerOpacity = layerPercent / 100;

      let systemAllowed = true;
      if (!activeMicroSubSceneId) {
        if (isolatedOrganId) {
          systemAllowed = matchesIsolated;
        } else if (meshSystemId) {
          systemAllowed = visibleSystems.includes(meshSystemId);
        } else {
          systemAllowed = visibleSystems.length > 0;
        }
      }

      const isVisible = systemAllowed && (isolatedOrganId ? matchesIsolated : layerOpacity > 0.001);
      obj.visible = isVisible;

      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

        mat.clippingPlanes = clipPlane ? [clipPlane] : [];
        mat.clipShadows = true;
        mat.side = clipPlane ? THREE.DoubleSide : THREE.FrontSide;

        if (xrayMode && selectedOrganId && !matchesSelected) {
          mat.transparent = true;
          mat.opacity = Math.min(0.12, layerOpacity);
          mat.depthWrite = false;
        } else if (!isolatedOrganId && layerOpacity < 0.99) {
          mat.transparent = true;
          mat.opacity = layerOpacity;
          mat.depthWrite = false;
        } else {
          mat.transparent = false;
          mat.opacity = 1;
          mat.depthWrite = true;
        }

        if (matchesSelected) {
          mat.emissive = new THREE.Color('#06B6D4');
          mat.emissiveIntensity = 0.55;
        } else {
          mat.emissive = new THREE.Color('#000000');
          mat.emissiveIntensity = 0;
        }
        mat.needsUpdate = true;
      }
    });
  }, [
    bodyScene,
    microScene,
    activeMicroSubSceneId,
    visibleSystems,
    layerOpacities,
    selectedOrganId,
    isolatedOrganId,
    xrayMode,
    clipPlane,
  ]);

  // 4. Real-Time Live Physiology Loop
  useFrame((state, delta) => {
    if (activePhysiologyId && physiologyPlaying) {
      setPhysiologyProgress(physiologyProgress + (delta / 8) * physiologySpeed);
    }

    const rig = physiologyRigRef.current;
    if (!rig) return;

    if (livePhysiologyEnabled) {
      applyLivePhysiology(
        rig,
        state.clock.getElapsedTime(),
        heartRateBpm,
        respiratoryRateRpm
      );
    } else {
      resetPhysiologyRig(rig);
    }
  });

  const handlePointerClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const meshName = e.object?.name ?? '';
    const organ = resolveOrganFromMesh(meshName, sex);
    if (!organ) return;

    if (studyMode === 'practical' && practicalTargetOrganId) {
      evaluatePracticalTap(organ.id);
    }

    selectOrgan(organ.id);
    focusCamera(organ.focusPosition, organ.focusTarget);
  };

  if (activeMicroSubSceneId) {
    return microScene ? <primitive object={microScene} onClick={handlePointerClick} /> : null;
  }

  return bodyScene ? <primitive object={bodyScene} onClick={handlePointerClick} /> : null;
};
