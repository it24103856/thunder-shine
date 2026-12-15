"use client";

import StaffManager from "@/components/StaffManager";

export default function AdminStaffPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
          Security & Access Control
        </span>
        <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
          Staff Accounts & Role Permissions
        </h1>
      </div>

      <StaffManager />
    </div>
  );
}