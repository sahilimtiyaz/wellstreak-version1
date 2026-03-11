import { GET as getWidgetScript } from "@/app/widget.js/route";

export const runtime = "nodejs";

export async function GET() {
  return getWidgetScript();
}
