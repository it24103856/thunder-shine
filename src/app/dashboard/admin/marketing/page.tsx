"use client";

import { useState, useEffect } from "react";
import { Send, CheckCircle2, AlertCircle, MessageSquare } from "lucide-react";

export default function AdminMarketingPage() {
  const [customerCount, setCustomerCount] = useState(0);
  const [campaignMessage, setCampaignMessage] = useState(
    "Thunder Shine Detailing: Enjoy 15% OFF on Full Cut & Polish this week! Book your bay today."
  );
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch("/api/reports?period=all");
      const data = await res.json();
      if (active && res.ok) setCustomerCount(data.crmList?.length || 0);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSendCampaign = async (channel: "SMS" | "WHATSAPP") => {
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, message: campaignMessage }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: "success", text: data.message });
      } else {
        setFeedback({ type: "error", text: data.error || "Broadcast failed" });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error sending campaign." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
          Customer Engagement
        </span>
        <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
          SMS & WhatsApp Promotional Broadcasts
        </h1>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <MessageSquare className="w-4 h-4 text-amber-500" />
          <span>Target Audience: {customerCount} Registered CRM Customers</span>
        </div>

        <textarea
          rows={5}
          value={campaignMessage}
          onChange={(e) => setCampaignMessage(e.target.value)}
          className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl p-4 text-sm text-white outline-none"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={sending}
            onClick={() => handleSendCampaign("SMS")}
            className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 rounded-xl text-xs cursor-pointer"
          >
            <Send className="w-4 h-4 text-amber-500" />
            Send Bulk SMS
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() => handleSendCampaign("WHATSAPP")}
            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl text-xs cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send WhatsApp Broadcast
          </button>
        </div>
      </div>
    </div>
  );
}