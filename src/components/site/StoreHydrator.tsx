"use client";

import { useEffect } from "react";
import { useProgressStore } from "@/lib/store/progress";
import { useAccountStore } from "@/lib/store/account";

export function StoreHydrator() {
  useEffect(() => {
    void useProgressStore.persist.rehydrate();
    void useAccountStore.persist.rehydrate();
  }, []);
  return null;
}
