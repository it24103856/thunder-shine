import mongoose, { Schema, Document, Model } from "mongoose";

export interface IContactMessage extends Document {
  name: string;
  phone: string;
  subject: string;
  message: string;
  status: "NEW" | "RESOLVED";
  createdAt: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, trim: true, default: "General Inquiry" },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ["NEW", "RESOLVED"], default: "NEW" },
  },
  { timestamps: true }
);

const ContactMessage: Model<IContactMessage> =
  mongoose.models.ContactMessage ||
  mongoose.model<IContactMessage>("ContactMessage", ContactMessageSchema);

export default ContactMessage;