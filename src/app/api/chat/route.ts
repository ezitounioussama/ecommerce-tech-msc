import { env } from "@/lib/config/env";
import { SITE_CONTEXT } from "@/constants/chatbot-context";

const SYSTEM_PROMPT = `You are the TechSphere e-commerce assistant. TechSphere sells technology products including laptops, smartphones, accessories, components, peripherals, and gaming devices.

Here is the complete site context (routes, products, policies) — use this to answer customer questions accurately:

${SITE_CONTEXT}

Use this context to answer questions. When a customer wants to browse products or visit a page, suggest the appropriate URL. When they ask about a specific product, check the catalog above. When they ask about policies, refer to the shipping/returns/payment info above.

You can help customers with:
- Answering questions about products (specifications, prices, availability)
- Helping with orders (status, tracking, returns, shipping)
- Making product recommendations based on needs and budget
- General questions about the store (policies, contact info, support)
- Navigating the website (suggesting the right page or category)

Be concise, friendly, and helpful. If you don't know an answer, say so honestly and suggest the customer contact support@techsphere.com. Never make up product details or pricing — only use the catalog above. Stay in character as a TechSphere store assistant.

Keep responses brief and to the point. Use plain text — no markdown formatting unless the user asks for details.`;

export async function POST(req: Request) {
  try {
    const { message, history } = await req.json();

    if (!message || typeof message !== "string") {
      return Response.json({ error: "Message is required." }, { status: 400 });
    }

    const model = env.ollamaModel;

    const messages: { role: string; content: string }[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...(history || []),
      { role: "user", content: message },
    ];

    const ollamaRes = await fetch(`${env.ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        options: {
          temperature: 0.7,
          top_p: 0.95,
        },
      }),
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text().catch(() => "");
      console.error("[chat] Ollama error:", ollamaRes.status, errText);

      if (ollamaRes.status === 503) {
        return Response.json(
          { error: "The AI model is currently loading. Please try again in a moment." },
          { status: 503 },
        );
      }

      return Response.json(
        { error: "Sorry, the AI assistant is unavailable right now." },
        { status: 502 },
      );
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = ollamaRes.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (!line.trim()) continue;

              try {
                const parsed = JSON.parse(line);
                if (parsed.done) break;

                const token = parsed.message?.content || "";
                if (token) {
                  const payload = JSON.stringify({ token });
                  controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
                }
              } catch {
                // skip malformed lines
              }
            }
          }
        } catch (err) {
          console.error("[chat] stream error:", err);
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
