/** Minimal in-memory Forge KVS mock for unit tests. */
const store = new Map<string, unknown>();

export default {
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
