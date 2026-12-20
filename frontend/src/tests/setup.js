import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Node 26 ships a global localStorage proxy that can be undefined without --localstorage-file,
// shadowing jsdom's implementation under Vitest. Provide a reliable in-memory Storage polyfill.
function createStorageMock() {
  let store = new Map();
  return {
    getItem: (key) => (store.has(String(key)) ? store.get(String(key)) : null),
    setItem: (key, value) => {
      store.set(String(key), String(value));
    },
    removeItem: (key) => {
      store.delete(String(key));
    },
    clear: () => {
      store = new Map();
    },
    get length() {
      return store.size;
    },
    key: (index) => Array.from(store.keys())[index] ?? null,
  };
}

if (!globalThis.localStorage || typeof globalThis.localStorage.setItem !== 'function') {
  const mockStorage = createStorageMock();
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  cleanup();
  globalThis.localStorage.clear();
});

Object.defineProperty(window, 'scrollTo', {
  value: () => {},
  writable: true,
});
