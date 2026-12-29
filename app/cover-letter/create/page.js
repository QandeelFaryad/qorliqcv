"use client";

import { Suspense, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bold, Italic, Underline, Strikethrough, Link2, ListOrdered, List,
  Undo2, Redo2, LayoutGrid, Sparkles, X, Check,
} from "lucide-react";
import { COVER_LETTER_TEMPLATES, CoverLetterDocument } from "@/components/cover-letter/CoverLetterDocument";
import { useLetterBackend } from "./useLetterBackend";
import AuthPopup from "./AuthPopup";

import "./cover-letter-create.css";

const contact = [
  ["firstName", "First name", "Riley", "given-name"],
  ["lastName", "Last name", "Taylor", "family-name"],
  ["jobTitle", "Job title", "Accountant", "organization-title"],
  ["address", "Address", "45 Baker St, London, UK", "street-address"],
  ["phone", "Phone", "Phone number", "tel"],
  ["email", "Email", "e.g. mail@example.com", "email"],
];
const employer = [
  ["companyName", "Company name", "ACME Consulting"],
  ["hiringManager", "Hiring manager", "John Doe"],
];
const tools = [
  ["bold", "Bold", Bold], ["italic", "Italic", Italic],
  ["underline", "Underline", Underline], ["strikeThrough", "Strikethrough", Strikethrough],
  ["createLink", "Add link", Link2], ["insertOrderedList", "Numbered list", ListOrdered],
  ["insertUnorderedList", "Bullet list", List], ["undo", "Undo", Undo2], ["redo", "Redo", Redo2],
];

function Fields({ title, fields, values, update }) {
  return <section>
    <h2>{title}</h2>
    <div className="cl-fields">
      {fields.map(([key, label, placeholder, autocomplete]) => (
        <label key={key}>{label}
          <input name={key} placeholder={placeholder} value={values[key] || ""}
            autoComplete={autocomplete || "off"}
            type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
            onChange={e => update(key, e.target.value)} />
        </label>
      ))}
    </div>
  </section>;
}

// Build safe React elements from editor formatting. Never insert raw user HTML.
function formattedNodes(parent) {
  return Array.from(parent.childNodes, (node, key) => {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1) return null;
    const children = formattedNodes(node);
    const tag = node.localName;
    if (tag === "br") return <br key={key}/>;
    if (tag === "a" && /^https?:$/.test(node.protocol)) {
      return <a key={key} href={node.href} target="_blank" rel="noopener noreferrer">{children}</a>;
    }
    const Tag = ["b","i","strong","em","u","strike","s","ul","ol","li","p","div"].includes(tag) ? tag : "span";
    return <Tag key={key}>{children}</Tag>;
  });
}

function LetterBody({ update, generate, busy }) {
  const editor = useRef(null);
  const selection = useRef(null);
  function remember() {
    const sel = window.getSelection();
    if (sel?.rangeCount && editor.current.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      selection.current = sel.getRangeAt(0).cloneRange();
    }
  }
  function format(cmd) {
    let url;
    if (cmd === "createLink") {
      const input = window.prompt("Enter a web address", "https://");
      if (!input) return;
      try {
        const parsed = new URL(input);
        if (!["https:", "http:"].includes(parsed.protocol)) return;
        url = parsed.href;
      } catch { return; }
    }
    editor.current.focus({preventScroll:true});
    const sel = window.getSelection();
    if (sel && selection.current && editor.current.contains(selection.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(selection.current);
    }
    document.execCommand(cmd, false, url);
    remember();
    update("body", editor.current.innerText, formattedNodes(editor.current));
  }
  return <section>
    <h2 id="cl-body-title">Letter body</h2>
    <div className="cl-editor">
      <div className="cl-tools">
        <div role="group" aria-label="Letter formatting">
          {tools.map(([cmd, label, Icon]) => (
            <button key={cmd} type="button" title={label} aria-label={label}
              onMouseDown={e => e.preventDefault()} onClick={() => format(cmd)}>
              <Icon size={18} strokeWidth={1.7}/>
            </button>
          ))}
        </div>
        <button type="button" className="cl-ai" disabled={Boolean(busy)} aria-busy={busy==="ai"}
          onClick={generate} style={{background:"var(--brand)",color:"var(--on-brand)",cursor:busy?"wait":"pointer"}}>
          <Sparkles size={16}/>{busy==="ai" ? "Writing…" : "Generate with AI"}
        </button>
        
      </div>
      <div className="cl-body" ref={editor} role="textbox" aria-multiline="true"
        aria-labelledby="cl-body-title" contentEditable suppressContentEditableWarning
        onMouseUp={remember} onKeyUp={remember} onBlur={remember}
        onInput={e => {remember(); update("body", e.currentTarget.innerText, formattedNodes(e.currentTarget));}}
        onDrop={e => e.preventDefault()}
        onPaste={e => {e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));}}
        data-placeholder="Introduce yourself, highlight your strengths, and explain why you're a great fit for the job." />
    </div>
  </section>;
}

function CreateLetter() {
  const query = useSearchParams();
  const root = useRef(null);
  const picker = useRef(null);
  const [auth, setAuth] = useState(false);

  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState("edit");
  const [values, setValues] = useState({});
  const id = query.get("template");
  const template = COVER_LETTER_TEMPLATES.find(item => String(item.id) === id) || COVER_LETTER_TEMPLATES[0];
  const [date, setDate] = useState("");
  useLayoutEffect(() => {
    setDate(new Intl.DateTimeFormat("en-GB", {day:"numeric",month:"long",year:"numeric"}).format(new Date()));
  }, []);
  const data = {
    ...Object.fromEntries([...contact,...employer].map(([key]) => [key, values[key] || ""])),
    date, body:values.body || "",
  };

  const {save,generate,afterLogin,busy,saved,dirty}=useLetterBackend({
    root,template,data,values,setValues,formattedNodes,setAuth,setNotice
  });
  const update = (key,value,formattedBody) => {
    dirty();
    setNotice("");
    setValues(prev => ({...prev,[key]:value,...(key==="body"?{formattedBody}:{})}));
  };

  useLayoutEffect(() => {
    const el = root.current;
    const viewport = window.visualViewport;
    let frame;
    function measure() {
      if (viewport && viewport.scale > 1.01) return;
      const top = Math.max(0, el.getBoundingClientRect().top);
      const available = viewport?.height || window.innerHeight;
      const height = Math.floor(available - Math.max(0, top - (viewport?.offsetTop || 0)));
      if (height > 0) el.style.setProperty("--cl-h", height + "px");
    }
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); }
    const saved = [document.documentElement, document.body].map(node => {
      const previous = node.style.overflow;
      node.style.overflow = "hidden";
      return () => {node.style.overflow = previous;};
    });
    window.scrollTo({top:0,behavior:"instant"});
    measure();
    window.addEventListener("resize", schedule);

    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    const observer = new ResizeObserver(schedule);
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      for (let before=node.previousElementSibling;before;before=before.previousElementSibling) {
        observer.observe(before);
      }
    }
    return () => {
      observer.disconnect();
      saved.forEach(restore => restore());
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);

      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
    };
  }, []);

  function choose(item) {
    const url = new URL(window.location.href);
    url.searchParams.set("template", item.id);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    picker.current.close();
  }

  return <main className="cl-create" data-mode={mode} ref={root}>
    <nav className="cl-switch" aria-label="Cover letter view">
      {["edit","preview"].map(view => <button key={view} type="button" aria-pressed={mode === view}
        onClick={() => setMode(view)}>{view === "edit" ? "Edit" : "Preview"}</button>)}
    </nav>
    <div className="cl-form" inert={Boolean(busy)}>
      <Fields title="Contact information" fields={contact} values={values} update={update}/>
      <Fields title="Employer details" fields={employer} values={values} update={update}/>
      <LetterBody update={update} generate={generate} busy={busy}/>
    </div>
    <aside className="cl-preview" aria-label="Selected cover letter">
      <div className="cl-preview-inner">
        <button type="button" className="cl-change" disabled={Boolean(busy)} onClick={() => picker.current.showModal()}>
          <LayoutGrid size={16}/>Change Template
        </button>
        {template ? <div className="cl-paper" aria-label={template.name}>
          <CoverLetterDocument key={template.id} template={template} data={{...data, formattedBody:values.formattedBody}} />
        </div> : <p>No cover letter templates available.</p>}
      </div>
    </aside>
    {auth && <AuthPopup onClose={() => setAuth(false)} onSuccess={afterLogin}/>}
    <div className="cl-footer">
      {(notice||saved) && <span role="status">{notice||saved}</span>}
      <button type="button" onClick={save} disabled={Boolean(busy)}>{busy==="save" ? "Saving…" : "Save"}</button>
    </div>
    <dialog className="cl-dialog" ref={picker} aria-labelledby="cl-dialog-title">
      <header><h2 id="cl-dialog-title">Change template</h2>
        <button type="button" aria-label="Close" onClick={() => picker.current.close()}><X size={21}/></button>
      </header>
      <div className="cl-options">
        {COVER_LETTER_TEMPLATES.map(item => (
          <button type="button" key={item.id} aria-pressed={item.id === template?.id}
            aria-label={item.name} onClick={() => choose(item)}>
            <div className="cl-thumb" aria-hidden="true" inert>
              <CoverLetterDocument template={item}/>
            </div>
            <span>{item.name}{item.id === template?.id && <Check size={18}/>}</span>
          </button>
        ))}
      </div>
    </dialog>
  </main>;
}

export default function CoverLetterCreatePage() {
  return <Suspense fallback={<div role="status">Loading cover letter…</div>}><CreateLetter/></Suspense>;
}
