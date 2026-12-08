import React, { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Activity,
  CheckCircle2,
  HeartPulse,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Upload,
  Wind,
} from 'lucide-react';
import { getOrganById, MICRO_SUB_SCENES } from '../../data/anatomyRegistry';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useAssetHealthStore } from '../../stores/assetHealthStore';
import { useStudyStore } from '../../stores/studyStore';
import { PhysiologyPreset, useViewportStore } from '../../stores/viewportStore';
import { saveImportedGlb } from '../../utils/glbStorage';
import { AnatomyModelGroup } from './AnatomyModelGroup';
import { PhotorealisticEnvironment } from './PhotorealisticEnvironment';

const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const cameraPosition = useViewportStore((s) => s.cameraPosition);
  const cameraTarget = useViewportStore((s) => s.cameraTarget);
  const focusToken = useViewportStore((s) => s.focusToken);

  const isAnimatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(...cameraPosition));
  const desiredTargetRef = useRef(new THREE.Vector3(...cameraTarget));

  useEffect(() => {
    if (focusToken === 0) return;
    desiredPosRef.current.set(...cameraPosition);
    desiredTargetRef.current.set(...cameraTarget);
    isAnimatingRef.current = true;
  }, [focusToken, cameraPosition, cameraTarget]);

  useFrame((_, delta) => {
    if (!isAnimatingRef.current || !controlsRef.current) return;
    const lerpFactor = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPosRef.current, lerpFactor);
    controlsRef.current.target.lerp(desiredTargetRef.current, lerpFactor);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.015 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.015
    ) {
      isAnimatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableZoom
      minDistance={0.35}
      maxDistance={4.5}
      target={cameraTarget}
      onStart={() => {
        isAnimatingRef.current = false;
      }}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
};

export const AnatomyCanvas: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sex = useAnatomyStore((s) => s.sex);
  const activeMicroSubSceneId = useAnatomyStore((s) => s.activeMicroSubSceneId);
  const openMicroSubScene = useAnatomyStore((s) => s.openMicroSubScene);

  const setDrawerOpen = useViewportStore((s) => s.setDrawerOpen);
  const webglContextLost = useViewportStore((s) => s.webglContextLost);
  const setWebglContextLost = useViewportStore((s) => s.setWebglContextLost);

  const livePhysiologyEnabled = useViewportStore((s) => s.livePhysiologyEnabled);
  const setLivePhysiologyEnabled = useViewportStore(
    (s) => s.setLivePhysiologyEnabled
  );
  const heartRateBpm = useViewportStore((s) => s.heartRateBpm);
  const respiratoryRateRpm = useViewportStore((s) => s.respiratoryRateRpm);
  const physiologyPreset = useViewportStore((s) => s.physiologyPreset);
  const applyPhysiologyPreset = useViewportStore(
    (s) => s.applyPhysiologyPreset
  );

  const ssaoEnabled = useViewportStore((s) => s.ssaoEnabled);
  const setSsaoEnabled = useViewportStore((s) => s.setSsaoEnabled);
  const atlasSourceState = useViewportStore((s) => s.atlasSourceState);
  const atlasDownloadPercent = useViewportStore((s) => s.atlasDownloadPercent);
  const atlasStatusMessage = useViewportStore((s) => s.atlasStatusMessage);

  const records = useAssetHealthStore((s) => s.records);
  const triggerAssetReload = useAssetHealthStore((s) => s.triggerAssetReload);

  const studyMode = useStudyStore((s) => s.studyMode);
  const practicalTargetOrganId = useStudyStore((s) => s.practicalTargetOrganId);
  const practicalFeedback = useStudyStore((s) => s.practicalFeedback);

  const activeMicroMeta = activeMicroSubSceneId
    ? MICRO_SUB_SCENES.find((m) => m.id === activeMicroSubSceneId)
    : undefined;
  const activeMicroHealth = activeMicroMeta
    ? records[activeMicroMeta.modelPath]
    : undefined;

  const targetOrgan = practicalTargetOrganId
    ? getOrganById(practicalTargetOrganId)
    : undefined;

  const isDownloadingAtlas =
    atlasSourceState === 'loading' && atlasDownloadPercent < 100;

  const handleQuickImportGlb = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const defaultTarget = activeMicroMeta
      ? activeMicroMeta.modelPath
      : `/models/${sex}/${sex}_skeletal.glb`;
    await saveImportedGlb(defaultTarget, file);
    triggerAssetReload(defaultTarget);
    e.target.value = '';
  };

  const presets: { id: PhysiologyPreset; labelHe: string }[] = [
    { id: 'rest', labelHe: 'מנוחה' },
    { id: 'exercise', labelHe: 'מאמץ' },
    { id: 'tachycardia', labelHe: 'טכיקרדיה' },
  ];

  return (
    <div className="relative h-full w-full bg-[#090D16] select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleQuickImportGlb}
      />

      <Canvas
        shadows="soft"
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.05, 2.55], fov: 42, near: 0.05, far: 30 }}
        gl={{
          antialias: true,
          localClippingEnabled: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          const canvasEl = gl.domElement;
          canvasEl.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setWebglContextLost(true);
          });
          canvasEl.addEventListener('webglcontextrestored', () => {
            setWebglContextLost(false);
          });
        }}
      >
        <color attach="background" args={['#090D16']} />

        <PhotorealisticEnvironment />

        <Suspense fallback={null}>
          <AnatomyModelGroup />
          <ContactShadows
            position={[0, -0.02, 0]}
            opacity={0.5}
            scale={3.5}
            blur={2.4}
            far={1.6}
          />
        </Suspense>

        <CameraRig />
      </Canvas>

      {/* Top Floating Controls: Quick GLB Import + Photorealistic SSAO Toggle */}
      {!activeMicroMeta && (
        <div className="pointer-events-auto absolute top-2.5 start-2.5 end-2.5 z-10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/85 px-3 py-1.5 text-[11px] font-semibold text-cyan-300 backdrop-blur-md hover:border-cyan-500/50"
          >
            <Upload className="h-3 w-3" />
            ייבא GLB מהמכשיר
          </button>

          <button
            type="button"
            onClick={() => setSsaoEnabled(!ssaoEnabled)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] font-bold backdrop-blur-md ${
              ssaoEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900/80 text-slate-400'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {ssaoEnabled ? 'עומק SSAO פעיל' : 'SSAO כבוי'}
          </button>
        </div>
      )}

      {/* Live Physiology Floating HUD (Heart BPM + Respiratory RPM + Play/Pause + Presets) */}
      <div className="pointer-events-auto absolute bottom-3 start-3 z-10 flex flex-col gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-900/85 p-2.5 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLivePhysiologyEnabled(!livePhysiologyEnabled)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold ${
              livePhysiologyEnabled
                ? 'bg-rose-500 text-white'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {livePhysiologyEnabled ? (
              <>
                <Pause className="h-3 w-3" /> השהה חיות
              </>
            ) : (
              <>
                <Play className="h-3 w-3" /> הפעל חיות
              </>
            )}
          </button>

          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1 text-rose-400">
              <HeartPulse className="h-3.5 w-3.5" />
              {heartRateBpm} BPM
            </span>
            <span className="inline-flex items-center gap-1 text-sky-400">
              <Wind className="h-3.5 w-3.5" />
              {respiratoryRateRpm} RPM
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPhysiologyPreset(p.id)}
              className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
                physiologyPreset === p.id && livePhysiologyEnabled
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {p.labelHe}
            </button>
          ))}
        </div>
      </div>

      {/* NIH HRA Atlas Download Progress Overlay */}
      {isDownloadingAtlas && (
        <div className="pointer-events-none absolute top-14 start-4 end-4 z-20 mx-auto max-w-sm rounded-2xl border border-cyan-500/40 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
              <Activity className="h-3.5 w-3.5 animate-pulse" />
              {atlasStatusMessage}
            </span>
            <span className="font-mono font-bold text-white">
              {atlasDownloadPercent}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-l from-cyan-400 to-emerald-400 transition-all duration-200"
              style={{ width: `${atlasDownloadPercent}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-slate-400">
            נשמר אוטומטית ב-IndexedDB לעבודה אופליין מלאה לאחר הטעינה הראשונה.
          </p>
        </div>
      )}

      {/* Honest Offline / Missing Network Notice (when no GLB loaded yet) */}
      {atlasSourceState === 'procedural' && !activeMicroMeta && (
        <div className="pointer-events-auto absolute top-14 start-4 end-4 z-20 mx-auto max-w-md rounded-2xl border border-amber-500/40 bg-slate-900/95 p-4 text-center shadow-2xl backdrop-blur-md">
          <p className="text-xs font-bold text-amber-300">{atlasStatusMessage}</p>
          <div className="mt-3 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => triggerAssetReload(`/models/${sex}/${sex}_skeletal.glb`)}
              className="rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              נסה טעינה מחדש מ-NIH
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200"
            >
              ייבא GLB מהטלפון
            </button>
          </div>
        </div>
      )}

      {/* Practical 3D Exam Prompt Banner */}
      {studyMode === 'practical' && targetOrgan && (
        <div className="pointer-events-auto absolute top-14 start-3 end-3 z-20 mx-auto max-w-md rounded-2xl border border-cyan-500/40 bg-slate-900/90 px-4 py-2.5 backdrop-blur-md shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-cyan-400">
                מבחן זיהוי מעשי בתלת-ממד
              </p>
              <p className="text-sm font-bold text-white">
                אתר ולחץ על: {targetOrgan.hebrewName} ({targetOrgan.englishName})
              </p>
            </div>
            {practicalFeedback && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  practicalFeedback.isCorrect
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {practicalFeedback.isCorrect ? 'נכון!' : 'נסה שוב'}
              </span>
            )}
          </div>
          {practicalFeedback && (
            <p className="mt-1 text-xs text-slate-300">
              {practicalFeedback.messageHe}
            </p>
          )}
        </div>
      )}

      {/* Micro Sub-Scene Active Header */}
      {activeMicroMeta && (
        <div className="pointer-events-auto absolute top-14 start-3 end-3 z-20 mx-auto max-w-md rounded-2xl border border-emerald-500/40 bg-slate-900/90 p-3 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] text-emerald-400">תת-סצנה מיקרוסקופית</p>
              <h3 className="text-sm font-bold text-white">
                {activeMicroMeta.hebrewName} | {activeMicroMeta.englishName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => openMicroSubScene(null)}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              חזור לגוף מלא
            </button>
          </div>
          {activeMicroHealth?.status === 'missing' && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-xs text-amber-200">
              <span>ממתין לקובץ GLB מקומי</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-1 text-[11px] font-bold text-slate-950"
              >
                <Upload className="h-3 w-3" />
                בחר קובץ מהטלפון
              </button>
            </div>
          )}
        </div>
      )}

      {/* WebGL Context Lost Recovery */}
      {webglContextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-rose-500/40 bg-slate-900 p-5">
            <RefreshCw className="mx-auto mb-3 h-8 w-8 animate-spin text-rose-400" />
            <h3 className="text-sm font-bold text-white">
              חיבור הגרפיקה (WebGL) הופסק זמנית
            </h3>
            <p className="mt-1.5 text-xs text-slate-300">
              המערכת משחזרת את זיכרון המאיץ הגרפי של המכשיר. ניתן לרענן את התצוגה במידת הצורך.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white"
            >
              רענן תצוגת מעבדה
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
