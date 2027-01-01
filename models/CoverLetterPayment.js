import mongoose from "mongoose";

// Keep the payment receipt independent of the editable (and deletable) letter.
// The Stripe intent ID makes checkout verification and webhook retries idempotent.
const schema = new mongoose.Schema({
  _id: String,
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  letterId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  amount: { type: Number, required: true, immutable: true },
  paidAt: { type: Date, required: true },
  status: { type: String, enum: ["paid", "refunded", "disputed"], required: true },
}, { versionKey: false });

schema.index({ userId: 1, status: 1, paidAt: -1 });

export default mongoose.models.CoverLetterPayment ||
  mongoose.model("CoverLetterPayment", schema);
