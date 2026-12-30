import { createCourseService } from './courseService';
import { createEventService } from './eventService';
import { createReasonService } from './reasonService';
import { createRegisterService } from './registerService';

export const baseUrl = '/presences';

export const courseService = createCourseService();
export const eventService = createEventService();
export const reasonService = createReasonService();
export const registerService = createRegisterService();

export * from './http';
