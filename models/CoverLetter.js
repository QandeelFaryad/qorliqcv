import { letterFonts, lineSpacing } from "@/lib/letterFormatting";
import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: {type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, immutable:true},
  draftKey: {type:String, required:true, immutable:true},
  templateId: {type:String, required:true},
  fontFamily: { type: String, enum: ["", ...Object.keys(letterFonts)], default: "" },
  lineSpacing: { type: Number, min: lineSpacing.min, max: lineSpacing.max },
  firstName:String, lastName:String, jobTitle:String, address:String,
  phone:String, email:String, companyName:String, hiringManager:String,
  date:String, body:String, bodyHtml:String,
  paidUntil: Date,
  letterOrder: {
    type: new mongoose.Schema({
      key: { type: String, required: true },
      amount: { type: Number, required: true, min: 50 },
      intentId: String,
      delivery: {
        type: new mongoose.Schema({
          id: String, format: String, revision: Number,
          key: String, digest: String, proof: String,
          issued: Boolean, expires: Date,
        }, { _id: false }),
        default: undefined,
      },
    }, { _id: false }),
    default: undefined,
  },
  letterDownloads: [{
    _id: false, intentId: String, amount: Number,
    format: { type: String, enum: ["pdf", "docx", "txt"] },
    revision: Number, downloadedAt: Date, deliveryId: String,
  }],
  isDownloaded: { type: Boolean, required: true, default: false },
  isdownload: {type:Boolean, required:true, default:false},
  downloadLimit: {type:Number, default:1, immutable:true, min:1, max:1},
  downloadUsed: {type:Number, default:0, min:0, max:1},
  downloadedAt: {type:Date, default:null},
  reminderSentAt: Date,
  notificationScheduledAt: Date,
  notificationRetryAt: Date,
  revision:{type:Number, default:0}
}, {timestamps:true, autoIndex:false});
schema.index({ "letterOrder.intentId": 1 }, {
  unique: true, partialFilterExpression: { "letterOrder.intentId": { $type: "string" } },
  name: "unique_letter_payment",
});
schema.index({userId:1,draftKey:1},{unique:true,name:"letter_owner_draft"});
schema.index({userId:1,updatedAt:-1},{name:"letter_owner_recent"});
schema.index({createdAt:1, notificationRetryAt:1}, {name:"letter_notifications_due"});
// A development hot reload can leave the pre-delivery schema registered.
// Unregister only the stale model, never the underlying collection.
const cached = mongoose.models.CoverLetter;
if (cached && (!cached.schema.path("paidUntil") || !cached.schema.path("letterOrder.delivery") ||
    !cached.schema.path("letterDownloads.deliveryId") || !cached.schema.path("notificationScheduledAt"))) {
  mongoose.deleteModel("CoverLetter");
}
const CoverLetter = mongoose.models.CoverLetter || mongoose.model("CoverLetter", schema);
let ready;
export function ensureLetterIndexes() {
  return ready ??= installLetterIndexes().catch(error => {
    ready = null;
    throw error;
  });
}

async function installLetterIndexes() {
  await CoverLetter.createIndexes();
  // The workflow checks the latest download status at the 24-hour deadline.
  const indexes = await CoverLetter.collection.indexes();
  for (const index of indexes) {
    if (index.key.expiresAt !== 1 || Object.keys(index.key).length !== 1 || index.expireAfterSeconds === undefined) continue;
    await CoverLetter.collection.dropIndex(index.name).catch(error => {
      if (error.code !== 27) throw error; // Another worker removed it first.
    });
  }
}
export default CoverLetter;
