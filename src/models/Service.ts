import mongoose, { Schema, Document, Model } from "mongoose";

export interface IService extends Document {
  code: string;
  title: string;
  price: number;
  description: string;
  features: string[];
  images: string[];
  isActive: boolean;
}

const ServiceSchema = new Schema<IService>(
  {
    code: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true },
    features: { type: [String], default: [] },
    images: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);

export default Service;