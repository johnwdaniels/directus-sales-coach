import { NextRequest, NextResponse } from "next/server";
import { getReport } from "@/lib/storage";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);

  const data = await getReport(decodedId);
  if (data === null) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}
