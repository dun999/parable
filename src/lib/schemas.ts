import { z } from "zod";

const cm = z.number().positive().max(300);

/** Body measurements in centimetres. Every field is optional. */
export const MeasurementsSchema = z.object({
  heightCm: cm.optional(),
  chestCm: cm.optional(),
  waistCm: cm.optional(),
  hipsCm: cm.optional(),
  inseamCm: cm.optional(),
  armLengthCm: cm.optional(),
  headCircumferenceCm: cm.optional(),
});

/** The anonymous session id the browser keeps in sessionStorage. */
export const SessionIdSchema = z.string().min(1).max(100);

/** A design id from a URL segment or a request body (cuids are 25 characters). */
export const DesignIdSchema = z.string().min(1).max(100);
