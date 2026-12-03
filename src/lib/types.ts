import type { IdentifiedMaterial } from "./ai/materialAnalysis";
import type { CostumeDesignResponse, DesignResponse } from "./ai/costumeGeneration";

export type { IdentifiedMaterial, CostumeDesignResponse, DesignResponse };

export interface MeasurementsInput {
  label?: string;
  heightCm?: number;
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  inseamCm?: number;
  armLengthCm?: number;
  headCircumferenceCm?: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: Record<string, unknown>;
}

export interface DesignWithRelations {
  id: string;
  costumeName: string;
  concept: string;
  renderImageUrl: string | null;
  wasteDivertedKg: number;
  estimatedTimeHours: number;
  difficultyLevel: string;
  isPublic: boolean;
  likes: number;
  createdAt: Date;
  components: CostumeDesignResponse["components"];
  assemblySteps: CostumeDesignResponse["assemblySteps"];
  safetyNotes: string[];
}

export type DifficultyLevel = "easy" | "medium" | "hard";

export type DesignStep = "upload" | "materials" | "measurements" | "generate" | "result";
