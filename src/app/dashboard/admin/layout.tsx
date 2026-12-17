import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminAuthorization>{children}</AdminAuthorization>
    </Suspense>
  );
}

async function AdminAuthorization({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role.toUpperCase() !== "ADMIN") {
    redirect("/login");
  }

  return <>{children}</>;
}