import { useCallback, useEffect, useRef, useState } from "react";

import { BackendUnavailableError } from "./lovable-api";

export type LoadProblem = "failed" | "unavailable";

export type Loaded<T> = {
  data: T | undefined;
  /** True while a request is out; `data` keeps the last answer meanwhile. */
  loading: boolean;
  problem: LoadProblem | undefined;
  reload: () => void;
};

/** Runs a request when `key` changes and on `reload`; a slower, older answer never replaces a newer one. */
export function useLoad<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<{ data: T | undefined; loading: boolean; problem: LoadProblem | undefined }>({
    data: undefined,
    loading: true,
    problem: undefined,
  });
  const latest = useRef(load);
  latest.current = load;
  const run = useRef(0);

  const reload = useCallback(() => {
    const id = ++run.current;
    setState((previous) => ({ ...previous, loading: true, problem: undefined }));
    latest
      .current()
      .then((data) => {
        if (run.current === id) setState({ data, loading: false, problem: undefined });
      })
      .catch((error: unknown) => {
        if (run.current !== id) return;
        setState((previous) => ({
          ...previous,
          loading: false,
          problem: error instanceof BackendUnavailableError ? "unavailable" : "failed",
        }));
      });
  }, []);

  useEffect(() => {
    reload();
  }, [key, reload]);

  return { ...state, reload };
}

/** The value, a moment after it stops changing: for searching as someone types. */
export function useDebounced<T>(value: T, ms = 250): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
