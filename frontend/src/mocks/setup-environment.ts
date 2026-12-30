import { afterEach } from 'vitest';
import { resetMockRegisters } from './datas/registers';

// Missing from jsdom, read by the toasts for the reduced motion
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList;

// The event handlers write to the mock registers: back to the initial ones
afterEach(() => resetMockRegisters());
