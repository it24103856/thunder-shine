"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Download,
  TrendingUp,
  CreditCard,
  Banknote,
  Smartphone,
  AlertCircle,
  Calendar,
  Loader2,
  RefreshCw,
} from "lucide-react";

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

export default function AdminIncomeReportsPage() {
  const [period, setPeriod] = useState<"daily" | "monthly" | "all">("daily");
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
  const [todayAppointments, setTodayAppointments] = useState<AppointmentRecord[]>([]);
  const [crmList, setCrmList] = useState<CRMRow[]>([]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?period=${period}`);
      const data = await res.json();
      if (res.ok) {
        setRevenue(data.revenueBreakdown);
        setCategoryStats(data.categoryStats || {});
        setTodayAppointments(data.todayAppointments || []);
        setCrmList(data.crmList || []);
      }
    } catch (err) {
      console.error("Failed to fetch reports:", err);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadReports();
    })();
    return () => {
      active = false;
    };
  }, [loadReports]);

  const handleExportCSV = () => {
    if (crmList.length === 0) return;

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

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `thunder-shine-crm-${period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalGross = revenue.CASH + revenue.CARD + revenue.ONLINE + revenue.CREDIT_BILLED;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
            Financial Overview
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
            Daily & Monthly Income Reports
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Daily / Monthly / All-Time Tabs */}
          <div className="bg-[#131B2E] border border-slate-800 p-1 rounded-xl flex items-center">
            {[
              { id: "daily", label: "Today (Daily)" },
              { id: "monthly", label: "This Month" },
              { id: "all", label: "All-Time" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id as "daily" | "monthly" | "all")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  period === tab.id
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={loadReports}
            className="bg-[#131B2E] hover:bg-slate-800 border border-slate-700 p-2.5 rounded-xl text-slate-200 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-amber-500" />
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CRM CSV ({crmList.length})
          </button>
        </div>
      </div>

      {/* Morning Appointment Alert Banner */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <Calendar className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-bold text-white">
              Today&apos;s Scheduled Bays ({todayAppointments.length})
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              {todayAppointments.length === 0
                ? "No pending online bookings remaining for today."
                : todayAppointments
                    .map((a) => `${a.plateNumber} (${a.serviceName} @ ${a.preferredTime})`)
                    .join(" • ")}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold bg-amber-500 text-slate-950 px-3 py-1 rounded-full self-start sm:self-center">
          Total Gross: Rs. {totalGross.toLocaleString("en-LK")}
        </span>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
          Loading {period} financial breakdown...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Cash Collected",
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
              label: "Total Pending Credit",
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

      {/* Service-Wise Revenue Breakdown */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-500" />
          <h2 className="text-base font-bold text-white">
            Service-Wise Revenue Breakdown ({period.toUpperCase()})
          </h2>
        </div>

        {Object.keys(categoryStats).length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No completed invoices recorded for this time period yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(categoryStats).map(([srvName, stats]) => (
              <div
                key={srvName}
                className="p-4 rounded-xl bg-[#0B111E] border border-slate-800/80 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-white">{srvName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{stats.count} Vehicles Serviced</p>
                </div>
                <p className="text-sm font-extrabold text-amber-500">
                  Rs. {stats.revenue.toLocaleString("en-LK")}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}