import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import Service from "@/models/Service";
import { auth } from "@/lib/auth";

const DEFAULT_SERVICES = [
  {
    code: "01. Exterior Detailing",
    title: "Cut & Polish",
    price: 18500,
    description:
      "Multi-stage machine compounding and finishing polish to remove swirl marks, light scratches, and tropical UV oxidation.",
    features: [
      "Two-stage rotary and dual-action correction",
      "Paint depth inspection prior to compounding",
      "Carnauba or polymer gloss sealant finish",
    ],
  },
  {
    code: "02. Interior Care",
    title: "Interior Deep Cleaning",
    price: 14500,
    description:
      "Full cabin steam sanitization, seat extraction, roof liner spot treatment, and non-greasy UV dashboard conditioning.",
    features: [
      "Hot-water fabric extraction & leather balm",
      "AC vent steam disinfection & odor neutralization",
      "Matte OEM trim & console restoration",
    ],
  },
  {
    code: "03. Wash & Quick Care",
    title: "Body Wash & Vacuum",
    price: 2500,
    description:
      "pH-neutral snow-foam wash, deep wheel-barrel brushing, microfibre hand dry, and thorough cabin vacuuming.",
    features: [
      "Two-bucket scratch-free wash protocol",
      "Wheel arch flush & satin tyre dressing",
      "Door jamb degrease & streak-free glass",
    ],
  },
  {
    code: "04. Glass & Trim",
    title: "Windscreen Polishing",
    price: 7500,
    description:
      "Cerium oxide optical glass polishing to eliminate wiper haze, hard-water mineral spots, and monsoon night glare.",
    features: [
      "Removes etched acid rain & wiper arcs",
      "Hydrophobic rain-repellent glass coating",
      "Improves wet-weather night visibility",
    ],
  },
];

export async function GET() {
  try {
    await connectDB();

    const count = await Service.countDocuments();
    if (count === 0) {
      await Service.insertMany(DEFAULT_SERVICES);
    }

    const services = await Service.find({ isActive: true }).sort({ code: 1 });
    return NextResponse.json({ services }, { status: 200 });
  } catch (error) {
    console.error("GET /api/services error:", error);
    return NextResponse.json({ error: "Failed to load services" }, { status: 500 });
  }
}

const UpdateServiceSchema = z.object({
  id: z.string().min(1),
  price: z.number().min(0),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = UpdateServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid price payload" }, { status: 400 });
    }

    await connectDB();
    const updated = await Service.findByIdAndUpdate(
      parsed.data.id,
      { price: parsed.data.price },
      { new: true }
    );

    return NextResponse.json({ service: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/services error:", error);
    return NextResponse.json({ error: "Failed to update service rate" }, { status: 500 });
  }
}