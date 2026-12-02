/**
 * Whether this build offers New Pump Guide's sign-up (ADR 0058 §11).
 *
 * The server's `PLANNER_ENABLED` switch decides whether it will open a planner
 * account; this is the app's side of the same switch, set at build time with
 * `VITE_PLANNER_ENABLED=false`. Off, the first screen is the outlet sign-up as it
 * was, and the choice screen and the planner form send people there. On by
 * default, like the server's. Accounts already open keep working either way.
 */
export function plannerSignUpEnabled(): boolean {
  return import.meta.env.VITE_PLANNER_ENABLED !== 'false';
}

/**
 * Whether this build shows Kavach Shuruaat as FREE for a limited time (the sale, owner
 * 2 Dec 2026): the usual price struck through with "Free", and no word about paying. The
 * server's `PLANNER_FREE_OFFER` switch decides whether anyone is billed, and the plan card
 * follows the server's answer (`PlannerView.freeOffer`); this is the build-time side for the
 * screens that show before there is an account to ask about (the sign-up form, the switch
 * page). On by default, like the server's; `VITE_PLANNER_FREE_OFFER=false` puts the paid words back.
 */
export function plannerFreeOffer(): boolean {
  return import.meta.env.VITE_PLANNER_FREE_OFFER !== 'false';
}
