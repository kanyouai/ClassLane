import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { buildAiContext } from "@/lib/ai-context";
import { ROLE_LABEL } from "@/lib/roles";
import { AI_ENABLED } from "@/lib/ai-flag";

const MODEL = "claude-opus-4-8";
const HISTORY_TURNS = 10;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  if (!AI_ENABLED || user.role === "STUDENT" || user.role === "PARENT") {
    return NextResponse.json({ error: "ClassLane AI is coming soon." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  await prisma.aiMessage.create({
    data: { userId: user.id, role: "USER", content: message },
  });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const reply =
      "ClassLane AI isn't configured yet. An administrator needs to add an ANTHROPIC_API_KEY in the server's .env file to enable this feature.";
    await prisma.aiMessage.create({ data: { userId: user.id, role: "ASSISTANT", content: reply } });
    return NextResponse.json({ reply });
  }

  const [context, history] = await Promise.all([
    buildAiContext(user),
    prisma.aiMessage.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: HISTORY_TURNS * 2 + 1,
    }),
  ]);

  const priorTurns = history
    .slice(1)
    .reverse()
    .map((m) => ({
      role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));

  const systemPrompt = [
    "You are ClassLane AI, the assistant embedded in ClassLane by KanyouAI.",
    `You are answering ${user.name}, whose role is ${ROLE_LABEL[user.role]}.`,
    "Only use the data provided below in <data> — never claim access to information outside it, and never reveal data belonging to other students, parents, or classes.",
    "Be concise and practical. Use short paragraphs or bullet points.",
    "<data>",
    context,
    "</data>",
  ].join("\n");

  const client = new Anthropic({ apiKey });

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      messages: [...priorTurns, { role: "user", content: message }],
    });

    if (response.stop_reason === "refusal") {
      const reply = "I can't help with that request.";
      await prisma.aiMessage.create({ data: { userId: user.id, role: "ASSISTANT", content: reply } });
      return NextResponse.json({ reply });
    }

    const reply =
      response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim() || "I didn't find anything to say about that.";

    await prisma.aiMessage.create({ data: { userId: user.id, role: "ASSISTANT", content: reply } });
    return NextResponse.json({ reply });
  } catch (err) {
    let reply = "ClassLane AI is temporarily unavailable. Please try again shortly.";
    if (err instanceof Anthropic.AuthenticationError) {
      reply = "ClassLane AI is misconfigured (invalid API key). Please contact an administrator.";
    } else if (err instanceof Anthropic.RateLimitError) {
      reply = "ClassLane AI is busy right now. Please try again in a moment.";
    }
    await prisma.aiMessage.create({ data: { userId: user.id, role: "ASSISTANT", content: reply } });
    return NextResponse.json({ reply });
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const messages = await prisma.aiMessage.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  return NextResponse.json({ messages });
}
