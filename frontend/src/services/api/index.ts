import { createCourseService } from './courseService';
import { createEventService } from './eventService';
import { createRegisterService } from './registerService';

export const baseUrl = '/presences';

export const courseService = createCourseService();
export const eventService = createEventService();
export const registerService = createRegisterService();

export * from './http';
