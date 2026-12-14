import mongoose, { Schema, Document, Types } from "mongoose";

export interface IJobCard extends Document {
  jobNumber: string;
  customer: Types.ObjectId;
  vehicle: Types.ObjectId;
  services: {
    name: string;
    price: number;
    isCustom: boolean;
  }[];
  status: "PENDING" | "IN_PROGRESS" | "READY_FOR_BILLING" | "COMPLETED" | "CANCELLED";
  beforePhotos: string[];
  afterPhotos: string[];
  notes?: string;
  createdBy: Types.ObjectId;
}

const JobCardSchema = new Schema<IJobCard>(
  {
    jobNumber: { type: String, required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    vehicle: { type: Schema.Types.ObjectId, ref: "Vehicle", required: true },
    services: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        isCustom: { type: Boolean, default: false },
      },
    ],
    status: {
      type: String,
      enum: ["PENDING", "IN_PROGRESS", "READY_FOR_BILLING", "COMPLETED", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    beforePhotos: [{ type: String }],
    afterPhotos: [{ type: String }],
    notes: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.models.JobCard || mongoose.model<IJobCard>("JobCard", JobCardSchema);