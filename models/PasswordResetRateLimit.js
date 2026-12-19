import mongoose from "mongoose";

const passwordResetRateLimitSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    count: {
      type: Number,
      required: true,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { versionKey: false }
);

passwordResetRateLimitSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const PasswordResetRateLimit =
  mongoose.models.PasswordResetRateLimit ||
  mongoose.model("PasswordResetRateLimit", passwordResetRateLimitSchema);

export default PasswordResetRateLimit;
