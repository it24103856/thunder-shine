import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Customer from "@/models/Customer";
import Invoice from "@/models/Invoice";
import Vehicle from "@/models/Vehicle";

const SettleCreditSchema = z.object({
  customerId: z.string().min(1),
  settlementAmount: z.number().positive("Settlement amount must be greater than 0"),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session || !["ADMIN", "CASHIER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectDB();

    // Find all customers with pending creditBalance > 0
    const debtors = await Customer.find({ creditBalance: { $gt: 0 } }).sort({
      creditBalance: -1,
    });

    // Attach their vehicles & unpaid/partial invoices
    const ledger = await Promise.all(
      debtors.map(async (cust) => {
        const [vehicles, unpaidInvoices] = await Promise.all([
          Vehicle.find({ customer: cust._id }).select("plateNumber vehicleModel"),
          Invoice.find({
            customer: cust._id,
            creditStatus: { $in: ["UNPAID", "PARTIAL"] },
          }).sort({ createdAt: 1 }),
        ]);

        return {
          _id: cust._id,
          name: cust.name,
          phone: cust.phone,
          creditBalance: cust.creditBalance,
          totalSpent: cust.totalSpent,
          vehicles,
          unpaidInvoices,
        };
      })
    );

    return NextResponse.json({ ledger }, { status: 200 });
  } catch (error) {
    console.error("GET /api/credits error:", error);
    return NextResponse.json({ error: "Failed to load credit ledger" }, { status: 500 });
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
    const parsed = SettleCreditSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settlement amount" }, { status: 400 });
    }

    await connectDB();
    dbSession.startTransaction();

    const { customerId, settlementAmount } = parsed.data;
    const customer = await Customer.findById(customerId).session(dbSession);

    if (!customer || customer.creditBalance <= 0) {
      await dbSession.abortTransaction();
      return NextResponse.json({ error: "No pending credit balance for this customer" }, { status: 400 });
    }

    const actualPayment = Math.min(settlementAmount, customer.creditBalance);

    // 1. Deduct from Customer creditBalance
    customer.creditBalance = Math.max(0, customer.creditBalance - actualPayment);
    await customer.save({ session: dbSession });

    // 2. Apply payment FIFO across customer's unpaid/partial invoices
    let remainingToAllocate = actualPayment;
    const openInvoices = await Invoice.find({
      customer: customer._id,
      creditStatus: { $in: ["UNPAID", "PARTIAL"] },
    })
      .sort({ createdAt: 1 })
      .session(dbSession);

    for (const inv of openInvoices) {
      if (remainingToAllocate <= 0) break;
      const owedOnInvoice = inv.totalAmount - inv.paidAmount;
      const payTowardsInv = Math.min(remainingToAllocate, owedOnInvoice);

      inv.paidAmount += payTowardsInv;
      inv.creditStatus = inv.paidAmount >= inv.totalAmount ? "PAID" : "PARTIAL";
      await inv.save({ session: dbSession });

      remainingToAllocate -= payTowardsInv;
    }

    await dbSession.commitTransaction();

    return NextResponse.json(
      {
        message: `Settled Rs. ${actualPayment.toLocaleString("en-LK")} for ${customer.name}`,
        remainingBalance: customer.creditBalance,
      },
      { status: 200 }
    );
  } catch (error) {
    await dbSession.abortTransaction();
    console.error("POST /api/credits error:", error);
    return NextResponse.json({ error: "Credit settlement transaction failed" }, { status: 500 });
  } finally {
    dbSession.endSession();
  }
}