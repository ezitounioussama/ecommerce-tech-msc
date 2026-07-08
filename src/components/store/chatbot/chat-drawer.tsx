"use client";

import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  IconX,
  IconTrash,
  IconMessage,
  IconArrowUp,
} from "@tabler/icons-react";
import { useChat } from "@/hooks/use-chat";
import { ChatMessage } from "./chat-message";

export function ChatDrawer() {
  const {
    messages,
    isOpen,
    isLoading,
    close,
    clear,
    sendMessage,
  } = useChat();

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) close();
    },
    [close],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const input = inputRef.current;
      if (!input || !input.value.trim() || isLoading) return;
      const val = input.value;
      input.value = "";
      sendMessage(val);
    },
    [isLoading, sendMessage],
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
            onClick={handleBackdropClick}
          />
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="fixed bottom-24 right-6 z-[60] flex h-[520px] w-[380px] flex-col rounded-xl border border-border bg-background shadow-2xl max-sm:inset-x-4 max-sm:bottom-4 max-sm:w-auto max-sm:h-[calc(100dvh-120px)]"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-blue/20">
                  <IconMessage className="h-3.5 w-3.5 text-accent-blue" />
                </div>
                <h2 className="text-sm font-medium text-foreground">
                  TechSphere Assistant
                </h2>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    onClick={clear}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground"
                    aria-label="Clear chat"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={close}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Close chat"
                >
                  <IconX className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={listRef}
              className="flex-1 overflow-y-auto px-4 py-4 scroll-smooth"
            >
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-blue/10">
                    <IconMessage className="h-5 w-5 text-accent-blue" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Hello! I&apos;m the TechSphere assistant. Ask me about
                    products, orders, or anything else!
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {messages.map((msg) => (
                    <ChatMessage key={msg.id} message={msg} />
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-border px-4 py-3"
            >
              <input
                ref={inputRef}
                type="text"
                placeholder="Type your message..."
                maxLength={2000}
                disabled={isLoading}
                className="flex h-9 flex-1 rounded-lg border border-input bg-input/30 px-3 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                aria-label="Send message"
              >
                <IconArrowUp className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
