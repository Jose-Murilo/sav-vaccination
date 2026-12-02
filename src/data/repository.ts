import { dataSchema, type Data } from "@/domain/models";
import { seedData } from "./seed";

export const STORAGE_KEY = "sav-vaccination.v1";
type Stored = { data: Data; notice: string };

export function readData(): Stored {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== null) {
    try {
      const result = dataSchema.safeParse(JSON.parse(raw));
      if (result.success) return { data: result.data, notice: "" };
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }

  return {
    data: seedData(),
    notice:
      raw === null
        ? "Dados fictícios de demonstração carregados neste navegador."
        : "Os dados locais estavam corrompidos. Os dados de demonstração foram restaurados.",
  };
}

export function writeData(data: Data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function withDataLock<T>(operation: () => T): Promise<T> {
  if (navigator.locks)
    return navigator.locks.request(
      STORAGE_KEY,
      { mode: "exclusive" },
      operation,
    );
  return Promise.resolve().then(operation);
}
