import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export async function GET() {
  try {
    await connectDB();
    const existing = await User.findOne({ email: "admin@thundershine.lk" });
    if (existing) {
      return NextResponse.json({ message: "Admin already exists", email: existing.email });
    }
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await User.create({
      name: "Thunder Shine Admin",
      email: "admin@thundershine.lk",
      password: hashedPassword,
      role: "ADMIN",
    });
    return NextResponse.json({ message: "Admin seeded successfully!" }, { status: 201 });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Failed to seed admin" }, { status: 500 });
  }
}