import { env } from "@/lib/config/env";

export async function POST(req: Request) {
  try {
    const { message, history } = await req.json();

    if (!message || typeof message !== "string") {
      return Response.json({ error: "Message is required." }, { status: 400 });
    }

    const n8nRes = await fetch(env.n8nWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
      signal: AbortSignal.timeout(60000),
    });

    if (!n8nRes.ok) {
      const errText = await n8nRes.text().catch(() => "");
      console.error("[chat] n8n error:", n8nRes.status, errText);
      return Response.json(
        { error: "Sorry, the AI assistant is unavailable right now." },
        { status: 502 },
      );
    }

    const data = await n8nRes.json();
    const reply: string = Array.isArray(data) ? data[0]?.reply : data?.reply;
    if (!reply) {
      return Response.json(
        { error: "Sorry, the AI assistant returned an empty response." },
        { status: 502 },
      );
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: reply })}\n\n`));
        } finally {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("[chat] unexpected error:", err);
    return Response.json(
      { error: "An unexpected error occurred." },
      { status: 500 },
    );
  }
}
