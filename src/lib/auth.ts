import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { authConfig } from "@/lib/auth.config";

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6),
  accountType: z.enum(["STAFF", "CUSTOMER"]).optional(),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        await connectDB();

        const adminEmail = "admin@thundershine.lk";
        const adminExists = await User.exists({ email: adminEmail });
        if (!adminExists) {
          const hashedPassword = await bcrypt.hash("Admin@123", 12);
          await User.updateOne(
            { email: adminEmail },
            {
              $setOnInsert: {
                name: "Thunder Shine Owner",
                email: adminEmail,
                password: hashedPassword,
                role: "ADMIN",
                isActive: true,
              },
            },
            { upsert: true }
          );
        }

        const user = await User.findOne({ email: parsed.data.email }).select("+password");
        if (!user || !user.isActive || !user.password) return null;
        if (parsed.data.accountType === "CUSTOMER" && user.role !== "CUSTOMER") return null;
        if (parsed.data.accountType === "STAFF" && user.role === "CUSTOMER") return null;

        const isPasswordValid = await bcrypt.compare(parsed.data.password, user.password);
        if (!isPasswordValid) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone || "",
          role: user.role,
        };
      },
    }),
  ],
});