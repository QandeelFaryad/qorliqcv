const assert = require("node:assert/strict");
const fs = require("node:fs");
const {execFileSync}=require("node:child_process");
const sift = require("sift").default;
const read = file=>fs.readFileSync(file,"utf8");
const old=execFileSync("git",["show","HEAD:lib/cvReminderEmail.js"],{encoding:"utf8"});
let now=Date.UTC(2026,4,4,10), start=now, m=60000,day=86400000;
const Clock=class extends Date{static now(){return now}constructor(...args){super(...(args.length?args:[now]))}};
const db=new Map(), requests=[], accepted=new Map();
let afterLookup,afterSend,fail=false;
function letter(id,fields={}){
 const entry={_id:id,userId:'owner',isDownloaded:false,isdownload:false,createdAt:new Date(start),...fields};
 db.set(id,entry);return entry
}
function apply(row,op){Object.assign(row,op.$set||{});for(const k in op.$unset)delete row[k]}
const find=q=>[...db.values()].find(sift(q));
const collection={
 findOneAndUpdate:(q,u)=>({lean:async()=>{const row=find(q); if(!row)return null;apply(row,u);return {...row}}}),
 exists:async q=>!!find(q),
 updateOne:async(q,u)=>{const row=find(q);if(row)apply(row,u)},
 deleteOne:async q=>{const row=find(q);if(row)db.delete(row._id)}
};
const mongoose=require("mongoose");
const modelSource=read("models/CoverLetter.js").replace(/^import .*$/gm,"").replace("export default CoverLetter;","").replace("export function","function");
const {CoverLetter,ensureLetterIndexes}=new Function('mongoose','letterFonts','lineSpacing',modelSource+";return {CoverLetter,ensureLetterIndexes}")(mongoose,{}, {min:1,max:2});
mongoose.set("bufferCommands",false);
const keyMap=new Map(),owner=new mongoose.Types.ObjectId();
const formatQuery=q=>({...q,...(q._id?{_id:String(q._id)}:{}),...(q.userId?{userId:"owner"}:{})});
CoverLetter.collection.findOneAndUpdate=async (q,update)=>{const row=await collection.findOneAndUpdate(formatQuery(q),update).lean();if(!row)return null;
 const id=new mongoose.Types.ObjectId(row._id);keyMap.set(String(id),row._id);return {...row,_id:id,userId:owner}};
CoverLetter.collection.findOne=async q=>find(formatQuery(q))||null;
CoverLetter.collection.updateOne=async(q,u)=>collection.updateOne(formatQuery(q),u);
CoverLetter.collection.deleteOne=async q=>collection.deleteOne(formatQuery(q));
CoverLetter.createIndexes=async()=>{};
let dropped=[];CoverLetter.collection.indexes=async()=>[{key:{expiresAt:1},expireAfterSeconds:0,name:"ttl"},{key:{createdAt:1},name:"keep"}];
CoverLetter.collection.dropIndex=async n=>dropped.push(n);
const User={findById:id=>({select:()=>({lean:async()=>{assert.equal(String(id),String(owner));afterLookup?.();return {email:'owner@example.test'}}})})};
const fake=async(url,config)=>{
 const content=JSON.parse(config.body);
 const key=config.headers["Idempotency-Key"];
 requests.push({key,content});
 if(accepted.has(key))assert.deepEqual(content,accepted.get(key));
 accepted.set(key,content);afterSend?.();
 if(fail)throw Error("lost response");
 return Response.json({id:"mock"});
};
const env={env:{RESEND_API:'fake',RESEND_EMAIL:'test@example.test',NEXT_PUBLIC_SITE_URL:'https://example.test'}};
const clean=code=>code.replace(/^import .*$/gm,"").replaceAll("export ","");
const mail=code=>new Function('fetch','process','Date',clean(code)+";return {sendCVReminderEmail,letter:typeof sendCoverLetterEmail==='function'?sendCoverLetterEmail:null}")(fake,env,Clock);
const before=mail(old),current=mail(read("lib/cvReminderEmail.js"));

const {warnIfUndownloaded:warn,deleteIfUndownloaded:remove}=new Function("CoverLetter","User","sendCoverLetterEmail","Date","connectDB","RetryableError",clean(read("lib/coverLetterNotifications.js"))+";return {warnIfUndownloaded,deleteIfUndownloaded}")(CoverLetter,User,current.letter,Clock,async()=>{},Error);
const workflow=new Function("sleep","warnIfUndownloaded","deleteIfUndownloaded","Date",clean(read("workflows/coverLetter.js"))+";return coverLetterWorkflow")(async at=>{now=Number(at)},warn,remove,Clock);
const create=opts=>letter(String(new mongoose.Types.ObjectId()),opts)._id;
async function test(){
 await Promise.all([ensureLetterIndexes(),ensureLetterIndexes()]);assert.deepEqual(dropped,["ttl"]);
 const args={email:'owner@example.test',cvId:'abc',expiresAt:new Date(start+day)};
 await before.sendCVReminderEmail(args);await current.sendCVReminderEmail(args);
 assert.deepEqual(requests[0],requests[1]);
 const layout=s=>s.replace(/>[^<>]*</g,"><").replace(/href=".*?"/g,"href");
 const html=layout(requests[0].content.html);
 requests.length=0;accepted.clear();
 const id=create();now=start+15*m-1;await warn(id);assert.equal(requests.length,0);
 now+=1;await Promise.all([warn(id),warn(id),warn(id)]);await warn(id);assert.equal(requests.length,1);
 const mail=requests[0];assert.equal(layout(mail.content.html),html);assert(mail.content.html.includes("DELETION WARNING"));assert(mail.content.html.includes("/cover-letter/preview/"+id));assert(mail.content.html.includes(new Date(start+day).toUTCString()));
 assert(db.get(id).reminderSentAt);now=start+day-1;await remove(id);assert(db.has(id));now++;await remove(id);assert(!db.has(id));assert.equal(requests.length,1);
 console.log("PASS shared HTML design, unchanged CV output, deadline boundaries, concurrent claims, TTL migration");
 for(const data of [{isDownloaded:true},{isdownload:true},{letterDownloads:[{intentId:"x"}]},{downloadedAt:new Date()}]){
 const protectedId=create(data);await workflow(protectedId,start);assert(db.has(protectedId));assert.equal(requests.length,1)}
 const normal=create();await workflow(normal,start);assert.equal(requests.length,2);assert(!db.has(normal));
 const late=create();afterLookup=()=>db.get(late).isDownloaded=true;await workflow(late,start);afterLookup=null;assert.equal(requests.length,2);assert(db.has(late));
 const during=create();afterSend=()=>db.get(during).isDownloaded=true;await workflow(during,start);afterSend=null;assert(db.has(during));assert.equal(requests.length,3);
 const retry=create();fail=true;now=start+15*m;await assert.rejects(warn(retry));fail=false;now+=m;await warn(retry);assert.equal(requests.at(-1).key,requests.at(-2).key);assert(db.get(retry).reminderSentAt);
 const failed=create();fail=true;await workflow(failed,start);assert(!db.has(failed));
 console.log("PASS downloaded, previous purchases, late download, no second email, retry and deletion after email failure");
}
test().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1});
