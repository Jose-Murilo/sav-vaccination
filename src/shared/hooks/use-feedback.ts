import { useState } from "react";

export function useFeedback() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>, success: string) {
    setMessage("");
    setBusy(true);
    try {
      await action();
      setError(false);
      setMessage(success);
      return true;
    } catch (failure) {
      setError(true);
      setMessage(
        failure instanceof Error
          ? failure.message
          : "Não foi possível completar a operação.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { message, error, busy, run };
}
