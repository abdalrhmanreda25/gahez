/**
 * Feature switches. Safe to import from server and client code.
 *
 * Camera monitoring is off by default: no nav item, no monitor pages, and students take exams
 * without a camera. All of its code stays in place. To bring it back, set
 * NEXT_PUBLIC_ENABLE_MONITORING=true and restart or rebuild.
 */
export const MONITORING_ENABLED = process.env.NEXT_PUBLIC_ENABLE_MONITORING === "true";
