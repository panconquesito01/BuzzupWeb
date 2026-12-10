"use client";

import { useCallback, useRef, useState } from "react";

/** Synchronous per-action locks, with a renderable snapshot for pending buttons. */
export function useActionLocks() {
  const locks = useRef(new Set<string>());
  const [keys, setKeys] = useState<string[]>([]);

  const acquire = useCallback((key: string) => {
    if (locks.current.has(key)) return false;
    locks.current.add(key);
    setKeys([...locks.current]);
    return true;
  }, []);

  const release = useCallback((key: string) => {
    locks.current.delete(key);
    setKeys([...locks.current]);
  }, []);

  return { acquire, release, keys };
}
