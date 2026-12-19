import { notFound } from "next/navigation";
import { MONITORING_ENABLED } from "@/lib/features";

/** Every monitor page is a 404 while camera monitoring is switched off. */
export default function MonitorLayout({ children }: { children: React.ReactNode }) {
  if (!MONITORING_ENABLED) notFound();
  return children;
}
