import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      phone: string;
      role: "ADMIN" | "FLOOR" | "CASHIER" | "CUSTOMER";
    } & DefaultSession["user"];
  }

  interface User {
    phone: string;
    role: "ADMIN" | "FLOOR" | "CASHIER" | "CUSTOMER";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    phone?: string;
    role: "ADMIN" | "FLOOR" | "CASHIER" | "CUSTOMER";
  }
}