import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInvoice extends Document {
  invoiceNumber: string;
  jobCard: Types.ObjectId;
  customer: Types.ObjectId;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentMethod: "CASH" | "CARD" | "ONLINE" | "CREDIT";
  creditStatus: "PAID" | "UNPAID" | "PARTIAL";
  paidAmount: number;
  cashier: Types.ObjectId;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    jobCard: { type: Schema.Types.ObjectId, ref: "JobCard", required: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["CASH", "CARD", "ONLINE", "CREDIT"], required: true },
    creditStatus: { type: String, enum: ["PAID", "UNPAID", "PARTIAL"], default: "PAID" },
    paidAmount: { type: Number, required: true, min: 0 },
    cashier: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Invoice || mongoose.model<IInvoice>("Invoice", InvoiceSchema);