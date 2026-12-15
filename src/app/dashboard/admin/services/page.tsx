"use client";

import { useState, useEffect, useCallback } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import ServiceManager from "@/components/ServiceManager";

export default function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [categoryStats, setCategoryStats] = useState({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/reports?period=all");
    const data = await res.json();
    if (res.ok) {
      setServices(data.services || []);
      setCategoryStats(data.categoryStats || {});
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadData();
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
          Catalog & Pricing
        </span>
        <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
          Detailing Services & Rate Editor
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

      <ServiceManager
        services={services}
        categoryStats={categoryStats}
        onRefresh={loadData}
        onNotify={(type, text) => setFeedback({ type, text })}
      />
    </div>
  );
}