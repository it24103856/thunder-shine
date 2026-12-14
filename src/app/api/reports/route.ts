import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Invoice from "@/models/Invoice";
import JobCard from "@/models/JobCard";
import Customer from "@/models/Customer";
import Vehicle from "@/models/Vehicle";
import Service from "@/models/Service";
import Appointment from "@/models/Appointment";

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    await connectDB();

    const todayStr = new Date().toISOString().slice(0, 10);

    const [
      paymentAgg,
      pendingCreditAgg,
      completedJobs,
      services,
      todayAppointments,
      customers,
      vehicles,
    ] = await Promise.all([
      // 1. Revenue split by Payment Method (CASH, CARD, ONLINE, CREDIT)
      Invoice.aggregate([
        {
          $group: {
            _id: "$paymentMethod",
            total: { $sum: "$totalAmount" },
            paid: { $sum: "$paidAmount" },
          },
        },
      ]),
      // 2. Total Pending Credit across all Customers
      Customer.aggregate([
        {
          $group: {
            _id: null,
            totalCredit: { $sum: "$creditBalance" },
          },
        },
      ]),
      // 3. Completed Job Cards for Category Performance
      JobCard.find({ status: "COMPLETED" }).select("services"),
      // 4. All Services for Rate Editor
      Service.find().sort({ code: 1 }),
      // 5. Today's Scheduled Appointments
      Appointment.find({ preferredDate: todayStr, status: "SCHEDULED" }).sort({
        preferredTime: 1,
      }),
      // 6. All Customers for Real CRM CSV Export
      Customer.find().sort({ totalSpent: -1 }),
      // 7. Vehicles mapped to Customers
      Vehicle.find().select("customer plateNumber vehicleModel"),
    ]);

    // Format Payment Breakdown
    const revenueBreakdown = {
      CASH: 0,
      CARD: 0,
      ONLINE: 0,
      CREDIT_BILLED: 0,
      PENDING_CREDIT: pendingCreditAgg[0]?.totalCredit || 0,
    };

    for (const item of paymentAgg) {
      if (item._id === "CASH") revenueBreakdown.CASH = item.total;
      if (item._id === "CARD") revenueBreakdown.CARD = item.total;
      if (item._id === "ONLINE") revenueBreakdown.ONLINE = item.total;
      if (item._id === "CREDIT") revenueBreakdown.CREDIT_BILLED = item.total;
    }

    // Aggregate Category-Wise Volume & Revenue
    const categoryStats: Record<string, { count: number; revenue: number }> = {};
    for (const job of completedJobs) {
      for (const srv of job.services) {
        if (!categoryStats[srv.name]) {
          categoryStats[srv.name] = { count: 0, revenue: 0 };
        }
        categoryStats[srv.name].count += 1;
        categoryStats[srv.name].revenue += srv.price;
      }
    }

    // Attach Vehicle Plates to Customers for CSV Export
    const vehicleMap: Record<string, string[]> = {};
    for (const v of vehicles) {
      const custId = v.customer.toString();
      if (!vehicleMap[custId]) vehicleMap[custId] = [];
      vehicleMap[custId].push(`${v.plateNumber} (${v.vehicleModel})`);
    }

    const crmList = customers.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      phone: c.phone,
      vehicles: (vehicleMap[c._id.toString()] || []).join(" | "),
      visitCount: c.visitCount,
      totalSpent: c.totalSpent,
      creditBalance: c.creditBalance,
    }));

    return NextResponse.json(
      {
        revenueBreakdown,
        categoryStats,
        services,
        todayAppointments,
        crmList,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/reports error:", error);
    return NextResponse.json({ error: "Failed to generate admin reports" }, { status: 500 });
  }
}