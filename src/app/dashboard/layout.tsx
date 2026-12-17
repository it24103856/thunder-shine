"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "./DashboardShell";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.user?.email) {
          setAuthorized(true);
        } else {
          router.replace("/login");
        }
      })
      .catch(() => {
        router.replace("/login");
      });
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#0B111E] flex items-center justify-center text-slate-400 text-sm">
        Loading studio...
      </div>
    );
  }

  return <DashboardShell>{children}</DashboardShell>;
}