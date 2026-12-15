import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import ContactMessage from "@/models/ContactMessage";

const ContactInputSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  phone: z.string().trim().min(7, "Valid phone number is required"),
  subject: z.string().trim().optional(),
  message: z.string().trim().min(5, "Please enter your message"),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    await connectDB();
    const inquiries = await ContactMessage.find().sort({ createdAt: -1 });
    return NextResponse.json({ inquiries }, { status: 200 });
  } catch (error) {
    console.error("GET /api/contact error:", error);
    return NextResponse.json({ error: "Failed to load inquiries" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => null);
    const parsed = ContactInputSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact details" },
        { status: 400 }
      );
    }

    await connectDB();
    await ContactMessage.create(parsed.data);

    return NextResponse.json(
      {
        message:
          "Thank you! Your message has been received. Our Colombo studio advisor will call you shortly.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/contact error:", error);
    return NextResponse.json(
      { error: "Failed to send message. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id, status } = await req.json();
    if (!id || !["NEW", "RESOLVED"].includes(status)) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    await connectDB();
    const updated = await ContactMessage.findByIdAndUpdate(id, { status }, { new: true });
    return NextResponse.json({ inquiry: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/contact error:", error);
    return NextResponse.json({ error: "Failed to update inquiry" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Inquiry ID required" }, { status: 400 });
    }

    await connectDB();
    await ContactMessage.findByIdAndDelete(id);
    return NextResponse.json({ message: "Inquiry deleted" }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/contact error:", error);
    return NextResponse.json({ error: "Failed to delete inquiry" }, { status: 500 });
  }
}