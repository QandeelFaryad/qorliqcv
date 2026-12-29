import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: {type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, immutable:true},
  draftKey: {type:String, required:true, immutable:true},
  templateId: {type:String, required:true},
  firstName:String, lastName:String, jobTitle:String, address:String,
  phone:String, email:String, companyName:String, hiringManager:String,
  date:String, body:String, bodyHtml:String,
  isdownload: {type:Boolean, required:true, default:false},
  downloadLimit: {type:Number, default:1, immutable:true, min:1, max:1},
  downloadUsed: {type:Number, default:0, min:0, max:1},
  downloadedAt: {type:Date, default:null},
  expiresAt: {type:Date, default:() => new Date(Date.now()+86400000)},
  revision:{type:Number, default:0}
}, {timestamps:true, autoIndex:false});
schema.index({userId:1,draftKey:1},{unique:true,name:"letter_owner_draft"});
schema.index({userId:1,updatedAt:-1},{name:"letter_owner_recent"});
schema.index({expiresAt:1},{
  name:"expire_undownloaded_letters",expireAfterSeconds:0,
  partialFilterExpression:{isdownload:false}
});
const CoverLetter = mongoose.models.CoverLetter || mongoose.model("CoverLetter",schema);
let ready;
export function ensureLetterIndexes() {
  // Also install the TTL index on deployments where autoIndex is disabled.
  return ready ??= CoverLetter.createIndexes().catch(e=>{ready=null;throw e;});
}
export default CoverLetter;
