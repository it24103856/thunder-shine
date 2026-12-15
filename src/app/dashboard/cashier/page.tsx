"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Printer,
  Banknote,
  CreditCard,
  Smartphone,
  FileWarning,
  Loader2,
  RefreshCw,
  Receipt,
} from "lucide-react";

interface JobCardItem {
  _id: string;
  jobNumber: string;
  customer: { name: string; phone: string; creditBalance: number };
  vehicle: { plateNumber: string; vehicleModel: string };
  services: { name: string; price: number }[];
}

interface InvoiceRecord {
  _id: string;
  invoiceNumber: string;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paidAmount: number;
  createdAt: string;
  customer: { name: string; phone: string; creditBalance?: number };
  jobCard: {
    jobNumber: string;
    services: { name: string; price: number }[];
    vehicle: { plateNumber: string; vehicleModel: string };
  };
}

export default function CashierPOSPage() {
  const [pendingJobs, setPendingJobs] = useState<JobCardItem[]>([]);
  const [recentInvoices, setRecentInvoices] = useState<InvoiceRecord[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobCardItem | null>(null);

  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD" | "ONLINE" | "CREDIT">("CASH");
  const [partialPaid, setPartialPaid] = useState<number>(0);
  const [processing, setProcessing] = useState(false);

  // Active 80mm Receipt to Print
  const [activeReceipt, setActiveReceipt] = useState<InvoiceRecord | null>(null);

  const loadPOSData = useCallback(async () => {
    try {
      const res = await fetch("/api/invoices");
      const data = await res.json();
      if (data.pendingJobs) {
        setPendingJobs(data.pendingJobs);
        if (data.pendingJobs.length > 0 && !selectedJob) {
          setSelectedJob(data.pendingJobs[0]);
        }
      }
      if (data.recentInvoices) {
        setRecentInvoices(data.recentInvoices);
      }
    } catch (err) {
      console.error("Failed to load POS queue:", err);
    }
  }, [selectedJob]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadPOSData();
    })();
    return () => {
      active = false;
    };
  }, [loadPOSData]);

  const subtotal = selectedJob
    ? selectedJob.services.reduce((sum, item) => sum + item.price, 0)
    : 0;
  const netTotal = Math.max(0, subtotal - discount);

  const handleCheckoutAndPrint = async () => {
    if (!selectedJob) return;
    setProcessing(true);

    try {
      const paidAmount = paymentMethod === "CREDIT" ? partialPaid : netTotal;

      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobCardId: selectedJob._id,
          discount,
          paymentMethod,
          paidAmount,
        }),
      });

      const data = await res.json();
      if (res.ok && data.invoice) {
        setActiveReceipt(data.invoice);
        setSelectedJob(null);
        setDiscount(0);
        setPartialPaid(0);
        await loadPOSData();

        // Trigger 80mm thermal printer dialog
        setTimeout(() => {
          window.print();
        }, 300);
      }
    } catch (err) {
      console.error("Checkout failed:", err);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <>
      {/* SCREEN UI (Hidden during 80mm receipt print) */}
      <div className="no-print max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
              Cashier Counter & POS
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
              Billing, Checkout & 80mm Receipt
            </h1>
          </div>

          <button
            onClick={loadPOSData}
            className="inline-flex items-center gap-2 bg-[#131B2E] hover:bg-slate-800 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
            Refresh Queue
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Floor Queue Ready for Billing (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-300 uppercase">
              Ready for Billing ({pendingJobs.length})
            </h2>

            {pendingJobs.length === 0 ? (
              <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                No vehicles waiting for checkout. Tap &quot;Send to Cashier POS&quot; on the Floor
                Tablet first.
              </div>
            ) : (
              pendingJobs.map((job) => {
                const jobSum = job.services.reduce((s, i) => s + i.price, 0);
                const isSelected = selectedJob?._id === job._id;
                return (
                  <button
                    key={job._id}
                    onClick={() => {
                      setSelectedJob(job);
                      setDiscount(0);
                      setPartialPaid(0);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-amber-500/15 border-amber-500"
                        : "bg-[#131B2E] border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="font-bold text-amber-500">{job.jobNumber}</span>
                      <span className="font-bold text-white">
                        Rs. {jobSum.toLocaleString("en-LK")}
                      </span>
                    </div>
                    <p className="text-base font-bold text-white">{job.vehicle?.plateNumber}</p>
                    <p className="text-xs text-slate-400">
                      {job.vehicle?.vehicleModel} • {job.customer?.name}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Center: POS Checkout Terminal (5 cols) */}
          <div className="lg:col-span-5 bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-6">
            {!selectedJob ? (
              <div className="py-16 text-center text-xs text-slate-500">
                Select a job card from the left queue to generate an invoice.
              </div>
            ) : (
              <>
                <div className="pb-4 border-b border-slate-800 flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-amber-500">
                      {selectedJob.jobNumber}
                    </span>
                    <h3 className="text-xl font-bold text-white">
                      {selectedJob.vehicle?.plateNumber} ({selectedJob.vehicle?.vehicleModel})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Customer: {selectedJob.customer?.name} • {selectedJob.customer?.phone}
                    </p>
                  </div>
                </div>

                {/* Line Items */}
                <div className="space-y-2 text-sm">
                  {selectedJob.services.map((srv, idx) => (
                    <div key={idx} className="flex justify-between text-slate-200">
                      <span>{srv.name}</span>
                      <span className="font-semibold">
                        Rs. {srv.price.toLocaleString("en-LK")}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Discount Input */}
                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-400 uppercase">
                      Discount (LKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={subtotal}
                      value={discount}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                      className="w-36 bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-right text-sm font-bold text-white outline-none"
                    />
                  </div>

                  <div className="flex justify-between items-center text-lg font-extrabold text-white pt-2">
                    <span>Net Payable</span>
                    <span className="text-amber-500">
                      Rs. {netTotal.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Payment Mode Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { id: "CASH", label: "Cash", icon: Banknote },
                      { id: "CARD", label: "Card", icon: CreditCard },
                      { id: "ONLINE", label: "Online Transfer", icon: Smartphone },
                      { id: "CREDIT", label: "Credit Account", icon: FileWarning },
                    ].map((mode) => {
                      const Icon = mode.icon;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            setPaymentMethod(mode.id as "CASH" | "CARD" | "ONLINE" | "CREDIT")
                          }
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                            paymentMethod === mode.id
                              ? "bg-amber-500 text-slate-950 border-amber-500"
                              : "bg-[#0B111E] text-slate-300 border-slate-800"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>

                  {paymentMethod === "CREDIT" && (
                    <div className="mt-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                      <label className="block text-xs font-semibold text-amber-400">
                        Advance Paid Today (LKR) — Remaining goes to Credit Ledger
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={netTotal}
                        value={partialPaid}
                        onChange={(e) => setPartialPaid(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-[#0B111E] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white outline-none"
                      />
                      <p className="text-[11px] text-slate-300">
                        Balance Added to Credit:{" "}
                        <strong className="text-amber-400">
                          Rs. {Math.max(0, netTotal - partialPaid).toLocaleString("en-LK")}
                        </strong>
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={processing}
                  onClick={handleCheckoutAndPrint}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold py-4 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  {processing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Printer className="w-4 h-4" />
                  )}
                  Complete & Print 80mm Receipt
                </button>
              </>
            )}
          </div>

          {/* Right: Recent Invoices & Reprint (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-sm font-bold text-slate-300 uppercase">Recent Receipts</h2>
            {recentInvoices.map((inv) => (
              <div
                key={inv._id}
                className="bg-[#131B2E] border border-slate-800 rounded-xl p-3.5 space-y-2"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-amber-500">{inv.invoiceNumber}</span>
                  <span className="text-slate-400">{inv.paymentMethod}</span>
                </div>
                <p className="text-xs font-bold text-white">
                  {inv.jobCard?.vehicle?.plateNumber} • Rs.{" "}
                  {inv.totalAmount.toLocaleString("en-LK")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveReceipt(inv);
                    setTimeout(() => window.print(), 200);
                  }}
                  className="text-[11px] text-amber-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Receipt className="w-3 h-3" />
                  Reprint 80mm Bill
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 80MM THERMAL RECEIPT PRINT VIEW (Only visible when printing) */}
      {activeReceipt && (
        <div id="thermal-receipt" className="hidden print:block thermal-receipt text-black bg-white">
          <div className="text-center border-b border-dashed border-black pb-2 mb-2">
            <img
              src="/images/logo.png"
              alt="Thunder Shine Receipt Logo"
              className="w-16 h-16 mx-auto mb-1.5 object-contain rounded-md grayscale contrast-150"
            />
            <h2 className="text-base font-extrabold tracking-wider uppercase">THUNDER SHINE</h2>
            <p className="text-[10px]">AUTOMOTIVE DETAILING &amp; CARE STUDIO</p>
            <p className="text-[10px]">Tel: +94 77 123 4567</p>
          </div>

          <div className="text-[11px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
            <p>
              <strong>Invoice:</strong> {activeReceipt.invoiceNumber}
            </p>
            <p>
              <strong>Job No:</strong> {activeReceipt.jobCard?.jobNumber}
            </p>
            <p>
              <strong>Vehicle:</strong> {activeReceipt.jobCard?.vehicle?.plateNumber}
            </p>
            <p>
              <strong>Customer:</strong> {activeReceipt.customer?.name}
            </p>
            <p>
              <strong>Payment:</strong> {activeReceipt.paymentMethod}
            </p>
          </div>

          <table className="w-full text-[11px] border-b border-dashed border-black pb-2 mb-2">
            <thead>
              <tr className="border-b border-black">
                <th className="text-left py-1">Service</th>
                <th className="text-right py-1">LKR</th>
              </tr>
            </thead>
            <tbody>
              {activeReceipt.jobCard?.services?.map((s, idx) => (
                <tr key={idx}>
                  <td className="py-1">{s.name}</td>
                  <td className="text-right py-1">{s.price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-[11px] space-y-1 border-b border-dashed border-black pb-2 mb-2">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{activeReceipt.subtotal.toFixed(2)}</span>
            </div>
            {activeReceipt.discount > 0 && (
              <div className="flex justify-between">
                <span>Discount:</span>
                <span>-{activeReceipt.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-xs">
              <span>TOTAL (LKR):</span>
              <span>{activeReceipt.totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Paid:</span>
              <span>{activeReceipt.paidAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="text-center text-[10px] pt-1">
            <p className="font-bold">Thank you for choosing Thunder Shine!</p>
            <p>Showroom depth for every drive.</p>
          </div>
        </div>
      )}
    </>
  );
}