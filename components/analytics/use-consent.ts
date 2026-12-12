"use client";

import { useSyncExternalStore } from "react";
import { readConsent, subscribeToConsent } from "@/lib/analytics/consent";

/** undefined while rendering on the server: the choice is only known in the browser. */
export const useConsent = () =>
  useSyncExternalStore(subscribeToConsent, readConsent, () => undefined);
