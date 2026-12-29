"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, FilePlus2, FileUp, Loader2, X } from "lucide-react";
import AuthPopup from "@/app/cover-letter/create/AuthPopup";
import "./letter-start.css";

export default function LetterStart({template, close}) {
  const router=useRouter();
  const dialog=useRef(null);
  const input=useRef(null);
  const request=useRef(null);
  const [upload,setUpload]=useState(false);
  const [auth,setAuth]=useState(false);
  const [file,setFile]=useState(null);
  const [jobTitle,setRole]=useState("");
  const [companyName,setCompany]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const url="/cover-letter/create?template="+encodeURIComponent(template.id);

  useLayoutEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>{request.current?.abort();el.close();};
  },[]);
  useLayoutEffect(()=>{if(upload) dialog.current?.querySelector(".ql-file")?.focus();},[upload]);

  function select(next) {
    setFile(null); setError("");
    if(!next) return;
    if(!/\.(pdf|docx)$/i.test(next.name)||!next.size||next.size>4194304){
      setError("Choose a PDF or DOCX up to 4 MB.");
      return;
    }
    setFile(next);
  }

  async function create() {
    if(!file || request.current) return;
    const controller=new AbortController();
    request.current=controller;
    setBusy(true);setError("");
    try {
      const form=new FormData();
      form.set("cv",file);form.set("jobTitle",jobTitle);form.set("companyName",companyName);
      const res=await fetch("/api/cover-letters/from-cv",{method:"POST",body:form,signal:controller.signal});
      if(controller.signal.aborted)return;
      if(res.status===401){setAuth(true);return;}
      const data=await res.json().catch(()=>null);
      if(!res.ok||!data?.draft?.body) throw new Error(data?.error||"Could not read the file. Please retry.");
      if(controller.signal.aborted)return;
      const token=crypto.randomUUID();
      const key="qorliq-letter:"+token;
      sessionStorage.setItem(key,JSON.stringify({templateId:template.id,created:Date.now(),draft:data.draft}));
      window.setTimeout(()=>sessionStorage.removeItem(key),180000);
      router.push(url+"&import="+token);
      close();
    } catch(e) {
      if(!controller.signal.aborted) setError(e.message||"Import failed.");
    } finally {
      request.current=null;
      if(!controller.signal.aborted)setBusy(false);
    }
  }

  return <div className="ql-start">
    <dialog className="ql-modal" ref={dialog} aria-labelledby="ql-title" onCancel={e=>{e.preventDefault();close();}}
      onClick={e=>{if(e.target===e.currentTarget) close();}}>
      <div className="ql-panel">
        <header>
          {upload && <button type="button" className="ql-icon" aria-label="Go back" disabled={busy} onClick={()=>{setUpload(false);setError("");}}><ArrowLeft size={20}/></button>}
          <span>{template.name}</span>
          <button type="button" className="ql-icon" aria-label="Close" onClick={close}><X size={20}/></button>
        </header>
        <h2 id="ql-title">{upload?"Upload your CV":"How would you like to start?"}</h2>
        {!upload ? <>
          <button className="ql-option" type="button" onClick={()=>{router.push(url);close();}}>
            <FilePlus2/><span><strong>Start from scratch</strong><small>Write your letter in a blank template.</small></span><ArrowRight/>
          </button>
          <button type="button" className="ql-option" onClick={()=>setUpload(true)}>
            <FileUp/><span><strong>Start from existing CV</strong><small>Use your experience to draft a tailored letter.</small></span><ArrowRight/>
          </button>
        </> : <form onSubmit={e=>{e.preventDefault();create();}}>
          <input hidden type="file" accept=".pdf,.docx" ref={input} onChange={e=>{select(e.target.files?.[0]);e.target.value="";}}/>
          <button type="button" className="ql-file" disabled={busy} onClick={()=>input.current.click()}
            onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)select(e.dataTransfer.files[0]);}}>
            <FileUp/><strong>{file?.name||"Choose your CV"}</strong>
            <small>{file?"Click to change file":"PDF or DOCX · Up to 4 MB"}</small>
          </button>
          <label>Target job title (optional)<input disabled={busy} value={jobTitle} maxLength={150}
            placeholder="Use the role from my CV" onChange={e=>setRole(e.target.value)}/></label>
          <label>Company name (optional)<input disabled={busy} value={companyName} maxLength={150}
            placeholder="Company you are applying to" onChange={e=>setCompany(e.target.value)}/></label>
          <small>Your CV will be sent to OpenAI to draft your letter. Review the result before saving.</small>
          {error&&<p role="alert">{error}</p>}
          <button className="ql-submit" type="submit" disabled={!file||busy}>
            {busy?<><Loader2 className="animate-spin" size={18}/>Creating your letter…</>:<>Create cover letter <ArrowRight size={18}/></>}
          </button>
        </form>}
      </div>
    </dialog>
    {auth&&<AuthPopup onClose={()=>setAuth(false)} onSuccess={()=>{setAuth(false);create();}}/>}
  </div>;
}
