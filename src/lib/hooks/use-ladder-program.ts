"use client";

import { useCallback, useRef, useState } from "react";
import type { LadderRung } from "@/lib/plc/types";

export function useLadderProgram(initial: LadderRung[]) {
  const [rungs, setRungs] = useState<LadderRung[]>(initial);
  const past = useRef<LadderRung[][]>([]);
  const future = useRef<LadderRung[][]>([]);
  const [version, setVersion] = useState(0);

  const commit = useCallback(
    (updater: LadderRung[] | ((current: LadderRung[]) => LadderRung[])) => {
      setRungs((current) => {
        const next = typeof updater === "function" ? updater(current) : updater;
        if (JSON.stringify(next) === JSON.stringify(current)) return current;
        past.current = [...past.current.slice(-49), current];
        future.current = [];
        setVersion((value) => value + 1);
        return next;
      });
    },
    [],
  );

  const undo = useCallback(() => {
    setRungs((current) => {
      const previous = past.current[past.current.length - 1];
      if (!previous) return current;
      past.current = past.current.slice(0, -1);
      future.current = [current, ...future.current];
      setVersion((value) => value + 1);
      return previous;
    });
  }, []);

  const redo = useCallback(() => {
    setRungs((current) => {
      const next = future.current[0];
      if (!next) return current;
      future.current = future.current.slice(1);
      past.current = [...past.current, current];
      setVersion((value) => value + 1);
      return next;
    });
  }, []);

  const reset = useCallback((next: LadderRung[]) => {
    past.current = [];
    future.current = [];
    setRungs(next);
    setVersion((value) => value + 1);
  }, []);

  return {
    rungs,
    commit,
    undo,
    redo,
    reset,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    version,
  };
}
