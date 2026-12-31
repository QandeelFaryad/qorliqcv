"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CircleCheck, Download, Ellipsis, FileText, FileType, LayoutGrid, MoveVertical, Minus, Pencil, Plus, Type } from "lucide-react";
import { letterFonts, lineSpacing } from "@/lib/letterFormatting";
import { letterCheckout } from "@/lib/letterPlan";
import HeaderLogo from "@/components/HeaderLogo";
import { COVER_LETTER_TEMPLATES, CoverLetterDocument } from "@/components/cover-letter/CoverLetterDocument";
import { checkLetterDownload, downloadLetter, confirmSavedLetter } from "./downloadLetter";
import { formattedNodes } from "../../create/formattedNodes";

export default function LetterPreview({ id, letter }) {
  const router = useRouter();
  const menu = useRef(null);
  const toggle = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!menu.current?.contains(event.target)) setOpen(false);
    }
    function escape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const { draftKey, revision, ...fields } = letter;
  const savedRevision = useRef(revision);
  const [formatting, setFormatting] = useState({
    templateId: fields.templateId,
    fontFamily: fields.fontFamily || "",
    lineSpacing: fields.lineSpacing,
  });
  const confirmed = useRef(formatting);
  const requested = useRef(formatting);
  const { templateId, fontFamily } = formatting;
  const spacing = formatting.lineSpacing ?? lineSpacing.default;
  const [saving, setSaving] = useState(false);
  const template = COVER_LETTER_TEMPLATES.find(item => item.id === templateId);
  const selection = useRef(null);
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formattedBody, setFormattedBody] = useState(null);

  useLayoutEffect(() => {
    if (!letter.bodyHtml) return;
    // Parse in an inert template and render only the editor's allowed elements.
    const source = document.createElement("template");
    source.innerHTML = letter.bodyHtml;
    setFormattedBody(formattedNodes(source.content));
  }, [letter.bodyHtml]);

  useLayoutEffect(() => {
    selection.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [templateId]);

  // Render immediately. While a write is pending, keep only the latest selection.
  async function changeFormat(patch) {
    if (locked.current === "download") return;
    requested.current = { ...requested.current, ...patch };
    setFormatting(requested.current);
    if (locked.current) return;
    locked.current = "save";
    setError("");
    setSaving(true);
    try {
      while (requested.current !== confirmed.current) {
        const next = requested.current;
        const response = await fetch("/api/cover-letters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            action: "save", draftKey, revision: savedRevision.current,
            fields: { ...fields, ...next },
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.saved) {
          setError(response.status === 409
            ? "This letter has changed. Refresh the page to see the latest version."
            : result.error || "Could not save formatting.");
          break;
        }
        savedRevision.current = result.revision;
        confirmed.current = next;
      }
    } catch {
      setError("Could not confirm the change. Check your connection and refresh the page.");
    } finally {
      requested.current = confirmed.current;
      setFormatting(confirmed.current);
      locked.current = false;
      setSaving(false);
    }
  }

  function adjustSpacing(direction) {
    const current = requested.current.lineSpacing ?? lineSpacing.default;
    const value = Number((current + direction * lineSpacing.step).toFixed(2));
    if (value >= lineSpacing.min && value <= lineSpacing.max) changeFormat({ lineSpacing: value });
  }

  useEffect(() => {
    const retry = () => confirmSavedLetter(id).catch(() => {});
    retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [id]);

  async function download(format) {
    setOpen(false);
    if (locked.current) return;
    locked.current = "download";
    setBusy(true);
    setError("");
    try {
      const access = await checkLetterDownload(id);
      if (!access.paid) {
        router.push(letterCheckout(id, access.order));
        return;
      }
      await downloadLetter(id, access, format, savedRevision.current, async () => {
        const { printSnapshot } = await import("./letterPdf");
        return printSnapshot({ ...fields, ...formatting }, template);
      });
    } catch (error) {
      if (error.name === "AbortError") return;
      setError(error.downloadMessage || "Could not download the latest letter. Check your connection and try again.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  if (!template) return <p role="alert">This cover letter template is unavailable.</p>;
  const data = { ...fields, ...formatting, formattedBody };
  return (
    <section className="cl-create cl-final" aria-label="Cover letter preview">
      <div className="cl-final-bar">
        <HeaderLogo className="cl-final-logo" />
        <h1>Finalize cover letter</h1>
        <span role="status">{saving ? "Saving..." : <><CircleCheck size={17} />Saved</>}</span>
      </div>
      <aside className="cl-final-template" aria-label="Cover letter templates">
        <h2><LayoutGrid size={20} />Templates</h2>
        <div className="cl-final-grid">
          {COVER_LETTER_TEMPLATES.map(item => (
            <button
              type="button"
              key={item.id}
              ref={item.id === templateId ? selection : null}
              aria-pressed={item.id === templateId}
              disabled={saving || busy}
              onClick={() => item.id !== templateId && changeFormat({ templateId: item.id })}
            >
              <div className="cl-thumb" inert aria-hidden="true">
                <CoverLetterDocument template={item} />
              </div>
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      </aside>
      <div className="cl-final-desk" tabIndex={0} aria-label="Saved cover letter">
        <div className="cl-type-controls" role="group" aria-label="Cover letter formatting">
          <label>
            <Type size={18} aria-hidden="true" />
            <select aria-label="Font" value={fontFamily} disabled={busy}
              onChange={event => changeFormat({ fontFamily: event.target.value })}>
              <option value="">Template font</option>
              {Object.keys(letterFonts).map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <div role="group" aria-label="Line spacing">
            <span>Line spacing</span>
            <MoveVertical aria-hidden="true" size={16} />
            <button type="button" aria-label="Decrease line spacing" disabled={busy || spacing <= lineSpacing.min}
              onClick={() => adjustSpacing(-1)}><Minus size={17} /></button>
            <output aria-label="Line spacing value">{spacing.toFixed(2)}</output>
            <button type="button" aria-label="Increase line spacing" disabled={busy || spacing >= lineSpacing.max}
              onClick={() => adjustSpacing(1)}><Plus size={17} /></button>
          </div>
        </div>
        <div className="cl-final-sheet">
          <div className="cl-paper">
            <CoverLetterDocument template={template} data={data} />
          </div>
        </div>
      </div>
      <div className="cl-final-actions">
        {error && <span role="alert">{error}</span>}
        <button type="button" className="cl-final-edit" disabled={busy || saving}
          onClick={() => router.push("/cover-letter/create?edit=" + encodeURIComponent(id))}>
          <Pencil size={17} />Edit
        </button>
        <button type="button" className="cl-final-pdf" disabled={busy || saving} onClick={() => download("pdf")}>
          <Download size={19} />{busy ? "Preparing..." : "Download PDF"}
        </button>
        <div className="cl-final-more" ref={menu}>
          <button type="button" ref={toggle} aria-label="More download options"
            aria-expanded={open} disabled={busy || saving} onClick={() => setOpen(value => !value)}>
            <Ellipsis size={22} />
          </button>
          {open && (
            <div className="cl-final-formats">
              <button type="button" onClick={() => download("docx")}><FileType size={18} />Download Word</button>
              <button type="button" onClick={() => download("txt")}><FileText size={18} />Download Text</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
