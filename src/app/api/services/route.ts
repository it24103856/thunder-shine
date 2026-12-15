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
    images: [],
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
    images: [],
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
    images: [],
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
    images: [],
  },
];

const UpdateServiceSchema = z.object({
  id: z.string().min(1),
  price: z.number().min(0),
});

const CreateServiceSchema = z.object({
  title: z.string().trim().min(2, "Service title is required"),
  category: z.string().trim().min(2, "Category is required"),
  description: z.string().trim().min(5, "Description is required"),
  price: z.number().min(0, "Price must be 0 or greater"),
  highlights: z.array(z.string().trim()).default([]),
  images: z.array(z.string().url()).default([]),
});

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

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = CreateServiceSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid service details" },
        { status: 400 }
      );
    }

    await connectDB();
    const count = await Service.countDocuments();
    const numPrefix = String(count + 1).padStart(2, "0");
    const code = `${numPrefix}. ${parsed.data.category}`;

    const service = await Service.create({
      code,
      title: parsed.data.title,
      description: parsed.data.description,
      price: parsed.data.price,
      features: parsed.data.highlights,
      images: parsed.data.images,
      isActive: true,
    });

    return NextResponse.json(
      { message: `Service "${service.title}" created with ${parsed.data.images.length} photo(s)!`, service },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/services error:", error);
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}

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

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Service ID is required" }, { status: 400 });
    }

    await connectDB();
    await Service.findByIdAndDelete(id);

    return NextResponse.json({ message: "Service removed successfully" }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/services error:", error);
    return NextResponse.json({ error: "Failed to delete service" }, { status: 500 });
  }
}