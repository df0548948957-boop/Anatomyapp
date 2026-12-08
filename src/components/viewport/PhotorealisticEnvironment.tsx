import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { useViewportStore } from '../../stores/viewportStore';

export const PhotorealisticEnvironment: React.FC = () => {
  const { gl, scene, camera, size } = useThree();
  const ssaoEnabled = useViewportStore((s) => s.ssaoEnabled);

  // Surgical RoomEnvironment via PMREMGenerator (zero external HDRI fetch needed)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  // SSAO Postprocessing Composer for inter-organ depth occlusion
  const composer = useMemo(() => {
    if (!ssaoEnabled) return null;
    const eff = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    eff.addPass(renderPass);

    const ssaoPass = new SSAOPass(scene, camera, size.width, size.height);
    ssaoPass.kernelRadius = 0.25;
    ssaoPass.minDistance = 0.0015;
    ssaoPass.maxDistance = 0.085;
    eff.addPass(ssaoPass);

    const outputPass = new OutputPass();
    eff.addPass(outputPass);
    return eff;
  }, [gl, scene, camera, size.width, size.height, ssaoEnabled]);

  useEffect(() => {
    if (!composer) return;
    composer.setSize(size.width, size.height);
    return () => {
      composer.dispose();
    };
  }, [composer, size.width, size.height]);

  useFrame((_, delta) => {
    if (composer && ssaoEnabled) {
      composer.render(delta);
    }
  }, ssaoEnabled ? 1 : 0);

  return (
    <>
      {/* Operating Room 3-Point Surgical Lighting */}
      <ambientLight intensity={0.32} />
      <directionalLight
        position={[1.8, 3.8, 2.6]}
        intensity={1.75}
        color="#F8FAFC"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-2.5, 2.2, -1.8]}
        intensity={0.7}
        color="#BAE6FD"
      />
      <directionalLight
        position={[0, -1.5, 2.0]}
        intensity={0.35}
        color="#FDE68A"
      />
    </>
  );
};
