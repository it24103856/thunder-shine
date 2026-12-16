import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Service from "@/models/Service";

const UpdateServiceSchema = z
  .object({
    title: z.string().trim().optional(),
    name: z.string().trim().optional(),
    description: z.string().trim().optional().default(""),
    price: z.coerce.number().min(0, "Price cannot be negative"),
    durationMinutes: z.coerce.number().min(5, "Duration must be at least 5 minutes").default(60),
    images: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Boolean((d.title || d.name || "").length >= 2), {
    message: "Service title is required",
  });

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    const { id } = await context.params;
    const rawBody = await req.json().catch(() => null);
    const parsed = UpdateServiceSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid service details" },
        { status: 400 }
      );
    }

    await connectDB();
    const finalTitle = parsed.data.title || parsed.data.name!;

    const updated = await Service.findByIdAndUpdate(
      id,
      {
        title: finalTitle,
        description: parsed.data.description,
        price: parsed.data.price,
        durationMinutes: parsed.data.durationMinutes,
        ...(parsed.data.images !== undefined ? { images: parsed.data.images } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Service updated successfully", service: updated },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/services/[id] error:", error);
    return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 403 });
    }

    const { id } = await context.params;
    await connectDB();
    await Service.findByIdAndDelete(id);

    return NextResponse.json({ message: "Service deleted" }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/services/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete service" }, { status: 500 });
  }
}