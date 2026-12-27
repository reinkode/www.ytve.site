// Tells open dashboards that something was recorded. It works inside one server process; dashboards also
// ask every 10 seconds, which covers anything recorded by another one.
export type Recorded = { type: string; path: string };
type Listener = (recorded: Recorded) => void;

// The proxy and the routes may be bundled apart, so the list hangs from the process itself.
const shared = globalThis as typeof globalThis & { analyticsListeners?: Set<Listener> };
const listeners = (shared.analyticsListeners ??= new Set<Listener>());

export function announce(recorded: Recorded) {
  for (const listener of listeners) listener(recorded);
}

/** Returns how to stop listening, or nothing when there are too many dashboards open. */
export function listen(listener: Listener) {
  if (listeners.size >= 100) return;
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
