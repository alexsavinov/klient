import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

globalThis.matchMedia = () => ({ matches: false }) as MediaQueryList;
afterEach(cleanup);
