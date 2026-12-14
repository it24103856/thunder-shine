"use client";

import { useState, useEffect, useCallback } from "react";
import StaffManager from "@/components/StaffManager";
import {
  Download,
  Send,
  TrendingUp,
  CreditCard,
  Banknote,
  Smartphone,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Loader2,
  Save,
  RefreshCw,
} from "lucide-react";

interface ServiceRecord {
  _id: string;
  code: string;
  title: string;
  price: number;
}

interface AppointmentRecord {
  _id: string;
  customerName: string;
  plateNumber: string;
  serviceName: string;
  preferredTime: string;
}

interface CRMRow {
  id: string;
  name: string;
  phone: string;
  vehicles: string;
  visitCount: number;
  totalSpent: number;
  creditBalance: number;
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState({
    CASH: 0,
    CARD: 0,
    ONLINE: 0,
    CREDIT_BILLED: 0,
    PENDING_CREDIT: 0,
  });
  const [categoryStats, setCategoryStats] = useState<
    Record<string, { count: number; revenue: number }>
  >({});
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [editedPrices, setEditedPrices] = useState<Record<string, string>>({});
  const [savingServiceId, setSavingServiceId] = useState<string | null>(null);

  const [todayAppointments, setTodayAppointments] = useState<AppointmentRecord[]>([]);
  const [crmList, setCrmList] = useState<CRMRow[]>([]);

  const [campaignMessage, setCampaignMessage] = useState(
    "Thunder Shine Detailing: Enjoy 15% OFF on Full Cut & Polish this week! Book your bay today."
  );
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadReports = useCallback(async () => {
    try {
      const res = await fetch("/api/reports");
      const data = await res.json();
      if (res.ok) {
        setRevenue(data.revenueBreakdown);
        setCategoryStats(data.categoryStats || {});
        setServices(data.services || []);
        setTodayAppointments(data.todayAppointments || []);
        setCrmList(data.crmList || []);

        const priceMap: Record<string, string> = {};
        for (const s of data.services || []) {
          priceMap[s._id] = String(s.price);
        }
        setEditedPrices(priceMap);
      }
    } catch (err) {
      console.error("Failed to fetch admin reports:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadReports();
    })();
    return () => {
      active = false;
    };
  }, [loadReports]);

  // Update Service Rate in MongoDB
  const handleUpdateServiceRate = async (serviceId: string) => {
    const newPrice = Number(editedPrices[serviceId]);
    if (isNaN(newPrice) || newPrice < 0) {
      setFeedback({ type: "error", text: "Enter a valid LKR service price." });
      return;
    }

    setSavingServiceId(serviceId);
    setFeedback(null);

    try {
      const res = await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: serviceId, price: newPrice }),
      });

      if (res.ok) {
        setFeedback({
          type: "success",
          text: "Service rate updated! Public website and Floor Tablet prices are now synced.",
        });
        await loadReports();
      } else {
        setFeedback({ type: "error", text: "Failed to update service rate." });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error updating rate." });
    } finally {
      setSavingServiceId(null);
    }
  };

  // Real CRM CSV Export from MongoDB
  const handleExportCSV = () => {
    if (crmList.length === 0) {
      setFeedback({ type: "error", text: "No customer records found in database to export." });
      return;
    }

    const headers = [
      "Customer Name",
      "Phone Number",
      "Registered Vehicles",
      "Total Visits",
      "Total Spent (LKR)",
      "Pending Credit (LKR)",
    ];

    const rows = crmList.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.phone}"`,
      `"${c.vehicles.replace(/"/g, '""')}"`,
      c.visitCount,
      c.totalSpent,
      c.creditBalance,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `thunder-shine-crm-export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Bulk SMS / WhatsApp Campaign Trigger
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
        setFeedback({
          type: "success",
          text: data.message || `${channel} campaign dispatched to ${crmList.length} customers!`,
        });
      } else {
        setFeedback({
          type: "error",
          text: data.error || `Configure ${channel} API route in Milestone 6 to send live.`,
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Notification endpoint not yet configured." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
            Owner Overview & Live Analytics
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
            Business Analytics & Reconciliation
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadReports}
            className="bg-[#131B2E] hover:bg-slate-800 border border-slate-700 p-2.5 rounded-xl text-slate-200 cursor-pointer"
            title="Refresh Live Metrics"
          >
            <RefreshCw className="w-4 h-4 text-amber-500" />
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-sm transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CRM CSV ({crmList.length})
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

      {/* Morning Appointment Alert Banner */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <Calendar className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <p className="text-sm font-bold text-white">
              Today&apos;s Scheduled Bays ({todayAppointments.length})
            </p>
            {todayAppointments.length === 0 ? (
              <p className="text-xs text-slate-300">
                No pending online bookings remaining for today.
              </p>
            ) : (
              <p className="text-xs text-amber-300 mt-0.5">
                {todayAppointments
                  .map((a) => `${a.plateNumber} (${a.serviceName} @ ${a.preferredTime})`)
                  .join(" • ")}
              </p>
            )}
          </div>
        </div>
        <span className="text-xs font-bold bg-amber-500 text-slate-950 px-3 py-1 rounded-full self-start sm:self-center">
          LIVE SYNC
        </span>
      </div>

      {/* Live Payment Breakdown KPIs */}
      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
          Calculating live revenue ledgers...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Cash Revenue",
              amount: `Rs. ${revenue.CASH.toLocaleString("en-LK", { minimumFractionDigits: 2 })}`,
              icon: Banknote,
              color: "text-emerald-400",
            },
            {
              label: "Card Payments",
              amount: `Rs. ${revenue.CARD.toLocaleString("en-LK", { minimumFractionDigits: 2 })}`,
              icon: CreditCard,
              color: "text-sky-400",
            },
            {
              label: "Online Transfers",
              amount: `Rs. ${revenue.ONLINE.toLocaleString("en-LK", { minimumFractionDigits: 2 })}`,
              icon: Smartphone,
              color: "text-purple-400",
            },
            {
              label: "Pending Credit Ledger",
              amount: `Rs. ${revenue.PENDING_CREDIT.toLocaleString("en-LK", {
                minimumFractionDigits: 2,
              })}`,
              icon: AlertCircle,
              color: "text-amber-500",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex items-start justify-between"
              >
                <div>
                  <p className="text-xs text-slate-400 font-medium">{stat.label}</p>
                  <p className="text-xl font-extrabold text-white mt-2">{stat.amount}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0B111E] border border-slate-800">
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Service Rate Editor & Category Performance + SMS/WhatsApp */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Service Rate Editor & Category Volume */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500" />
              <h2 className="text-base font-bold text-white">
                Service Rate Editor & Performance
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Syncs Public & POS</span>
          </div>

          <div className="space-y-3">
            {services.map((srv) => {
              const perf = categoryStats[srv.title] || { count: 0, revenue: 0 };
              return (
                <div
                  key={srv._id}
                  className="p-4 rounded-xl bg-[#0B111E] border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{srv.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {perf.count} Completed • Revenue: Rs.{" "}
                      {perf.revenue.toLocaleString("en-LK")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Rs.</span>
                    <input
                      type="number"
                      min="0"
                      value={editedPrices[srv._id] ?? srv.price}
                      onChange={(e) =>
                        setEditedPrices((prev) => ({ ...prev, [srv._id]: e.target.value }))
                      }
                      className="w-28 bg-[#131B2E] border border-slate-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-sm font-bold text-white outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingServiceId === srv._id}
                      onClick={() => handleUpdateServiceRate(srv._id)}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      {savingServiceId === srv._id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SMS & WhatsApp Promotional Broadcast */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white mb-1">
              SMS & WhatsApp Customer Promotions
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Broadcast promotional offers or service reminders to all {crmList.length} registered
              CRM contacts.
            </p>

            <textarea
              rows={5}
              value={campaignMessage}
              onChange={(e) => setCampaignMessage(e.target.value)}
              className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl p-3.5 text-sm text-white outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 mt-5">
            <button
              disabled={sending}
              onClick={() => handleSendCampaign("SMS")}
              className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-amber-500" />
              Send Bulk SMS
            </button>
            <button
              disabled={sending}
              onClick={() => handleSendCampaign("WHATSAPP")}
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Send WhatsApp
            </button>
          </div>
        </div>
      </div>
        {/* Staff Management */}
        <StaffManager />
    </div>
  );
}