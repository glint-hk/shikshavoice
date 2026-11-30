import "@testing-library/jest-dom/vitest";

const store = new Map<string, string>();
// Node-environment test files (e.g. API route tests) have no window
if (typeof window !== "undefined") Object.defineProperty(window, "localStorage", {
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  },
  configurable: true,
});
