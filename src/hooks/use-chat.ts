"use client";

import { useCallback, useRef } from "react";
import { useChatStore, type ChatMessage } from "@/features/chat/store/chat-store";

export function useChat() {
  const store = useChatStore();
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || store.isLoading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: content.trim(),
    };

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
    };

    store.addMessage(userMsg);
    store.addMessage(assistantMsg);
    store.setLoading(true);
    store.setStreamingContent("");

    const abortController = new AbortController();
    abortRef.current = abortController;

    try {
      const history = store.messages
        .filter((m) => m.id !== userMsg.id && m.id !== assistantMsg.id)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content.trim(), history }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        store.appendToLast(err.error || "Sorry, something went wrong.");
        store.setLoading(false);
        store.setStreamingContent("");
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        store.appendToLast("Sorry, something went wrong.");
        store.setLoading(false);
        store.setStreamingContent("");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") break;

          try {
            const parsed = JSON.parse(data);
            if (parsed.token) {
              store.appendToLast(parsed.token);
            }
          } catch {
            // ignore malformed JSON chunks
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      store.appendToLast("Sorry, something went wrong. Please try again.");
    } finally {
      store.setLoading(false);
      store.setStreamingContent("");
      abortRef.current = null;
    }
  }, [store]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { ...store, sendMessage, abort };
}
