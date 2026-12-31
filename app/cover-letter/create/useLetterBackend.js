"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

export function useLetterBackend({ root, template, data, initialLetter, setValues, formattedNodes, setAuth, setNotice }) {
  const draft = useRef({
    key: initialLetter?.draftKey || "",
    revision: initialLetter?.revision || 0,
    pending: false,
  });
  const [busy, setBusy] = useState("");
  const router = useRouter();
  const [previewUrl, setPreviewUrl] = useState("");

  useLayoutEffect(() => {
    if (!initialLetter) return;
    const editor = root.current.querySelector(".cl-body");
    if (initialLetter.bodyHtml) {
      const source = document.createElement("template");
      source.innerHTML = initialLetter.bodyHtml;
      editor.replaceChildren(...formattedNodes(source.content, true).filter(node => node !== null));
    } else {
      editor.innerText = initialLetter.body || "";
    }
    const formattedBody = formattedNodes(editor);
    setValues(prev => ({ ...prev, formattedBody }));
  }, [initialLetter, root, formattedNodes, setValues]);

  // Consume the generated fields once. The original CV is never placed in storage.
  useLayoutEffect(() => {
    if (initialLetter) return;
    const url = new URL(window.location.href);
    const token = url.searchParams.get("import");
    if (!token || !/^[a-f0-9-]{36}$/i.test(token)) return;
    const key = "qorliq-letter:" + token;
    try {
      const item = JSON.parse(sessionStorage.getItem(key) || "null");
      sessionStorage.removeItem(key);
      if (!item || Date.now()-item.created > 180000 || String(item.templateId)!==String(template?.id))
        throw new Error("Import expired. Please choose your CV again.");
      const fields = {};
      for (const k of ["firstName","lastName","jobTitle","address","phone","email","companyName","hiringManager","body"]) {
        fields[k] = typeof item.draft?.[k] === "string" ? item.draft[k] : "";
      }
      const editor = root.current.querySelector(".cl-body");
      if (!editor || !fields.body.trim()) throw new Error("Please import your CV again.");
      editor.replaceChildren(...fields.body.split(/\n\s*\n/).map(text => {
        const p = document.createElement("p");
        p.textContent = text.trim();
        return p;
      }));
      setValues({...fields, formattedBody:formattedNodes(editor)});
      setNotice("Draft created from your CV. Review it and select Save.");
    } catch(error) {
      setNotice(error.message);
    } finally {
      url.searchParams.delete("import");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }, [initialLetter, root, template?.id, setValues, setNotice, formattedNodes]);

  async function save(action) {
    const state = draft.current;
    if (state.pending) return;
    if (!navigator.onLine) {
      setNotice("You are offline. Reconnect and try saving again.");
      return;
    }
    state.pending = true;
    setBusy(action);
    setNotice("");
    try {
      if (initialLetter && (!state.key || !state.revision)) {
        throw new Error("Please reopen the saved letter before editing.");
      }
      state.key ||= crypto.randomUUID();
      const response = await fetch("/api/cover-letters", {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save", draftKey: state.key, revision: state.revision,
          fields: { ...data, templateId: template.id,
            bodyHtml: root.current.querySelector(".cl-body")?.innerHTML || "" }
        })
      });
      if (response.status === 401) { state.resume = action; setAuth(true); return; }
      const result = await response.json();
      if (!response.ok || !result.saved || !result.id) throw new Error(result.error || "Could not save.");
      state.revision = result.revision;
      const url = "/cover-letter/preview/" + encodeURIComponent(result.id);
      state.redirecting = url;
      setPreviewUrl(url);
      if (navigator.onLine) {
        if (initialLetter) router.replace(url);
        else router.push(url);
      }
    } catch (error) {
      if (state.redirecting) {
        window.location.assign(state.redirecting);
        return;
      }
      const connectionError = !navigator.onLine || error instanceof TypeError ||
        error.name === "TimeoutError" || error.name === "SyntaxError";
      setNotice(connectionError
        ? "Could not confirm the save. Check your internet connection and try again."
        : error.message || "Could not save.");
    } finally {
      if (!state.redirecting) {
        state.pending = false;
        setBusy("");
      }
    }
  }

  async function generate(resuming = false) {
    const state = draft.current;
    if (state.pending) return;
    const editor = root.current?.querySelector(".cl-body");
    if (!editor) return;
    if (!data.jobTitle.trim() || !data.companyName.trim()) {
      setNotice("Enter Job title and Company name first.");
      root.current.querySelector(data.jobTitle.trim() ? '[name="companyName"]' : '[name="jobTitle"]')?.focus();
      return;
    }
    const original = editor.innerHTML;
    if (data.body.trim() && !resuming && !window.confirm("Replace the current letter body with a new AI draft?")) return;
    state.pending = true;
    setBusy("ai");
    setNotice("Generating your cover letter…");
    try {
      const response = await fetch("/api/cover-letters/generate", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({jobTitle:data.jobTitle, companyName:data.companyName, body:data.body})
      });
      if (response.status === 401) {
        state.resume = "ai";
        setNotice("");
        setAuth(true);
        return;
      }
      const result = await response.json().catch(()=>null);
      if (!response.ok || !result?.body?.trim()) throw new Error(result?.error || "No AI response. Please retry.");
      if (!editor.isConnected || editor.innerHTML !== original) throw new Error("Your draft changed. Please generate again.");
      // Treat the model's response as text, never executable HTML.
      const paragraphs = result.body.replaceAll("\r", "").split(/\n\s*\n/).map(text => {
        const p = document.createElement("p");
        p.textContent = text.trim();
        return p;
      });
      editor.replaceChildren(...paragraphs);
      const formattedBody = formattedNodes(editor);
      setValues(prev => ({...prev, body:result.body, formattedBody}));
      setNotice("AI draft ready. Select Save to store it.");
    } catch (error) {
      setNotice(error.message || "Could not generate your letter.");
    } finally {
      state.pending = false;
      setBusy("");
    }
  }

  function afterLogin() {
    setAuth(false);
    const resume = draft.current.resume;
    draft.current.resume = "";
    return resume === "ai" ? generate(true) : save(resume || "save");
  }

  return {save, generate:()=>generate(false), afterLogin, busy, previewUrl};
}
