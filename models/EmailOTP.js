import mongoose from "mongoose";

const emailOTPSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    challengeId: {
      type: String,
      required: true,
    },

    otpHash: {
      type: String,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    resendAt: {
      type: Date,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

emailOTPSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

export default mongoose.models.EmailOTP ||
  mongoose.model("EmailOTP", emailOTPSchema);