import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Customer from "@/models/Customer";
import JobCard from "@/models/JobCard";
import Vehicle from "@/models/Vehicle";

const CreateJobCardSchema = z.object({
  customerName: z.string().trim().min(2),
  phone: z.string().trim().min(9),
  plateNumber: z.string().trim().min(4).toUpperCase(),
  vehicleModel: z.string().trim().min(2),
  vehicleType: z.enum(["SEDAN", "SUV", "HATCHBACK", "VAN", "OTHER"]).default("SEDAN"),
  services: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        price: z.number().min(0),
        isCustom: z.boolean().default(false),
      })
    )
    .min(1),
  beforePhotos: z.array(z.string().url()).default([]),
  notes: z.string().trim().max(1000).optional(),
});

const UpdateJobCardSchema = z.object({
  id: z.string().regex(/^[\da-f]{24}$/i),
  status: z.literal("READY_FOR_BILLING"),
});

const canManageFloorJobs = (role: string) => ["ADMIN", "FLOOR"].includes(role);

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !canManageFloorJobs(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectDB();

    const plateNumber = new URL(req.url).searchParams.get("plate");
    if (plateNumber !== null) {
      const vehicle = await Vehicle.findOne({ plateNumber: plateNumber.trim().toUpperCase() })
        .populate("customer", "name phone creditBalance")
        .lean();

      return NextResponse.json({ found: Boolean(vehicle), vehicle }, { status: 200 });
    }

    const jobCards = await JobCard.find({
      status: { $in: ["PENDING", "IN_PROGRESS", "READY_FOR_BILLING"] },
    })
      .populate("customer", "name phone creditBalance")
      .populate("vehicle", "plateNumber vehicleModel vehicleType")
      .sort({ createdAt: -1 });

    return NextResponse.json({ jobCards }, { status: 200 });
  } catch (error) {
    console.error("GET /api/job-cards error:", error);
    return NextResponse.json({ error: "Failed to load job cards" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !canManageFloorJobs(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = CreateJobCardSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid job card details" }, { status: 400 });
    }

    await connectDB();

    const {
      customerName,
      phone,
      plateNumber,
      vehicleModel,
      vehicleType,
      services,
      beforePhotos,
      notes,
    } = parsed.data;

    const customer = await Customer.findOneAndUpdate(
      { phone },
      { $setOnInsert: { name: customerName, phone } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const vehicle = await Vehicle.findOneAndUpdate(
      { plateNumber },
      { $set: { vehicleModel, vehicleType, customer: customer._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );

    const jobCount = await JobCard.countDocuments();
    const jobCard = await JobCard.create({
      jobNumber: `JOB-${10001 + jobCount}`,
      customer: customer._id,
      vehicle: vehicle._id,
      services,
      beforePhotos,
      notes,
      createdBy: session.user.id,
    });

    return NextResponse.json(
      { message: "Job card created successfully", jobCard },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/job-cards error:", error);
    return NextResponse.json({ error: "Failed to create job card" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !canManageFloorJobs(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = UpdateJobCardSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid job card update" }, { status: 400 });
    }

    await connectDB();

    const jobCard = await JobCard.findOneAndUpdate(
      {
        _id: parsed.data.id,
        status: { $in: ["PENDING", "IN_PROGRESS", "READY_FOR_BILLING"] },
      },
      { $set: { status: parsed.data.status } },
      { new: true, runValidators: true }
    );

    if (!jobCard) {
      return NextResponse.json(
        { error: "Job card not found or cannot be sent to cashier" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Job sent to cashier", jobCard }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/job-cards error:", error);
    return NextResponse.json({ error: "Failed to update job card" }, { status: 500 });
  }
}