import { getSubjects } from "@/lib/data";

/** Every page the kiosk can show; the service worker precaches them for offline use. */
export function GET() {
  const ids = getSubjects().map((s) => s.id);
  return Response.json(["/", "/register", "/subjects", "/result", ...ids.flatMap((id) => [`/intro/${id}`, `/test/${id}`])]);
}
