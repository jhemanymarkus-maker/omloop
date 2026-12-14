import { leesDenkniveau, maakClaudeLezer } from "@/lib/scanner/lezer";
import { Beperking, scanStatus, verwerkScan, type ScanOmgeving } from "@/lib/scanner/verwerk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const beperking = new Beperking(10, 100);

function omgeving(): ScanOmgeving {
  return {
    apiSleutel: process.env.ANTHROPIC_API_KEY || undefined,
    toegangscode: process.env.SCAN_TOEGANGSCODE || undefined,
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
  };
}

export function GET() {
  return Response.json({ status: scanStatus(omgeving()) }, { headers: { "Cache-Control": "no-store" } });
}

export function POST(verzoek: Request) {
  const instellingen = omgeving();
  const lezer = maakClaudeLezer(instellingen.apiSleutel ?? "", instellingen.model, leesDenkniveau(process.env.ANTHROPIC_EFFORT));
  return verwerkScan(verzoek, { omgeving: instellingen, lezer, beperking });
}
