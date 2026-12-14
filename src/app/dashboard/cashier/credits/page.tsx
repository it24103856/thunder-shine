"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
  Car,
  RefreshCw,
} from "lucide-react";

interface LedgerEntry {
  _id: string;
  name: string;
  phone: string;
  creditBalance: number;
  totalSpent: number;
  vehicles: { plateNumber: string; vehicleModel: string }[];
  unpaidInvoices: {
    _id: string;
    invoiceNumber: string;
    totalAmount: number;
    paidAmount: number;
    createdAt: string;
  }[];
}

export default function CreditLedgerPage() {
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchLedger = useCallback(async () => {
    try {
      const res = await fetch("/api/credits");
      const data = await res.json();
      if (data.ledger) setLedger(data.ledger);
    } catch (err) {
      console.error("Failed to fetch credit ledger:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchLedger();
    })();
    return () => {
      active = false;
    };
  }, [fetchLedger]);

  const handleSettle = async (customerId: string, fullBalance?: number) => {
    const rawVal = fullBalance !== undefined ? fullBalance : Number(amounts[customerId]);
    if (!rawVal || rawVal <= 0) {
      setFeedback({ type: "error", text: "Enter a valid settlement amount in LKR." });
      return;
    }

    setSettlingId(customerId);
    setFeedback(null);

    try {
      const res = await fetch("/api/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          settlementAmount: rawVal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Settlement failed" });
      } else {
        setFeedback({ type: "success", text: data.message });
        setAmounts((prev) => ({ ...prev, [customerId]: "" }));
        await fetchLedger();
      }
    } catch {
      setFeedback({ type: "error", text: "Network error during settlement." });
    } finally {
      setSettlingId(null);
    }
  };

  const totalOutstanding = ledger.reduce((sum, entry) => sum + entry.creditBalance, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
            Accounts Receivable
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
            Customer Credit Ledger & Settlements
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#131B2E] border border-amber-500/30 px-4 py-2.5 rounded-xl">
            <p className="text-[11px] text-slate-400">Total Pending Credit</p>
            <p className="text-base font-extrabold text-amber-500">
              Rs. {totalOutstanding.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
            </p>
          </div>

          <button
            onClick={fetchLedger}
            className="bg-[#131B2E] hover:bg-slate-800 border border-slate-700 p-3 rounded-xl text-slate-200 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-amber-500" />
          </button>
        </div>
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

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
          Loading credit accounts...
        </div>
      ) : ledger.length === 0 ? (
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500">
          All customer credit accounts are settled. Zero pending balances!
        </div>
      ) : (
        <div className="space-y-4">
          {ledger.map((entry) => (
            <div
              key={entry._id}
              className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold text-white">{entry.name}</h3>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <Phone className="w-3.5 h-3.5 text-amber-500" />
                    {entry.phone}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {entry.vehicles.map((v, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 bg-[#0B111E] border border-slate-800 px-2.5 py-1 rounded-lg text-xs text-slate-300"
                    >
                      <Car className="w-3.5 h-3.5 text-amber-500" />
                      {v.plateNumber} ({v.vehicleModel})
                    </span>
                  ))}
                </div>

                {entry.unpaidInvoices.length > 0 && (
                  <p className="text-xs text-slate-400">
                    Open Invoices:{" "}
                    {entry.unpaidInvoices.map((inv) => inv.invoiceNumber).join(", ")}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-800">
                <div className="sm:text-right">
                  <p className="text-xs text-slate-400">Owed Balance</p>
                  <p className="text-xl font-extrabold text-amber-500">
                    Rs. {entry.creditBalance.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max={entry.creditBalance}
                    value={amounts[entry._id] || ""}
                    onChange={(e) =>
                      setAmounts((prev) => ({ ...prev, [entry._id]: e.target.value }))
                    }
                    placeholder="Amount LKR"
                    className="w-32 bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
                  />

                  <button
                    type="button"
                    disabled={settlingId === entry._id}
                    onClick={() => handleSettle(entry._id)}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
                  >
                    Partial Pay
                  </button>

                  <button
                    type="button"
                    disabled={settlingId === entry._id}
                    onClick={() => handleSettle(entry._id, entry.creditBalance)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {settlingId === entry._id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wallet className="w-3.5 h-3.5" />
                    )}
                    Settle Full
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}