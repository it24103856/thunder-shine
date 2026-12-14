import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import JobCard from "@/models/JobCard";
import Customer from "@/models/Customer";
import Invoice from "@/models/Invoice";
import { sendSMS, sendWhatsApp } from "@/lib/notifications";

const CheckoutSchema = z.object({
  jobCardId: z.string().min(1),
  discount: z.number().min(0).default(0),
  paymentMethod: z.enum(["CASH", "CARD", "ONLINE", "CREDIT"]),
  paidAmount: z.number().min(0),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session || !["ADMIN", "CASHIER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectDB();

    // Fetch jobs ready for billing + recent invoices
    const [pendingJobs, recentInvoices] = await Promise.all([
      JobCard.find({ status: "READY_FOR_BILLING" })
        .populate("customer", "name phone creditBalance")
        .populate("vehicle", "plateNumber vehicleModel")
        .sort({ updatedAt: -1 }),
      Invoice.find()
        .populate("customer", "name phone")
        .populate({
          path: "jobCard",
          select: "jobNumber services",
          populate: { path: "vehicle", select: "plateNumber vehicleModel" },
        })
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    return NextResponse.json({ pendingJobs, recentInvoices }, { status: 200 });
  } catch (error) {
    console.error("GET /api/invoices error:", error);
    return NextResponse.json({ error: "Failed to load POS queue" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const dbSession = await mongoose.startSession();
  try {
    const session = await auth();
    if (!session || !["ADMIN", "CASHIER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = CheckoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid checkout data" }, { status: 400 });
    }

    await connectDB();
    dbSession.startTransaction();

    const { jobCardId, discount, paymentMethod, paidAmount } = parsed.data;

    const jobCard = await JobCard.findById(jobCardId).session(dbSession);
    if (!jobCard || jobCard.status === "COMPLETED") {
      await dbSession.abortTransaction();
      return NextResponse.json({ error: "Job card already billed or not found" }, { status: 400 });
    }

    const subtotal = jobCard.services.reduce(
      (sum: number, item: { price: number }) => sum + item.price,
      0
    );
    const totalAmount = Math.max(0, subtotal - discount);

    // Determine credit balance addition if paymentMethod is CREDIT or partial
    let creditAdded = 0;
    let creditStatus: "PAID" | "UNPAID" | "PARTIAL" = "PAID";
    let finalPaid = totalAmount;

    if (paymentMethod === "CREDIT") {
      finalPaid = Math.min(paidAmount, totalAmount);
      creditAdded = totalAmount - finalPaid;
      creditStatus = finalPaid === 0 ? "UNPAID" : creditAdded > 0 ? "PARTIAL" : "PAID";
    }

    const invoiceCount = await Invoice.countDocuments().session(dbSession);
    const invoiceNumber = `INV-${10001 + invoiceCount}`;

    const [invoice] = await Invoice.create(
      [
        {
          invoiceNumber,
          jobCard: jobCard._id,
          customer: jobCard.customer,
          subtotal,
          discount,
          totalAmount,
          paymentMethod,
          creditStatus,
          paidAmount: finalPaid,
          cashier: session.user.id,
        },
      ],
      { session: dbSession }
    );

    // Update JobCard status to COMPLETED
    jobCard.status = "COMPLETED";
    await jobCard.save({ session: dbSession });

    // Update Customer totalSpent, visitCount, and creditBalance
    await Customer.findByIdAndUpdate(
      jobCard.customer,
      {
        $inc: {
          totalSpent: totalAmount,
          visitCount: 1,
          creditBalance: creditAdded,
        },
      },
      { session: dbSession }
    );

    await dbSession.commitTransaction();

    const populatedInvoice = await Invoice.findById(invoice._id)
      .populate("customer", "name phone creditBalance")
      .populate({
        path: "jobCard",
        select: "jobNumber services",
        populate: { path: "vehicle", select: "plateNumber vehicleModel" },
      });

// Dispatch Automatic E-Receipt via SMS & WhatsApp (Non-blocking)
    const customerDoc = populatedInvoice?.customer as { name?: string; phone?: string } | undefined;
    const jobDoc = populatedInvoice?.jobCard as
      | { vehicle?: { plateNumber?: string } }
      | undefined;

    if (customerDoc?.phone) {
      const plate = jobDoc?.vehicle?.plateNumber || "your vehicle";
      const receiptText = `Thunder Shine Detailing: Thank you ${customerDoc.name || "Customer"}! Invoice ${invoiceNumber} for ${plate} (Rs. ${totalAmount.toLocaleString("en-LK")}) paid via ${paymentMethod}. Drive safe!`;

      // Fire and forget so receipt printing is never delayed
      Promise.allSettled([
        sendSMS(customerDoc.phone, receiptText),
        sendWhatsApp(customerDoc.phone, receiptText),
      ]).catch((err) => console.error("Auto e-receipt dispatch error:", err));
    }

    return NextResponse.json(
      { message: "Invoice generated successfully", invoice: populatedInvoice },
      { status: 201 }
    );
  } catch (error) {
    await dbSession.abortTransaction();
    console.error("POST /api/invoices transaction error:", error);
    return NextResponse.json({ error: "Checkout transaction failed" }, { status: 500 });
  } finally {
    dbSession.endSession();
  }
}