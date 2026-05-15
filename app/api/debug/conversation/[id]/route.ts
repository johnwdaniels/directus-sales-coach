import { NextRequest, NextResponse } from "next/server";
import { fetchConversationRaw } from "@/lib/elevenlabs";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, { params }: PageProps) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const { id } = await params;
    const conversationId = decodeURIComponent(id).trim();
    if (!conversationId) {
      return NextResponse.json(
        { error: "conversation id is required" },
        { status: 400 },
      );
    }
    const raw = await fetchConversationRaw(conversationId);
    return NextResponse.json(raw);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
