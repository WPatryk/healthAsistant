/**
 * TrainingPeaks Type Definitions
 */
import { z } from 'zod';

/**
 * Schema for TrainingPeaks credentials validation
 */
export const TrainingPeaksCredentialsSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  base_url: z.string().url('Invalid base URL'),
  calendar_url: z.string().url('Invalid calendar URL'),
});

/**
 * TrainingPeaks credentials and URL configuration
 */
export type TrainingPeaksCredentials = z.infer<
  typeof TrainingPeaksCredentialsSchema
>;
