import { PDFDocument, StandardFonts, rgb, pushGraphicsState, popGraphicsState,
  concatTransformationMatrix } from "pdf-lib";
import { MAX_BYTES } from "./downloadUtils";

const W = 794, H = 1123;
const PW = 210 * 72 / 25.4, PH = 297 * 72 / 25.4, S = PW / W;
const px = v => parseFloat(v) || 0;

async function prepare(root) {
  root.removeAttribute("id");
  root.removeAttribute("class");
  root.style.cssText = "position:fixed;left:-4000px;top:0;width:794px;min-width:794px;max-width:794px;transform:none;pointer-events:none;background:white;color:#0f172a;text-size-adjust:none;-webkit-text-size-adjust:none;overflow-wrap:anywhere";
  root.setAttribute("aria-hidden","true");
  root.querySelectorAll("script,iframe,object,embed").forEach(n=>n.remove());
  document.body.appendChild(root);
  const elements = [...root.querySelectorAll("*")];
  const changes = [];
  for (const el of elements) {
    if (el.closest("[data-profile-photo-frame],style")) continue;
    const st = getComputedStyle(el);
    const size = px(st.fontSize);
    const direct = [...el.childNodes].some(n=>n.nodeType===3 && n.data.trim());
    if (direct && size > 0 && size < 14) {
      changes.push([el, Math.max(19, px(st.lineHeight))]);
    }
    if (st.whiteSpace === "nowrap" && direct) {
      el.style.whiteSpace="normal";
      el.style.flexShrink="1";
      el.style.minWidth="0";
    }
    if (el.tagName==="IMG") el.loading="eager";
  }
  for(const [el,height] of changes) {
    el.style.setProperty("font-size","14px","important");
    el.style.setProperty("line-height",height+"px","important");
  }
  await Promise.all([...root.querySelectorAll("img")].map(async img=>{
    img.loading="eager";
    try { await img.decode(); } catch { throw new Error("Profile photo unavailable. Please upload it again."); }
  }));
  root.getBoundingClientRect();
  await document.fonts?.ready;
}

function measure(root, ctx) {
  const origin=root.getBoundingClientRect(), lines=[], boxes=[], keep=[];
  const range=document.createRange();
  const rect=r=>({x:r.left-origin.left,y:r.top-origin.top,w:r.width,h:r.height});
  function visit(el) {
    if (el.matches("style,script,noscript")) return;
    const st=getComputedStyle(el), b=rect(el.getBoundingClientRect());
    if(st.display==="none" || st.visibility==="hidden" || st.opacity==="0") return;
    if(el!==root && b.w && b.h) {
      const photo=el.matches("[data-profile-photo-frame]");
      const borders=["Top","Right","Bottom","Left"].map(k=>[px(st["border"+k+"Width"]),st["border"+k+"Color"]]);
      const bg=st.backgroundColor, gradient=st.backgroundImage;
      if(photo || el.tagName==="IMG" || bg!=="rgba(0, 0, 0, 0)" || gradient!=="none" || borders.some(([w])=>w)) {
        boxes.push({...b,bg,gradient,borders,radius:st.borderTopLeftRadius,
          img:photo?el.querySelector("img"):el.tagName==="IMG"?el:null});
      }
      if(photo || el.tagName==="IMG" || el.matches("header,h1,h2,h3,h4,li") && b.h<220)
        keep.push([b.y,b.y+b.h+(el.matches("h2,h3,h4")?38:0)]);
      if(photo && el.querySelector("img")) return;
    }
    const size=px(st.fontSize);
    ctx.fillStyle="#000";
    ctx.fillStyle=st.color;
    ctx.clearRect(0,0,1,1);
    ctx.fillRect(0,0,1,1);
    const color=Array.from(ctx.getImageData(0,0,1,1).data,v=>v/255);
    const style={size,color,bold:Number(st.fontWeight)>=600,italic:st.fontStyle==="italic",
      serif:/^(?:ui-serif|Georgia|"?Times)/i.test(st.fontFamily),decoration:st.textDecorationLine};
    if(st.display==="list-item" && st.listStyleType!=="none") {
      const label=el.parentElement.tagName==="OL"?[...el.parentElement.children].indexOf(el)+1+".":"•";
      lines.push({...style,text:label,x:b.x-17,y:b.y,w:label.length*7,h:px(st.lineHeight)||size*1.4});
    }
    for(const node of el.childNodes) {
      if(node.nodeType===1) { visit(node); continue; }
      if(node.nodeType!==3 || !node.data.trim() || !size) continue;
      // Find each visual line by binary search, including long unbroken words.
      let start=0;
      while(start<node.length) {
        if(/\s/.test(node.data[start])) {start++; continue;}
        range.setStart(node,start);
        let lo=start+1,hi=node.length;
        while(lo<hi) {
          const mid=Math.ceil((lo+hi)/2);
          range.setEnd(node,mid);
          const rs=range.getClientRects();
          if(rs.length && rs[rs.length-1].top-rs[0].top>size*0.5) hi=mid-1;
          else lo=mid;
        }
        let end=lo;
        while(end>start && /\s/.test(node.data[end-1])) end--;
        range.setEnd(node,end);
        const r=rect(range.getBoundingClientRect());
        let text=node.data.slice(start,end).replace(/\s+/g," ").replace(/[\u200b\u00ad]/g,"").normalize("NFC");
        if(st.textTransform==="uppercase") text=text.toUpperCase();
        if(st.textTransform==="lowercase") text=text.toLowerCase();
        if(text && r.w && r.h) lines.push({...style,...r,text});
        start=lo;
      }
    }
  }
  visit(root);
  if(!lines.length) throw new Error("The CV has no visible text.");
  if(lines.some(l=>l.x < -1 || l.x+l.w>W+1)) throw new Error("Text extends outside A4. Check long contact details or select Clean ATS.");
  return {lines,boxes,keep};
}

function paginate({lines,boxes,keep}) {
  const end=Math.ceil(Math.max(...lines.map(l=>l.y+l.h),...boxes.filter(b=>b.img).map(b=>b.y+b.h)));
  const hard=lines.map(l=>[l.y,l.y+l.h]).concat(boxes.filter(b=>b.img).map(b=>[b.y,b.y+b.h]));
  const pages=[];
  let start=0;
  while(start<end) {
    const pad=start?36:0, limit=start+H-pad;
    let cut=limit;
    if(end>limit) {
      const ideal=limit-36;
      cut=ideal;
      for(const ranges of [hard.concat(keep),hard]) {
        cut=ideal;
        while(cut>start+H*0.65) {
          const crossing=ranges.filter(([a,b])=>a<cut && b>cut);
          if(!crossing.length) break;
          cut=Math.min(...crossing.map(([a])=>a));
        }
        if(cut>start+H*0.65) break;
      }
      // Two dense columns can have no common gap. Assign whole lines by
      // their top edge and use the reserved bottom margin for the overlap.
      if(cut<=start+H*0.65) cut=ideal;
    }
    const overhang=lines.reduce((extra,l)=>l.y>=start && l.y<cut ? Math.max(extra,l.y+l.h-cut) : extra,0);
    pages.push({start,cut,pad,overhang});
    start=cut;
  }
  return pages;
}

function paint(ctx,b) {
  const {x,y,w,h,bg,gradient,borders,img}=b;
  ctx.save();
  const radius=b.radius.includes("%")?Math.min(w,h)*px(b.radius)/100:px(b.radius);
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,Math.min(w/2,h/2,radius));
  else ctx.rect(x,y,w,h);
  ctx.clip();
  ctx.fillStyle=bg;
  ctx.fillRect(x,y,w,h);
  if(gradient.startsWith("linear-gradient")) {
    const g=ctx.createLinearGradient(x,y,gradient.includes("180deg")?x:x+w,y+h);
    const colors=gradient.match(/(?:rgba?|oklch|color)\([^)]+\)/g)||[];
    colors.forEach((c,i)=>g.addColorStop(i/Math.max(1,colors.length-1),c));
    ctx.fillStyle=g;
    ctx.fillRect(x,y,w,h);
  }
  if(img) {
    const st=getComputedStyle(img), [a,d]=st.objectPosition.split(" ").map(v=>px(v)/100);
    const zoom=st.transform==="none"?1:new DOMMatrix(st.transform).a;
    const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom;
    const iw=img.naturalWidth*scale, ih=img.naturalHeight*scale;
    ctx.drawImage(img,x+(w-iw)*a,y+(h-ih)*d,iw,ih);
  }
  if(borders.every(([v,c])=>v===borders[0][0] && c===borders[0][1]) && borders[0][0]) {
    ctx.strokeStyle=borders[0][1]; ctx.lineWidth=borders[0][0]*2; ctx.stroke();
  } else borders.forEach(([v,c],i)=>{
    if(!v)return;
    ctx.fillStyle=c;
    ctx.fillRect(...[[x,y,w,v],[x+w-v,y,v,h],[x,y+h-v,w,v],[x,y,v,h]][i]);
  });
  ctx.restore();
}

async function background(doc,page,boxes,{start,cut,pad,overhang},ratio,quality) {
  const visible=boxes.filter(b=>b.y<cut && b.y+b.h>start);
  if(!visible.length)return;
  const canvas=document.createElement("canvas");
  canvas.width=W*ratio; canvas.height=H*ratio;
  try {
    const ctx=canvas.getContext("2d",{alpha:false});
    ctx.scale(ratio,ratio); ctx.fillStyle="white"; ctx.fillRect(0,0,W,H);
    ctx.beginPath();ctx.rect(0,pad,W,cut-start+overhang);ctx.clip();
    ctx.translate(0,pad-start);
    for(const b of visible) paint(ctx,b);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
    if(!blob) throw new Error("Insufficient memory for CV graphics.");
    const jpg=await doc.embedJpg(await blob.arrayBuffer());
    page.drawImage(jpg,{x:0,y:0,width:PW,height:PH});
  } finally { canvas.width=canvas.height=1; }
}

async function build(layout,pages,name,ratio,quality) {
  const doc=await PDFDocument.create();
  doc.setTitle((name||"Professional")+" CV");
  doc.setCreator("QORLIQ CV");
  const fonts=new Map();
  let unicode, charset;
  for(const slice of pages) {
    const page=doc.addPage([PW,PH]);
    await background(doc,page,layout.boxes,slice,ratio,quality);
    for(const l of layout.lines) {
      if(l.y<slice.start || l.y>=slice.cut)continue;
      const key=(l.serif?"TimesRoman":"Helvetica")+(l.bold?"Bold":"")+
        (l.italic?(l.serif?"Italic":"Oblique"):"");
      if(!fonts.has(key))fonts.set(key,await doc.embedFont(StandardFonts[key]));
      let font=fonts.get(key);
      const size=l.size*S;
      try { font.encodeText(l.text); } catch {
        if(!unicode) {
          const {default:fontkit}=await import("@pdf-lib/fontkit");
          doc.registerFontkit(fontkit);
          const res=await fetch("/fonts/DejaVuSans.ttf");
          if(!res.ok) throw new Error("Install public/fonts/DejaVuSans.ttf for multilingual CVs.");
          unicode=await doc.embedFont(await res.arrayBuffer(),{subset:true,features:{liga:false,clig:false}});
          charset=new Set(unicode.getCharacterSet());
        }
        if([...l.text].some(c=>!charset.has(c.codePointAt(0)))) throw new Error("Unsupported character in PDF. Remove unusual symbols or use Word.");
        font=unicode;
      }
      const width=font.widthOfTextAtSize(l.text,size);
      if(!width)continue;
      const x=l.x*S, y=PH-(l.y-slice.start+slice.pad+l.h/2+l.size*0.34)*S;
      const [r,g,b,opacity]=l.color;
      const color=rgb(r,g,b);
      page.pushOperators(pushGraphicsState(),concatTransformationMatrix(l.w*S/width,0,0,1,x,y));
      page.drawText(l.text,{x:0,y:0,size,font,color,opacity});
      page.pushOperators(popGraphicsState());
      if(/underline|line-through/.test(l.decoration)){
        const yy=y+(l.decoration.includes("underline")?-0.12:0.3)*size;
        page.drawLine({start:{x,y:yy},end:{x:x+l.w*S,y:yy},color,thickness:0.6});
      }
    }
  }
  return new Blob([await doc.save()],{type:"application/pdf"});
}

export async function renderA4(preview,name) {
  if(!preview)throw new Error("CV preview is missing.");
  const root=preview.cloneNode(true);
  try {
    await prepare(root);
    const probe=document.createElement("canvas");
    probe.width=probe.height=1;
    const layout=measure(root,probe.getContext("2d",{willReadFrequently:true}));
    const pages=paginate(layout);
    for(const [ratio,quality] of [[2,0.93],[1.5,0.83],[1,0.72],[1,0.52]]) {
      const file=await build(layout,pages,name,ratio,quality);
      if(file.size<=MAX_BYTES)return file;
    }
    throw new Error("PDF exceeds 3 MB. Shorten the CV or select Clean ATS.");
  } finally { root.remove(); }
}
