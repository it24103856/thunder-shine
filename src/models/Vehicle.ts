import mongoose, { Schema, Document, Types } from "mongoose";

export interface IVehicle extends Document {
  plateNumber: string;
  vehicleModel: string;
  vehicleType: "SEDAN" | "SUV" | "HATCHBACK" | "VAN" | "OTHER";
  customer: Types.ObjectId;
}

const VehicleSchema = new Schema<IVehicle>(
  {
    plateNumber: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    vehicleModel: { type: String, required: true, trim: true },
    vehicleType: { type: String, enum: ["SEDAN", "SUV", "HATCHBACK", "VAN", "OTHER"], default: "SEDAN" },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Vehicle || mongoose.model<IVehicle>("Vehicle", VehicleSchema);