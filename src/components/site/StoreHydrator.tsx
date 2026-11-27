"use client";

import { useEffect } from "react";
import { useProgressStore } from "@/lib/store/progress";

export function StoreHydrator() {
  useEffect(() => {
    void useProgressStore.persist.rehydrate();
  }, []);
  return null;
}
