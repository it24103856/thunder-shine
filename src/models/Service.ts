import mongoose, { Schema, Document } from "mongoose";

export interface IService extends Document {
  code: string;
  title: string;
  price: number;
  description: string;
  features: string[];
  isActive: boolean;
}

const ServiceSchema = new Schema<IService>(
  {
    code: { type: String, required: true },
    title: { type: String, required: true, unique: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, required: true },
    features: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);