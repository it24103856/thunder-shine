import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "FLOOR" | "CASHIER";
    } & DefaultSession["user"];
  }

  interface User {
    role: "ADMIN" | "FLOOR" | "CASHIER";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "ADMIN" | "FLOOR" | "CASHIER";
  }
}