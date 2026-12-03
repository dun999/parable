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
