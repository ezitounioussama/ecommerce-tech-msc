"use client";

import { create } from "zustand";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatStore {
  messages: ChatMessage[];
  isOpen: boolean;
  isLoading: boolean;
  streamingContent: string;
  addMessage: (msg: ChatMessage) => void;
  appendToLast: (chunk: string) => void;
  setLoading: (v: boolean) => void;
  setStreamingContent: (v: string) => void;
  toggle: () => void;
  open: () => void;
  close: () => void;
  clear: () => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isOpen: false,
  isLoading: false,
  streamingContent: "",
  addMessage: (msg) =>
    set((s) => ({ messages: [...s.messages, msg] })),
  appendToLast: (chunk) =>
    set((s) => {
      const msgs = [...s.messages];
      const last = msgs[msgs.length - 1];
      if (last && last.role === "assistant") {
        msgs[msgs.length - 1] = { ...last, content: last.content + chunk };
      }
      return { messages: msgs };
    }),
  setLoading: (v) => set({ isLoading: v }),
  setStreamingContent: (v) => set({ streamingContent: v }),
  toggle: () => set((s) => ({ isOpen: !s.isOpen })),
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  clear: () => set({ messages: [], streamingContent: "" }),
}));
