import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

async function CustomerBookRedirect() {
  const session = await auth();

  if (!session) {
    redirect("/customer/login?callbackUrl=%2Fbook");
  }

  if (session.user.role !== "CUSTOMER") {
    redirect("/");
  }

  redirect("/#booking");
  return null;
}

export default function BookPage() {
  return (
    <Suspense fallback={null}>
      <CustomerBookRedirect />
    </Suspense>
  );
}