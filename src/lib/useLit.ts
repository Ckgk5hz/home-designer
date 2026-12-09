"use client";

import { daylight } from "./daylight";
import { useStore } from "./store";

/** Whether lamps and ceiling lights are on: by switch, or automatically after dark. */
export function useLit() {
  return useStore((s) => s.lights === "on" || (s.lights === "auto" && daylight(s.hour).night));
}
