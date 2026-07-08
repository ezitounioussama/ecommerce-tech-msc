"use client";

import { motion } from "motion/react";
import { IconMessage } from "@tabler/icons-react";
import { useChatStore } from "@/features/chat/store/chat-store";

export function ChatButton() {
  const { isOpen, open, messages } = useChatStore();
  const hasNewMessages = messages.length > 0;

  if (isOpen) return null;

  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={open}
      className="fixed bottom-6 right-6 z-50 flex h-12 items-center gap-2 rounded-full bg-foreground px-4 text-background shadow-lg transition-shadow hover:shadow-xl"
      aria-label="Open chat"
    >
      <IconMessage className="h-5 w-5" />
      <span className="text-sm font-medium">Chat</span>

      {hasNewMessages && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-accent-blue"
        />
      )}
    </motion.button>
  );
}
