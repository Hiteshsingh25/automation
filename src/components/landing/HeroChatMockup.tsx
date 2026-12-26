import React from "react";

interface ChatTurn {
  id: string;
  sender: "customer" | "bot" | "system";
  label: string;
  text: string;
  delayMs: number;
}

const SAMPLE_TURNS: ChatTurn[] = [
  {
    id: "turn-1",
    sender: "customer",
    label: "Customer",
    text: "Hi, do you have vegan options, and can I request a table for tonight?",
    delayMs: 80,
  },
  {
    id: "turn-2",
    sender: "bot",
    label: "Bot · Approved Knowledge",
    text: "Yes — our approved menu guide lists vegan dishes. What name and party size should I put on your booking request?",
    delayMs: 360,
  },
  {
    id: "turn-3",
    sender: "customer",
    label: "Customer",
    text: "Maya, 4 guests. Can a host confirm allergen prep first?",
    delayMs: 640,
  },
  {
    id: "turn-4",
    sender: "system",
    label: "Bot Paused · Live Inbox",
    text: "Automated replies paused. Conversation assigned to your team so a host can reply directly.",
    delayMs: 920,
  },
];

export function HeroChatMockup() {
  return (
    <div
      className="rounded-[16px] border-2 border-[#FBEFE6] bg-[#FBEFE6] text-[#2B1233] overflow-hidden"
      aria-label="Sample WaFlow simulator conversation"
    >
      {/* Header */}
      <div className="bg-[#2B1233] text-[#FBEFE6] px-5 py-4 border-b-2 border-[#2B1233] flex items-center justify-between gap-3">
        <div>
          <div className="font-bold text-sm tracking-tight">
            Spice Garden Bistro
          </div>
          <div className="text-xs text-[#FBEFE6]/90">
            Simulator Conversation · Local Only
          </div>
        </div>
        <span className="border-2 border-[#FBEFE6] bg-[#B9A5F0] text-[#2B1233] px-2.5 py-0.5 text-xs font-bold uppercase rounded-[6px]">
          Sample
        </span>
      </div>

      {/* Chat Stream */}
      <div className="p-4 sm:p-5 space-y-3 bg-[#FBEFE6]">
        {SAMPLE_TURNS.map((turn) => {
          const isCustomer = turn.sender === "customer";
          const isSystem = turn.sender === "system";

          return (
            <div
              key={turn.id}
              className={`wf-chat-bubble flex ${
                isCustomer ? "justify-end" : "justify-start"
              }`}
              style={{ animationDelay: `${turn.delayMs}ms` }}
            >
              <div
                className={`max-w-[88%] rounded-[16px] border-2 border-[#2B1233] px-4 py-3 text-sm ${
                  isCustomer
                    ? "bg-[#FF7A2F] text-[#2B1233]"
                    : isSystem
                      ? "bg-[#2B1233] text-[#FBEFE6]"
                      : "bg-[#B9A5F0] text-[#2B1233]"
                }`}
              >
                <div
                  className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isSystem ? "text-[#FF7A2F]" : "text-[#2B1233]"
                  }`}
                >
                  {turn.label}
                </div>
                <p className="leading-snug font-medium">{turn.text}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer status strip */}
      <div className="px-5 py-3 bg-[#B9A5F0] border-t-2 border-[#2B1233] flex items-center justify-between text-xs font-bold text-[#2B1233]">
        <span>Synced with Business Inbox</span>
        <span>Phase 1 Simulator</span>
      </div>
    </div>
  );
}
