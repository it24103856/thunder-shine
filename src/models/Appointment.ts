import mongoose, { Schema, Document, Types } from "mongoose";

export interface IAppointment extends Document {
  customerName: string;
  phone: string;
  plateNumber: string;
  vehicleModel: string;
  serviceName: string;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  status: "SCHEDULED" | "CHECKED_IN" | "COMPLETED" | "CANCELLED";
  customerRef?: Types.ObjectId;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    plateNumber: { type: String, required: true, uppercase: true, trim: true, index: true },
    vehicleModel: { type: String, required: true, trim: true },
    serviceName: { type: String, required: true },
    preferredDate: { type: String, required: true, index: true },
    preferredTime: { type: String, required: true },
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: ["SCHEDULED", "CHECKED_IN", "COMPLETED", "CANCELLED"],
      default: "SCHEDULED",
      index: true,
    },
    customerRef: { type: Schema.Types.ObjectId, ref: "Customer" },
  },
  { timestamps: true }
);

export default mongoose.models.Appointment ||
  mongoose.model<IAppointment>("Appointment", AppointmentSchema);