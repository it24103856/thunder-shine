import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Appointment from "@/models/Appointment";
import Customer from "@/models/Customer";
import User from "@/models/User";
import Vehicle from "@/models/Vehicle";

const BookingSchema = z.object({
  plateNumber: z.string().trim().min(4, "Vehicle plate number is required").toUpperCase(),
  vehicleModel: z.string().trim().min(2, "Vehicle model is required"),
  serviceName: z.string().min(2, "Please select a service"),
  preferredDate: z.string().min(1, "Preferred date is required"),
  preferredTime: z.string().min(1, "Preferred time slot is required"),
  notes: z.string().max(300).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !["ADMIN", "FLOOR", "CASHIER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    const filter = date ? { preferredDate: date } : {};
    const appointments = await Appointment.find(filter).sort({ preferredDate: 1, preferredTime: 1 });

    return NextResponse.json({ appointments }, { status: 200 });
  } catch (error) {
    console.error("GET /api/appointments error:", error);
    return NextResponse.json({ error: "Failed to fetch appointments" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Sign in to book an appointment." }, { status: 401 });
    }
    if (session.user.role !== "CUSTOMER") {
      return NextResponse.json({ error: "A customer account is required to book." }, { status: 403 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = BookingSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid booking details",
          fields: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectDB();
    const account = await User.findById(session.user.id).select("name phone role isActive");
    if (!account || account.role !== "CUSTOMER" || !account.isActive || !account.phone) {
      return NextResponse.json({ error: "Customer profile is incomplete or inactive." }, { status: 403 });
    }

    const { plateNumber, vehicleModel, serviceName, preferredDate, preferredTime, notes } = parsed.data;
    const customerName = account.name;
    const phone = account.phone;

    // 1. Upsert Customer in CRM
    const customer = await Customer.findOneAndUpdate(
      { phone },
      { $setOnInsert: { name: customerName, phone, creditBalance: 0, totalSpent: 0, visitCount: 0 } },
      { upsert: true, new: true }
    );

    // 2. Upsert Vehicle linked to Customer
    await Vehicle.findOneAndUpdate(
      { plateNumber },
      {
        $setOnInsert: {
          plateNumber,
          vehicleModel,
          vehicleType: "SEDAN",
          customer: customer._id,
        },
      },
      { upsert: true, new: true }
    );

    // 3. Create Scheduled Appointment
    const appointment = await Appointment.create({
      customerName,
      phone,
      plateNumber,
      vehicleModel,
      serviceName,
      preferredDate,
      preferredTime,
      notes,
      status: "SCHEDULED",
      customerRef: customer._id,
    });

    await User.findByIdAndUpdate(account._id, { $addToSet: { vehicleNumbers: plateNumber } });

    return NextResponse.json(
      {
        message: "Appointment booked successfully",
        appointment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/appointments error:", error);
    return NextResponse.json({ error: "Unable to process appointment booking" }, { status: 500 });
  }
}