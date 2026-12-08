export type BiologicalSex = 'male' | 'female';

export type BodySystemId =
  | 'skeletal'
  | 'muscular'
  | 'nervous'
  | 'cardiovascular'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'reproductive'
  | 'endocrine'
  | 'lymphatic'
  | 'integumentary'
  | 'sensory';

export type AnatomicalLayerId =
  | 'skin'
  | 'muscles'
  | 'bones'
  | 'viscera'
  | 'vessels'
  | 'nerves'
  | 'deep_tissues';

export type ClippingAxis = 'none' | 'axial' | 'sagittal' | 'coronal';

export type BottomTabId =
  | 'systems'
  | 'layers'
  | 'view'
  | 'glossary'
  | 'study'
  | null;

export interface BodySystemMeta {
  id: BodySystemId;
  hebrewName: string;
  englishName: string;
  phoneticHebrew: string;
  layer: AnatomicalLayerId;
  accentColor: string;
  descriptionHe: string;
  maleModelPath: string;
  femaleModelPath: string;
}

export interface AnatomicalLayerMeta {
  id: AnatomicalLayerId;
  order: number;
  hebrewName: string;
  englishName: string;
  phoneticHebrew: string;
  systemIds: BodySystemId[];
}

export interface OrganMetadata {
  id: string;
  meshNames: string[];
  systemId: BodySystemId;
  sexSpecific?: BiologicalSex | 'both';
  hebrewName: string;
  englishName: string;
  phoneticHebrew: string;
  clinicalSignificance: string;
  physiologicalFunction: string;
  anatomicalLocation: string;
  connectedSystems: BodySystemId[];
  focusPosition: [number, number, number];
  focusTarget: [number, number, number];
  microSubSceneId?: string;
}

export interface MicroSubSceneMeta {
  id: string;
  organId: string;
  hebrewName: string;
  englishName: string;
  phoneticHebrew: string;
  modelPath: string;
  keyStructures: string[];
}

export interface GlossaryEntry {
  id: string;
  hebrewTerm: string;
  englishTerm: string;
  phoneticNikud: string;
  plainExplanation: string;
  clinicalExplanation: string;
  systemId: BodySystemId;
  organId?: string;
}

export interface QuizQuestion {
  id: string;
  systemId: BodySystemId;
  questionHe: string;
  optionsHe: string[];
  correctIndex: number;
  explanationHe: string;
  relatedOrganId?: string;
}

export interface PhysiologyStep {
  timeRange: [number, number];
  titleHe: string;
  descriptionHe: string;
}

export interface PhysiologySimulation {
  id: 'cardiovascular' | 'respiratory' | 'nervous' | 'digestive' | 'muscular';
  hebrewTitle: string;
  englishTitle: string;
  phoneticHebrew: string;
  systemId: BodySystemId;
  focusOrganId: string;
  durationSeconds: number;
  steps: PhysiologyStep[];
}

export type AssetStatus = 'idle' | 'loading' | 'loaded' | 'missing' | 'error';

export interface AssetHealthRecord {
  path: string;
  labelHe: string;
  sex: BiologicalSex | 'micro';
  systemId?: BodySystemId;
  status: AssetStatus;
  progress: number;
  source?: 'local' | 'imported' | 'procedural';
  errorMessage?: string;
  triangleCount?: number;
}


export type OpacityLayerId =
  | 'skin'
  | 'adipose'
  | 'superficial_muscles'
  | 'deep_muscles'
  | 'skeletal'
  | 'nervous'
  | 'cardiovascular'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'reproductive'
  | 'additional_tissues';

export interface OpacityLayerMeta {
  id: OpacityLayerId;
  hebrewName: string;
  englishName: string;
  accentColor: string;
  defaultOpacity: number;
}
