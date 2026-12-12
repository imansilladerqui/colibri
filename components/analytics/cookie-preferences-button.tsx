"use client";

import { openCookiePreferences } from "@/lib/analytics/consent";
import { Button } from "@/components/ui/button";

export const CookiePreferencesButton = () => (
  <Button variant="secondary" onClick={openCookiePreferences}>
    Cambiar preferencias de cookies
  </Button>
);
