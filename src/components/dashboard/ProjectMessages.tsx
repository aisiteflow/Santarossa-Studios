"use client";

import React, { useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { registerSessionFile } from "@/services/storage.service";
import { Button } from "@/components/ui/Button";
import type { ProjectMessage } from "@/types/platform";

interface ProjectMessagesProps {
  projectId: string;
  messages: ProjectMessage[];
  role: "client" | "production";
  theme?: "light" | "dark";
}

export function ProjectMessages({
  projectId,
  messages,
  role,
  theme = "light",
}: ProjectMessagesProps) {
  const { addProjectMessage } = useDemoStore();
  const [body, setBody] = useState("");
  const [attachmentName, setAttachmentName] = useState<string | undefined>();
  const [attachmentKey, setAttachmentKey] = useState<string | undefined>();

  const isDark = theme === "dark";

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !attachmentName) return;
    addProjectMessage({
      projectId,
      senderRole: role,
      body: body.trim() || `Shared file: ${attachmentName}`,
      attachmentName,
      attachmentSessionKey: attachmentKey,
    });
    setBody("");
    setAttachmentName(undefined);
    setAttachmentKey(undefined);
  };

  return (
    <div
      className={`rounded-2xl border p-5 sm:p-6 ${
        isDark
          ? "border-white/10 bg-[#111317] text-[#F7F7F5]"
          : "border-black/10 bg-white text-[#111214]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">
            {role === "client" ? "Project Messages" : "Client Messages"}
          </h2>
          <p className={`mt-0.5 text-xs ${isDark ? "text-[#A1A5AC]" : "text-zinc-500"}`}>
            Direct project communication — kept in one place.
          </p>
        </div>
      </div>

      <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <p className={`py-6 text-center text-xs ${isDark ? "text-[#A1A5AC]" : "text-zinc-500"}`}>
            No messages yet. Start a note below if you have a question or detail to share.
          </p>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderRole === role;
            const unread = role === "client" ? !msg.readByClient : !msg.readByStudio;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    isOwn
                      ? isDark
                        ? "bg-[#F7F7F5] text-[#090A0C]"
                        : "bg-[#111214] text-white"
                      : isDark
                      ? "border border-white/10 bg-[#17191D] text-[#F7F7F5]"
                      : "bg-[#F7F7F5] text-[#111214]"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] opacity-75">
                    <span className="font-medium">{msg.senderName}</span>
                    {unread && (
                      <span className="rounded-full bg-[#D6B98C] px-1.5 py-0.2 text-[9px] font-bold text-[#090A0C]">
                        New
                      </span>
                    )}
                  </div>
                  <p className="leading-relaxed">{msg.body}</p>
                  {msg.attachmentName && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs opacity-80">
                      <Paperclip className="h-3 w-3" />
                      <span>{msg.attachmentName} (local demo attachment)</span>
                    </p>
                  )}
                </div>
                <span
                  className={`mt-1 text-[10px] ${
                    isDark ? "text-[#A1A5AC]" : "text-zinc-400"
                  }`}
                >
                  {new Date(msg.createdAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="mt-4 space-y-2.5 border-t pt-4 border-current/10">
        {attachmentName && (
          <div className="flex items-center justify-between rounded-lg border border-current/15 px-3 py-1.5 text-xs">
            <span className="truncate">Attached locally: {attachmentName}</span>
            <button
              type="button"
              onClick={() => {
                setAttachmentName(undefined);
                setAttachmentKey(undefined);
              }}
              className="text-xs underline ml-2 cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <label
            title="Attach reference file (local session preview)"
            className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border ${
              isDark
                ? "border-white/15 bg-[#090A0C] text-[#A1A5AC] hover:text-white"
                : "border-black/10 bg-[#F7F7F5] text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Paperclip className="h-4 w-4" />
            <input
              type="file"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setAttachmentName(f.name);
                setAttachmentKey(registerSessionFile(f));
                e.target.value = "";
              }}
            />
          </label>
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              role === "client"
                ? "Write a message to our production team..."
                : "Ask the client a question..."
            }
            className={`h-10 flex-1 rounded-xl border px-3.5 text-sm focus:outline-none ${
              isDark
                ? "border-white/15 bg-[#090A0C] text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C]"
                : "border-black/10 bg-[#F7F7F5] text-[#111214] placeholder:text-zinc-400 focus:border-[#111214]"
            }`}
          />
          <Button
            type="submit"
            variant={isDark ? "primary-light" : "primary-dark"}
            size="sm"
            className="!h-10 !rounded-xl"
          >
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
