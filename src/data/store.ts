import { create } from "zustand";
import type { Data } from "@/domain/models";
import { readData, STORAGE_KEY, withDataLock, writeData } from "./repository";
import { seedData } from "./seed";

type Store = { data: Data; notice: string };
export const useSav = create<Store>(() => ({ data: seedData(), notice: "" }));

function storageError() {
  return "O armazenamento do navegador está indisponível. Verifique suas configurações e tente novamente.";
}

export async function refreshData() {
  try {
    await withDataLock(() => {
      const stored = readData();
      if (stored.notice) writeData(stored.data);
      useSav.setState((state) => ({
        data: stored.data,
        notice: stored.notice || state.notice,
      }));
    });
  } catch {
    useSav.setState({ notice: storageError() });
  }
}

export async function updateData(change: (data: Data) => void) {
  await withDataLock(() => {
    let stored: ReturnType<typeof readData>;
    try {
      stored = readData();
      if (stored.notice) writeData(stored.data);
    } catch {
      throw new Error(storageError());
    }
    if (stored.notice) useSav.setState(stored);
    // Work on a fresh snapshot so a rejected operation cannot touch the active store.
    try {
      change(stored.data);
    } catch (error) {
      const latest = readData();
      useSav.setState({ data: latest.data });
      throw error;
    }
    try {
      writeData(stored.data);
    } catch {
      throw new Error(storageError());
    }
    useSav.setState({ data: stored.data });
  });
}

export function watchStorage() {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) void refreshData();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

export function newId() {
  return globalThis.crypto.randomUUID();
}
