import Storage from "expo-sqlite/kv-store";
import { createJSONStorage } from "zustand/middleware";

/** Synchronous, so a persisted store is already hydrated on first render. */
export const syncKvStorage = {
  getItem: (name: string) => Storage.getItemSync(name),
  setItem: (name: string, value: string) => Storage.setItemSync(name, value),
  removeItem: (name: string) => Storage.removeItemSync(name),
};

export const jsonKvStorage = <T>() => createJSONStorage<T>(() => syncKvStorage);
