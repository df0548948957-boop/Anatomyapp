import { BiologicalSex, BodySystemId, OpacityLayerId } from '../types/anatomy';

export const NIH_HRA_BODY_URLS: Record<BiologicalSex, string> = {
  female:
    'https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb',
  male:
    'https://cdn.humanatlas.io/digital-objects/ref-organ/united-male/v1.5/assets/3d-vh-m-united.glb',
};

export const NIH_HRA_MICRO_URLS: Record<string, string> = {
  heart_internal:
    'https://cdn.humanatlas.io/digital-objects/ref-organ/heart-female/v1.3/assets/3d-vh-f-heart.glb',
};

const SYSTEM_MESH_KEYWORDS: Record<BodySystemId, string[]> = {
  cardiovascular: [
    'heart', 'cor', 'myocard', 'ventricle', 'atrium', 'aorta', 'artery',
    'vein', 'vena_cava', 'carotid', 'coronary', 'vascular', 'blood',
  ],
  respiratory: [
    'lung', 'pulmo', 'trachea', 'bronch', 'larynx', 'pharynx', 'diaphragm',
    'alveol', 'pleura',
  ],
  skeletal: [
    'bone', 'skull', 'cranium', 'rib', 'sternum', 'spine', 'vertebra',
    'pelvis', 'femur', 'tibia', 'fibula', 'humerus', 'radius', 'ulna',
    'clavicle', 'scapula', 'patella', 'sacrum', 'skeleton', 'thorax', 'cartilage',
  ],
  muscular: [
    'muscle', 'pectoral', 'deltoid', 'bicep', 'tricep', 'quadricep',
    'gastrocnemius', 'abdomin', 'tendon', 'rectus', 'oblique', 'glute', 'fascia',
  ],
  nervous: [
    'brain', 'cerebr', 'cerebell', 'brainstem', 'medulla', 'pons', 'spinal',
    'nerve', 'sciatic', 'vagus', 'ganglion', 'meninges',
  ],
  digestive: [
    'stomach', 'liver', 'hepar', 'intestin', 'colon', 'esophagus',
    'duodenum', 'gallbladder', 'pancreas', 'rectum', 'cecum', 'ileum',
  ],
  urinary: ['kidney', 'ren', 'ureter', 'bladder', 'urethra'],
  reproductive: [
    'uterus', 'ovary', 'ovaries', 'fallopian', 'vagina', 'cervix',
    'mammary', 'breast', 'prostate', 'testis', 'testes', 'vas_deferens',
    'epididymis', 'seminal', 'penis', 'scrotum',
  ],
  lymphatic: ['spleen', 'thymus', 'lymph', 'tonsil'],
  endocrine: ['thyroid', 'adrenal', 'pituitary', 'parathyroid', 'pineal'],
  integumentary: ['skin', 'integument', 'epidermis', 'dermis', 'adipose', 'subcutaneous', 'fat'],
  sensory: ['eye', 'ear', 'retina', 'cornea', 'cochlea', 'tympanic'],
};

const DEEP_MUSCLE_KEYWORDS = [
  'deep', 'intercostal', 'diaphragm', 'iliopsoas', 'psoas', 'transversus',
  'multifidus', 'rotator', 'obturator', 'piriformis', 'quadratus', 'pectineus',
];

export function classifyMeshToSystem(meshName: string): BodySystemId | null {
  const n = meshName.toLowerCase();
  for (const [sysId, keywords] of Object.entries(SYSTEM_MESH_KEYWORDS) as [
    BodySystemId,
    string[],
  ][]) {
    if (keywords.some((kw) => n.includes(kw))) {
      return sysId;
    }
  }
  return null;
}

export function classifyMeshToOpacityLayer(
  meshName: string,
  fallbackSystemId?: BodySystemId | null
): OpacityLayerId {
  const n = meshName.toLowerCase();

  if (n.includes('adipose') || n.includes('subcutaneous') || n.includes('fat')) {
    return 'adipose';
  }
  if (n.includes('skin') || n.includes('integument') || n.includes('epidermis') || n.includes('dermis')) {
    return 'skin';
  }

  const sys = fallbackSystemId ?? classifyMeshToSystem(n);
  switch (sys) {
    case 'integumentary':
      return 'skin';
    case 'muscular':
      return DEEP_MUSCLE_KEYWORDS.some((kw) => n.includes(kw))
        ? 'deep_muscles'
        : 'superficial_muscles';
    case 'skeletal':
      return 'skeletal';
    case 'nervous':
      return 'nervous';
    case 'cardiovascular':
      return 'cardiovascular';
    case 'respiratory':
      return 'respiratory';
    case 'digestive':
      return 'digestive';
    case 'urinary':
      return 'urinary';
    case 'reproductive':
      return 'reproductive';
    case 'lymphatic':
    case 'endocrine':
    case 'sensory':
    default:
      return 'additional_tissues';
  }
}
