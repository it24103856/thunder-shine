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
    durationMinutes: 180,
    description:
      "Multi-stage machine compounding and finishing polish to remove swirl marks, light scratches, and tropical UV oxidation.",
    features: [
      "Two-stage rotary and dual-action correction",
      "Paint depth inspection prior to compounding",
      "Carnauba or polymer gloss sealant finish",
    ],
    images: [],
    isActive: true,
  },
  {
    code: "02. Interior Care",
    title: "Interior Deep Cleaning",
    price: 14500,
    durationMinutes: 150,
    description:
      "Full cabin steam sanitization, seat extraction, roof liner spot treatment, and non-greasy UV dashboard conditioning.",
    features: [
      "Hot-water fabric extraction & leather balm",
      "AC vent steam disinfection & odor neutralization",
      "Matte OEM trim & console restoration",
    ],
    images: [],
    isActive: true,
  },
  {
    code: "03. Wash & Quick Care",
    title: "Body Wash & Vacuum",
    price: 2500,
    durationMinutes: 45,
    description:
      "pH-neutral snow-foam wash, deep wheel-barrel brushing, microfibre hand dry, and thorough cabin vacuuming.",
    features: [
      "Two-bucket scratch-free wash protocol",
      "Wheel arch flush & satin tyre dressing",
      "Door jamb degrease & streak-free glass",
    ],
    images: [],
    isActive: true,
  },
  {
    code: "04. Glass & Trim",
    title: "Windscreen Polishing",
    price: 7500,
    durationMinutes: 60,
    description:
      "Cerium oxide optical glass polishing to eliminate wiper haze, hard-water mineral spots, and monsoon night glare.",
    features: [
      "Removes etched acid rain & wiper arcs",
      "Hydrophobic rain-repellent glass coating",
      "Improves wet-weather night visibility",
    ],
    images: [],
    isActive: true,
  },
];

const CreateServiceSchema = z
  .object({
    title: z.string().trim().optional(),
    name: z.string().trim().optional(),
    category: z.string().trim().default("Detailing Package"),
    description: z.string().trim().default(""),
    price: z.coerce.number().min(0, "Price must be 0 or greater"),
    durationMinutes: z.coerce.number().min(5).default(60),
    highlights: z.array(z.string().trim()).default([]),
    images: z.array(z.string()).default([]),
  })
  .refine((d) => Boolean((d.title || d.name || "").length >= 2), {
    message: "Service title is required (at least 2 characters)",
  });

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const count = await Service.countDocuments();
    if (count === 0) {
      await Service.insertMany(DEFAULT_SERVICES);
    }

    const { searchParams } = new URL(req.url);
    const includeInactive = searchParams.get("all") === "true";

    const filter = includeInactive ? {} : { isActive: true };
    const services = await Service.find(filter).sort({ code: 1 });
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
    const finalTitle = parsed.data.title || parsed.data.name!;

    const service = await Service.create({
      code,
      title: finalTitle,
      description: parsed.data.description,
      price: parsed.data.price,
      features: parsed.data.highlights,
      images: parsed.data.images,
      isActive: true,
    });

    return NextResponse.json(
      {
        message: `Service "${finalTitle}" created with ${parsed.data.images.length} photo(s)!`,
        service,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/services error:", error);
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}