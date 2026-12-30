import path from 'node:path';

// Relative to the website folder.
export const here = (p) => path.resolve(import.meta.dirname, '..', p);
