/**
 * API Clients
 */

export { IntervalsApiClient, createClientFromConfig } from './intervals-client.js';
export { IntervalsApiError, ValidationError } from './api-error.js';
export type {
  IntervalsConfig,
  WellnessData,
  ActivityData,
  EventData,
  AthleteData,
} from '../types/intervals-types.js';
