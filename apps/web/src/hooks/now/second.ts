import { secondTick } from "@t3tools/client/clock";
import { useSyncExternalStore } from "react";

import { useOwnerWindow } from "../../lib/owner-window";
import { visibleClock } from "../../lib/visible/clock";

export function useNowSecond(): number {
  const clock = visibleClock(secondTick, useOwnerWindow());
  return useSyncExternalStore(clock.subscribe, clock.getSnapshot, clock.getSnapshot);
}
