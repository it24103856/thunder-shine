import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token: jwtToken, user }) {
      if (user) {
        jwtToken.id = user.id as string;
        jwtToken.role = user.role;
        jwtToken.phone = user.phone;
      }
      return jwtToken;
    },
    async session({ session, token: jwtToken }) {
      if (session.user) {
        session.user.id = jwtToken.id as string;
        session.user.role = jwtToken.role as
          | "ADMIN"
          | "FLOOR"
          | "CASHIER"
          | "CUSTOMER";
        session.user.phone = typeof jwtToken.phone === "string" ? jwtToken.phone : "";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;