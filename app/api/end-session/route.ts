import { NextRequest, NextResponse } from "next/server";
import { fetchTranscript } from "@/lib/elevenlabs";
import { generateCoachingReport } from "@/lib/coaching";
import { saveReport } from "@/lib/storage";
import { PERSONAS, type SessionReportPersona } from "@/lib/personas";
import { getCustomPersona } from "@/lib/customPersonas";

type EndSessionBody = {
  conversationId?: string;
  personaId?: string;
  customPersonaId?: string;
  /** Fallback when ElevenLabs transcript is not ready yet (same format as server: `SDR:` / `PROSPECT:` lines). */
  clientTranscript?: string;
};

export async function POST(request: NextRequest) {
  try {
    let body: EndSessionBody;
    try {
      body = (await request.json()) as EndSessionBody;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const conversationId = body.conversationId?.trim();
    const personaId = body.personaId?.trim();
    const customPersonaId = body.customPersonaId?.trim();
    const clientTranscript = body.clientTranscript?.trim() ?? "";

    if (!conversationId) {
      return NextResponse.json(
        { error: "conversationId is required" },
        { status: 400 },
      );
    }

    if (!personaId && !customPersonaId) {
      return NextResponse.json(
        { error: "personaId or customPersonaId is required" },
        { status: 400 },
      );
    }

    if (personaId && customPersonaId) {
      return NextResponse.json(
        { error: "Send only one of personaId or customPersonaId" },
        { status: 400 },
      );
    }

    let persona: SessionReportPersona;

    if (customPersonaId) {
      const custom = await getCustomPersona(customPersonaId);
      if (!custom) {
        return NextResponse.json(
          { error: "Custom persona not found" },
          { status: 404 },
        );
      }
      persona = {
        id: custom.id,
        name: custom.name,
        role: `${custom.role} · ${custom.company}`,
        difficulty: custom.difficulty,
        blurb: custom.blurb,
        agentId: process.env.NEXT_PUBLIC_AGENT_ID_CUSTOM ?? "",
        emoji: "🎯",
      };
    } else {
      const staticPersona = PERSONAS.find((p) => p.id === personaId);
      if (!staticPersona) {
        return NextResponse.json({ error: "Persona not found" }, { status: 404 });
      }
      persona = { ...staticPersona };
    }

    const { transcript, turnCount, rawData } = await fetchTranscript(conversationId);
    const formatted = transcript.trim();
    const resolvedTranscript = formatted || clientTranscript;
    const clientTurns = clientTranscript
      ? clientTranscript.split("\n").filter((l) => l.trim().length > 0).length
      : 0;
    const resolvedTurnCount =
      turnCount > 0 ? turnCount : clientTurns > 0 ? clientTurns : 0;

    console.log(
      `[end-session] conversationId=${conversationId}, turnCount=${resolvedTurnCount} (api=${turnCount}, clientLines=${clientTurns}), transcriptPreview=${resolvedTranscript.slice(0, 200)}`,
    );

    let transcriptForModel = resolvedTranscript;
    if (!transcriptForModel) {
      transcriptForModel = [
        "[NO TRANSCRIPT CAPTURED]",
        "",
        "No spoken dialogue from the SDR or prospect was available for this session. Possible reasons: the call ended before any exchange, the transcript was not ready yet, only non-spoken events were logged, or a connection issue.",
        "",
        "Produce a full coaching report anyway: use low scores (typically 1–3) where you cannot observe behavior, state clearly that feedback is limited by missing evidence, and give concrete next steps (e.g. run a longer call with working mic, wait a few seconds after hang-up before ending, verify agent and network).",
      ].join("\n");
    }

    const report = await generateCoachingReport(
      transcriptForModel,
      persona,
      resolvedTurnCount,
    );
    const reportId = `rpt_${conversationId}`;

    await saveReport(reportId, {
      conversationId,
      report,
      transcript: resolvedTranscript || transcriptForModel,
      turnCount: resolvedTurnCount,
      persona,
      rawConversation: rawData,
      createdAt: Date.now(),
    });

    return NextResponse.json({ reportId });
  } catch (err) {
    console.error("[api/end-session]", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
