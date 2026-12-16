import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  vehicleNumbers: string[];
  role: "ADMIN" | "FLOOR" | "CASHIER" | "CUSTOMER";
  isActive: boolean;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true, sparse: true, unique: true },
    vehicleNumbers: { type: [String], default: [] },
    role: { type: String, enum: ["ADMIN", "FLOOR", "CASHIER", "CUSTOMER"], default: "FLOOR" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model<IUser>("User", UserSchema);