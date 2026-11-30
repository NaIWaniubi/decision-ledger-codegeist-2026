/** Minimal in-memory Forge API mock for unit tests. */
const store = new Map<string, unknown>();

export const storage = {
  async get(key: string) {
    return store.get(key);
  },
  async set(key: string, value: unknown) {
    store.set(key, value);
  },
  async delete(key: string) {
    store.delete(key);
  },
};

export const asApp = () => ({
  async requestJira(_route: unknown, _options?: unknown) {
    return new Response('{}', { status: 200 });
  },
  async requestConfluence(_route: unknown, _options?: unknown) {
    return new Response('{}', { status: 200 });
  },
});

export function route(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce((acc, part, i) => acc + part + (values[i] ?? ''), '');
}
