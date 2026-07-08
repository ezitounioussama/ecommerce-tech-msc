"use client";

import { motion } from "motion/react";
import { IconRobot, IconUser } from "@tabler/icons-react";
import type { ChatMessage } from "@/features/chat/store/chat-store";

interface ChatMessageProps {
  message: ChatMessage;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          isUser
            ? "bg-accent-blue/20 text-accent-blue"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {isUser ? (
          <IconUser className="h-3.5 w-3.5" />
        ) : (
          <IconRobot className="h-3.5 w-3.5" />
        )}
      </div>

      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-md"
            : "bg-card text-card-foreground border border-border rounded-tl-md"
        }`}
      >
        {message.content || (
          <span className="inline-flex gap-1">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/40 [animation-delay:0ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/40 [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/40 [animation-delay:300ms]" />
          </span>
        )}
      </div>
    </motion.div>
  );
}
