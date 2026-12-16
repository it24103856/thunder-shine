import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function BookPage() {
  const session = await auth();

  if (!session) {
    redirect("/customer/login?callbackUrl=%2Fbook");
  }

  if (session.user.role !== "CUSTOMER") {
    redirect("/");
  }

  redirect("/#booking");
}