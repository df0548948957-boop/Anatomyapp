import * as THREE from 'three';
import { BiologicalSex, BodySystemId } from '../../types/anatomy';

function mat(
  color: string,
  roughness = 0.55,
  metalness = 0.05,
  opacity = 1
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    transparent: opacity < 1,
    opacity,
  });
}

function addMesh(
  parent: THREE.Group,
  name: string,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildProceduralSystemGroup(
  systemId: BodySystemId,
  sex: BiologicalSex
): THREE.Group {
  const group = new THREE.Group();
  group.name = `procedural-${sex}-${systemId}`;
  const isFemale = sex === 'female';
  const shoulderW = isFemale ? 0.165 : 0.195;
  const hipW = isFemale ? 0.125 : 0.105;
  const waistW = isFemale ? 0.105 : 0.125;

  switch (systemId) {
    case 'skeletal': {
      const boneMat = mat('#E2E8F0', 0.45, 0.08);
      const cartMat = mat('#94A3B8', 0.6, 0.02);

      // Skull & Jaw
      addMesh(group, 'skull', new THREE.SphereGeometry(0.095, 24, 20), boneMat, [0, 1.67, 0], [0, 0, 0], [0.9, 1.05, 1.0]);
      addMesh(group, 'skull_jaw', new THREE.BoxGeometry(0.095, 0.055, 0.085), boneMat, [0, 1.59, 0.025]);

      // Cervical + Thoracic + Lumbar Spine (vertebrae)
      for (let i = 0; i < 18; i++) {
        const y = 1.53 - i * 0.036;
        const z = -0.045 + Math.sin(i * 0.35) * 0.015;
        addMesh(group, 'spinal_cord_vertebra', new THREE.CylinderGeometry(0.024, 0.026, 0.026, 12), boneMat, [0, y, z]);
      }

      // Sternum & Ribcage
      addMesh(group, 'sternum', new THREE.BoxGeometry(0.032, 0.19, 0.016), boneMat, [0, 1.32, 0.085]);
      for (let r = 0; r < 7; r++) {
        const y = 1.41 - r * 0.028;
        const rx = (isFemale ? 0.105 : 0.12) + Math.sin((r / 6) * Math.PI) * 0.025;
        addMesh(
          group,
          'ribcage',
          new THREE.TorusGeometry(rx, 0.0085, 8, 22, Math.PI * 1.45),
          r < 5 ? boneMat : cartMat,
          [0, y, 0.01],
          [Math.PI / 2 + 0.12, 0, -Math.PI * 0.22],
          [1, 0.72, 1]
        );
      }

      // Clavicles
      addMesh(group, 'clavicle_r', new THREE.CylinderGeometry(0.009, 0.009, shoulderW * 0.9, 10), boneMat, [-shoulderW * 0.45, 1.45, 0.045], [0, 0, Math.PI / 2 - 0.1]);
      addMesh(group, 'clavicle_l', new THREE.CylinderGeometry(0.009, 0.009, shoulderW * 0.9, 10), boneMat, [shoulderW * 0.45, 1.45, 0.045], [0, 0, -Math.PI / 2 + 0.1]);

      // Pelvis (wider iliac flare in female)
      addMesh(group, 'pelvis', new THREE.TorusGeometry(hipW, 0.022, 10, 20), boneMat, [0, 0.9, 0], [Math.PI / 2, 0, 0], [1.15, 0.72, 1]);

      // Upper Limbs (Humerus + Radius/Ulna)
      for (const side of [-1, 1]) {
        addMesh(group, 'humerus', new THREE.CylinderGeometry(0.017, 0.014, 0.29, 12), boneMat, [side * (shoulderW + 0.01), 1.29, 0], [0, 0, side * 0.08]);
        addMesh(group, 'forearm_bone', new THREE.CylinderGeometry(0.013, 0.01, 0.26, 12), boneMat, [side * (shoulderW + 0.035), 1.02, 0.01], [0, 0, side * 0.05]);
      }

      // Lower Limbs (Femur + Tibia)
      for (const side of [-1, 1]) {
        addMesh(group, 'femur', new THREE.CylinderGeometry(0.022, 0.018, 0.41, 12), boneMat, [side * hipW * 0.85, 0.67, 0], [0, 0, -side * 0.04]);
        addMesh(group, 'tibia', new THREE.CylinderGeometry(0.018, 0.014, 0.39, 12), boneMat, [side * hipW * 0.8, 0.26, 0]);
        addMesh(group, 'foot_bone', new THREE.BoxGeometry(0.065, 0.03, 0.14), boneMat, [side * hipW * 0.8, 0.03, 0.04]);
      }
      break;
    }

    case 'muscular': {
      const muscleMat = mat('#B91C1C', 0.65, 0.04);
      const tendonMat = mat('#FCA5A5', 0.5, 0.05);

      // Neck (Sternocleidomastoid)
      addMesh(group, 'neck_muscles', new THREE.CylinderGeometry(0.045, 0.052, 0.11, 16), muscleMat, [0, 1.51, 0]);

      // Pectoralis Major
      for (const side of [-1, 1]) {
        addMesh(
          group,
          'pectoralis_major',
          new THREE.SphereGeometry(0.078, 16, 14),
          muscleMat,
          [side * 0.072, 1.35, 0.055],
          [0, side * 0.2, 0],
          [1.1, isFemale ? 0.72 : 0.85, 0.55]
        );
      }

      // Rectus Abdominis
      addMesh(group, 'abdominals', new THREE.CapsuleGeometry(waistW * 0.65, 0.22, 8, 16), muscleMat, [0, 1.12, 0.042], [0, 0, 0], [1.1, 1, 0.55]);

      // Deltoids & Arms
      for (const side of [-1, 1]) {
        addMesh(group, 'deltoid', new THREE.SphereGeometry(0.048, 14, 12), muscleMat, [side * (shoulderW + 0.01), 1.41, 0]);
        addMesh(group, 'biceps', new THREE.CapsuleGeometry(0.034, 0.21, 8, 14), muscleMat, [side * (shoulderW + 0.015), 1.26, 0], [0, 0, side * 0.08]);
        addMesh(group, 'forearm_muscle', new THREE.CapsuleGeometry(0.026, 0.2, 8, 12), tendonMat, [side * (shoulderW + 0.038), 1.01, 0.01], [0, 0, side * 0.05]);
      }

      // Quadriceps & Calves
      for (const side of [-1, 1]) {
        addMesh(group, 'quadriceps', new THREE.CapsuleGeometry(0.056, 0.32, 8, 16), muscleMat, [side * hipW * 0.85, 0.67, 0.01], [0, 0, -side * 0.04]);
        addMesh(group, 'gastrocnemius', new THREE.CapsuleGeometry(0.038, 0.3, 8, 14), muscleMat, [side * hipW * 0.8, 0.27, -0.01]);
      }
      break;
    }

    case 'integumentary': {
      const skinColor = isFemale ? '#D6A384' : '#C99374';
      const skinMat = mat(skinColor, 0.7, 0.02, 0.38);
      skinMat.depthWrite = false;

      // Head & Torso Silhouette
      addMesh(group, 'skin', new THREE.SphereGeometry(0.105, 22, 18), skinMat, [0, 1.67, 0], [0, 0, 0], [0.92, 1.08, 1.0]);
      addMesh(group, 'skin_torso', new THREE.CylinderGeometry(shoulderW * 0.88, hipW * 1.1, 0.56, 22), skinMat, [0, 1.21, 0], [0, 0, 0], [1, 1, 0.68]);

      // Arms & Legs Silhouette
      for (const side of [-1, 1]) {
        addMesh(group, 'skin_arm', new THREE.CapsuleGeometry(0.042, 0.48, 8, 14), skinMat, [side * (shoulderW + 0.025), 1.15, 0], [0, 0, side * 0.07]);
        addMesh(group, 'skin_leg', new THREE.CapsuleGeometry(0.06, 0.72, 8, 14), skinMat, [side * hipW * 0.83, 0.46, 0]);
      }
      break;
    }

    case 'cardiovascular': {
      const heartMat = mat('#E11D48', 0.35, 0.1);
      const arteryMat = mat('#EF4444', 0.4, 0.08);
      const veinMat = mat('#3B82F6', 0.4, 0.08);

      // Heart (anatomically tilted slightly left)
      addMesh(group, 'heart', new THREE.SphereGeometry(0.052, 22, 18), heartMat, [0.022, 1.29, 0.03], [0.2, 0, -0.35], [0.9, 1.15, 0.85]);

      // Aortic Arch & Descending Aorta
      addMesh(group, 'aorta', new THREE.TorusGeometry(0.034, 0.011, 10, 20, Math.PI), arteryMat, [0.01, 1.35, 0.01], [0, Math.PI / 2, 0]);
      addMesh(group, 'descending_aorta', new THREE.CylinderGeometry(0.011, 0.009, 0.44, 12), arteryMat, [0.012, 1.11, -0.015]);

      // Superior & Inferior Vena Cava
      addMesh(group, 'vena_cava', new THREE.CylinderGeometry(0.012, 0.011, 0.48, 12), veinMat, [-0.022, 1.14, -0.005]);

      // Carotid & Femoral Major Vessels
      for (const side of [-1, 1]) {
        addMesh(group, 'carotid_artery', new THREE.CylinderGeometry(0.0055, 0.0055, 0.22, 8), arteryMat, [side * 0.024, 1.49, 0.015]);
        addMesh(group, 'femoral_artery', new THREE.CylinderGeometry(0.006, 0.0045, 0.42, 8), arteryMat, [side * hipW * 0.72, 0.67, 0.025]);
      }
      break;
    }

    case 'respiratory': {
      const lungMat = mat('#F472B6', 0.6, 0.04);
      const tracheaMat = mat('#38BDF8', 0.4, 0.05);

      // Trachea & Main Bronchi
      addMesh(group, 'trachea', new THREE.CylinderGeometry(0.014, 0.014, 0.18, 14), tracheaMat, [0, 1.45, 0.015]);
      addMesh(group, 'right_bronchus', new THREE.CylinderGeometry(0.01, 0.009, 0.065, 10), tracheaMat, [-0.025, 1.35, 0.01], [0, 0, 0.85]);
      addMesh(group, 'left_bronchus', new THREE.CylinderGeometry(0.009, 0.008, 0.075, 10), tracheaMat, [0.028, 1.35, 0.01], [0, 0, -0.95]);

      // Right Lung (3 lobes, slightly larger) & Left Lung (2 lobes + cardiac notch)
      addMesh(group, 'right_lung', new THREE.CapsuleGeometry(0.055, 0.14, 10, 18), lungMat, [-0.068, 1.3, 0.01], [0, 0, -0.08], [0.95, 1.05, 0.82]);
      addMesh(group, 'left_lung', new THREE.CapsuleGeometry(0.05, 0.135, 10, 18), lungMat, [0.068, 1.3, 0.01], [0, 0, 0.08], [0.9, 1.02, 0.82]);
      break;
    }

    case 'nervous': {
      const brainMat = mat('#FDE047', 0.5, 0.05);
      const nerveMat = mat('#FACC15', 0.45, 0.08);

      // Brain (2 Cerebral Hemispheres + Cerebellum)
      addMesh(group, 'brain', new THREE.SphereGeometry(0.062, 18, 16), brainMat, [-0.024, 1.68, 0.005], [0, 0, 0], [0.85, 1.0, 1.15]);
      addMesh(group, 'cerebrum_l', new THREE.SphereGeometry(0.062, 18, 16), brainMat, [0.024, 1.68, 0.005], [0, 0, 0], [0.85, 1.0, 1.15]);
      addMesh(group, 'cerebellum', new THREE.SphereGeometry(0.036, 14, 12), nerveMat, [0, 1.62, -0.045], [0, 0, 0], [1.2, 0.75, 0.8]);

      // Spinal Cord & Sciatic/Brachial Plexus Branches
      addMesh(group, 'spinal_cord', new THREE.CylinderGeometry(0.009, 0.007, 0.68, 10), nerveMat, [0, 1.24, -0.042]);
      for (const side of [-1, 1]) {
        addMesh(group, 'sciatic_nerve', new THREE.CylinderGeometry(0.0045, 0.0035, 0.44, 8), nerveMat, [side * hipW * 0.75, 0.66, -0.02]);
      }
      break;
    }

    case 'digestive': {
      const liverMat = mat('#7C2D12', 0.4, 0.08);
      const stomachMat = mat('#FB923C', 0.55, 0.04);
      const intestineMat = mat('#FDBA74', 0.6, 0.02);

      // Esophagus
      addMesh(group, 'esophagus', new THREE.CylinderGeometry(0.009, 0.009, 0.26, 10), stomachMat, [0, 1.36, -0.005]);
      // Liver (RUQ - viewer's left = -X)
      addMesh(group, 'liver', new THREE.SphereGeometry(0.065, 16, 14), liverMat, [-0.055, 1.14, 0.025], [0, 0, -0.25], [1.25, 0.75, 0.85]);
      // Stomach (LUQ - viewer's right = +X)
      addMesh(group, 'stomach', new THREE.CapsuleGeometry(0.035, 0.06, 8, 14), stomachMat, [0.052, 1.13, 0.028], [0, 0, 0.55]);
      // Intestines
      addMesh(group, 'intestines', new THREE.TorusGeometry(0.062, 0.022, 10, 20), intestineMat, [0, 0.99, 0.028], [0, 0, 0], [1.1, 0.95, 0.7]);
      break;
    }

    case 'urinary': {
      const kidneyMat = mat('#9F1239', 0.45, 0.05);
      const bladderMat = mat('#F59E0B', 0.5, 0.05);

      for (const side of [-1, 1]) {
        // Right kidney slightly lower than left
        const y = side === -1 ? 1.07 : 1.095;
        addMesh(group, 'kidneys', new THREE.CapsuleGeometry(0.022, 0.038, 8, 12), kidneyMat, [side * 0.055, y, -0.035]);
        addMesh(group, 'ureters', new THREE.CylinderGeometry(0.0035, 0.0035, 0.22, 8), bladderMat, [side * 0.038, 0.96, -0.015], [0, 0, -side * 0.14]);
      }
      addMesh(group, 'bladder', new THREE.SphereGeometry(0.032, 14, 12), bladderMat, [0, 0.86, 0.025]);
      break;
    }

    case 'reproductive': {
      const reproMat = mat('#EC4899', 0.5, 0.06);
      if (isFemale) {
        addMesh(group, 'uterus', new THREE.ConeGeometry(0.032, 0.065, 14), reproMat, [0, 0.88, 0.01], [Math.PI, 0, 0]);
        for (const side of [-1, 1]) {
          addMesh(group, 'ovaries', new THREE.SphereGeometry(0.014, 12, 10), reproMat, [side * 0.048, 0.895, 0.005]);
          addMesh(group, 'mammary_glands', new THREE.SphereGeometry(0.045, 14, 12), reproMat, [side * 0.072, 1.33, 0.085], [0, 0, 0], [1, 0.9, 0.75]);
        }
        addMesh(group, 'vagina', new THREE.CylinderGeometry(0.014, 0.012, 0.06, 12), reproMat, [0, 0.82, 0.012]);
      } else {
        addMesh(group, 'prostate', new THREE.SphereGeometry(0.022, 14, 12), reproMat, [0, 0.835, 0.015]);
        addMesh(group, 'vas_deferens', new THREE.TorusGeometry(0.028, 0.0035, 8, 16, Math.PI), reproMat, [0, 0.81, 0.02]);
        for (const side of [-1, 1]) {
          addMesh(group, 'testes', new THREE.SphereGeometry(0.017, 12, 10), reproMat, [side * 0.018, 0.765, 0.038]);
        }
      }
      break;
    }

    case 'endocrine': {
      const endoMat = mat('#A855F7', 0.4, 0.1);
      addMesh(group, 'thyroid', new THREE.TorusGeometry(0.022, 0.007, 8, 16, Math.PI * 1.2), endoMat, [0, 1.49, 0.026], [Math.PI / 2, 0, -0.3]);
      addMesh(group, 'pituitary', new THREE.SphereGeometry(0.01, 10, 10), endoMat, [0, 1.64, 0.01]);
      for (const side of [-1, 1]) {
        addMesh(group, 'adrenal_gland', new THREE.ConeGeometry(0.014, 0.02, 10), endoMat, [side * 0.055, 1.13, -0.035]);
      }
      break;
    }

    case 'lymphatic': {
      const lymphMat = mat('#10B981', 0.45, 0.06);
      // Spleen (LUQ = +X)
      addMesh(group, 'spleen', new THREE.SphereGeometry(0.034, 14, 12), lymphMat, [0.095, 1.13, -0.02], [0, 0, 0.3], [0.8, 1.2, 0.7]);
      // Thymus
      addMesh(group, 'thymus', new THREE.BoxGeometry(0.03, 0.035, 0.015), lymphMat, [0, 1.38, 0.05]);
      // Lymph Nodes (Cervical, Axillary, Inguinal)
      for (const side of [-1, 1]) {
        addMesh(group, 'lymph_node_cervical', new THREE.SphereGeometry(0.009, 8, 8), lymphMat, [side * 0.038, 1.5, 0.015]);
        addMesh(group, 'lymph_node_axillary', new THREE.SphereGeometry(0.01, 8, 8), lymphMat, [side * 0.135, 1.36, 0.01]);
        addMesh(group, 'lymph_node_inguinal', new THREE.SphereGeometry(0.01, 8, 8), lymphMat, [side * 0.065, 0.85, 0.035]);
      }
      break;
    }

    case 'sensory': {
      const sensoryMat = mat('#2DD4BF', 0.3, 0.15);
      for (const side of [-1, 1]) {
        addMesh(group, 'eyes', new THREE.SphereGeometry(0.015, 14, 12), sensoryMat, [side * 0.032, 1.68, 0.075]);
        addMesh(group, 'ears', new THREE.TorusGeometry(0.016, 0.005, 8, 14), sensoryMat, [side * 0.088, 1.66, 0], [0, Math.PI / 2, 0]);
      }
      break;
    }
  }

  return group;
}
