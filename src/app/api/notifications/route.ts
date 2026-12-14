import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Customer from "@/models/Customer";
import { sendSMS, sendWhatsApp } from "@/lib/notifications";

const CampaignSchema = z.object({
  channel: z.enum(["SMS", "WHATSAPP"]),
  message: z.string().trim().min(5, "Message is too short").max(500),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = CampaignSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid campaign payload" }, { status: 400 });
    }

    await connectDB();
    const customers = await Customer.find({ phone: { $exists: true, $ne: "" } }).select("phone name");

    if (customers.length === 0) {
      return NextResponse.json({ error: "No registered customers in CRM yet" }, { status: 400 });
    }

    const { channel, message } = parsed.data;
    let successCount = 0;

    await Promise.all(
      customers.map(async (cust) => {
        const ok =
          channel === "SMS"
            ? await sendSMS(cust.phone, message)
            : await sendWhatsApp(cust.phone, message);
        if (ok) successCount += 1;
      })
    );

    return NextResponse.json(
      {
        message: `${channel} broadcast completed: ${successCount}/${customers.length} customers notified.`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to dispatch notifications" }, { status: 500 });
  }
}