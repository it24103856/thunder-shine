"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

export async function authenticateStaff(email: string, password: string) {
  try {
    const result = await signIn("credentials", {
      email,
      password,
      accountType: "STAFF",
      redirect: false,
    });

    if (typeof result === "string" && new URL(result, "http://localhost").searchParams.has("error")) {
      return { error: "Invalid staff email or password. Please try again." };
    }

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { error: "Invalid staff email or password. Please try again." };
      }

      return { error: "Authentication failed. Please try again." };
    }

    return { error: "Authentication failed. Please try again." };
  }
}