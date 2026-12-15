"use client";

import { useState, useEffect, useCallback } from "react";
import {
  MailOpen,
  Phone,
  CheckCircle2,
  Trash2,
  Loader2,
  RefreshCw,
  Clock,
  MessageCircle,
} from "lucide-react";

interface InquiryItem {
  _id: string;
  name: string;
  phone: string;
  subject: string;
  message: string;
  status: "NEW" | "RESOLVED";
  createdAt: string;
}

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/contact");
      const data = await res.json();
      if (res.ok) {
        setInquiries(data.inquiries || []);
      }
    } catch (err) {
      console.error("Failed to fetch inquiries:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadInquiries();
    })();
    return () => {
      active = false;
    };
  }, [loadInquiries]);

  const handleToggleStatus = async (item: InquiryItem) => {
    const nextStatus = item.status === "NEW" ? "RESOLVED" : "NEW";
    setBusyId(item._id);
    try {
      const res = await fetch("/api/contact", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item._id, status: nextStatus }),
      });
      if (res.ok) {
        await loadInquiries();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this customer inquiry?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/contact?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        await loadInquiries();
      }
    } finally {
      setBusyId(null);
    }
  };

  const newCount = inquiries.filter((i) => i.status === "NEW").length;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
            Customer Support &amp; Leads
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
            Website Contact Inquiries ({newCount} Unread)
          </h1>
        </div>

        <button
          type="button"
          onClick={loadInquiries}
          className="bg-[#131B2E] hover:bg-slate-800 border border-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-200 inline-flex items-center gap-2 self-start cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-amber-500" />
          Refresh Inbox
        </button>
      </div>

      {/* Inquiries List */}
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
          Loading customer messages...
        </div>
      ) : inquiries.length === 0 ? (
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <MailOpen className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-300">No inquiries yet</p>
          <p className="text-xs text-slate-500">
            Messages sent from the About &amp; Contact page will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((item) => {
            const cleanPhone = item.phone.replace(/\D/g, "").replace(/^0/, "94");
            return (
              <div
                key={item._id}
                className={`bg-[#131B2E] border rounded-2xl p-6 space-y-4 transition-all ${
                  item.status === "NEW"
                    ? "border-amber-500/40 shadow-lg shadow-amber-500/5"
                    : "border-slate-800/80 opacity-80"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                          item.status === "NEW"
                            ? "bg-amber-500 text-slate-950"
                            : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        }`}
                      >
                        {item.status}
                      </span>
                      <h3 className="text-base font-bold text-white">{item.name}</h3>
                    </div>
                    <p className="text-xs font-semibold text-amber-400 mt-1">{item.subject}</p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(item.createdAt).toLocaleString("en-LK")}</span>
                  </div>
                </div>

                {/* Message Body */}
                <div className="bg-[#0B111E] border border-slate-800/80 rounded-xl p-4 text-sm text-slate-200 leading-relaxed">
                  {item.message}
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={`tel:${item.phone}`}
                      className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-2 rounded-lg text-xs"
                    >
                      <Phone className="w-3.5 h-3.5 text-amber-500" />
                      Call {item.phone}
                    </a>

                    <a
                      href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                        `Hello ${item.name}, thank you for contacting Thunder Shine Car Detailing Studio regarding "${item.subject}".`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-400 font-bold px-3.5 py-2 rounded-lg text-xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Reply on WhatsApp
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === item._id}
                      onClick={() => handleToggleStatus(item)}
                      className="inline-flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 font-bold px-3.5 py-2 rounded-lg text-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item.status === "NEW" ? "Mark Resolved" : "Reopen"}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === item._id}
                      onClick={() => handleDelete(item._id)}
                      className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                      title="Delete Inquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}