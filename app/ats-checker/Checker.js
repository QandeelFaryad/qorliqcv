"use client";
import { useState, useRef } from "react";
import {
  ArrowRight,
  FileUp,
  FileText,
  LockKeyhole,
  CheckCircle2,
  CircleAlert,
  ScanText,
Download,
  RotateCcw,
  X,
} from "lucide-react";
import { readCV } from "./read";
import { recognised } from "./exports";
import { score, matchTerms } from "./score.mjs";
import s from "./style.module.css";
const sample = [
  ["Contact", 15, 15],
  ["Sections", 30, 35],
  ["Evidence", 25, 35],
  ["Readability", 15, 15],
];
function Overview({ result }) {
  const total = result?.total ?? 85;
  const rows = result
    ? sample.map(([label]) => {
        const checks = result.checks.filter((c) => c.group === label);
        return [
          label,
          ...["points", "max"].map((k) => checks.reduce((a, c) => a + c[k], 0)),
        ];
      })
    : sample;
  return (
    <aside className={s.panel}>
      <div className={s.line}>
        <b>{result ? "Your ATS estimate" : "Report preview"}</b>
        <small>{result ? "12 CHECKS" : "EXAMPLE"}</small>
      </div>
      <div className={s.ring} style={{ "--amount": total + "%" }}>
        <div>
          <strong>{total}</strong>out of 100
        </div>
      </div>
      {rows.map(([label, n, max]) => (
        <div className={s.row} key={label}>
          <div className={s.line}>
            {label}
            <span>
              {n} / {max}
            </span>
          </div>
          <div className={s.bar}>
            <div style={{ width: (n / max) * 100 + "%" }} />
          </div>
        </div>
      ))}
      <p>
        {result
          ? "Each point comes from the checks listed in your report."
          : "Your report will show where you lost points and how to improve."}
      </p>
    </aside>
  );
}
export default function Checker() {
  const [paste, setPaste] = useState(false),
    [file, setFile] = useState(null),
    [raw, setRaw] = useState(""),
    [job, setJob] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null),
    [drag, setDrag] = useState(false);
  const head = useRef(null);
  const [saving, setSaving] = useState(false);

async function handleSavePDF() {
  if (!result || saving) return;

  try {
    setSaving(true);

    const { saveReport } = await import("./saveReport");

    saveReport(result);

  } catch (error) {
    console.error("PDF download failed:", error);

    alert("Unable to download PDF. Please try again.");
  } finally {
    setSaving(false);
  }
}
  function select(files) {
    setDrag(false);
    setError("");
    setFile(null);
    if (files.length !== 1) return setError("Choose one CV at a time.");
    const f = files[0];
    if (!/\.(pdf|docx)$/i.test(f.name) || !f.size || f.size > 5242880)
      return setError("Choose a non-empty PDF or DOCX up to 5 MB.");
    setFile(f);
  }
  function change(r) {
    setResult(r);
    requestAnimationFrame(() => head.current?.focus());
  }
  async function analyse() {
    setBusy(true);
    setError("");
    try {
      const text = paste ? raw : await readCV(file);
      const report = score(text);
      change({
        ...report,
        text,
        name: paste ? "Pasted CV" : file.name,
        known: !paste && (await recognised(file)),
        terms: job.trim() ? matchTerms(text, job) : null,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const fixes = result?.checks.filter((c) => !c.points);
  return (
    <main className={s.wrap}>
      <header>
        <div className={s.brand}>
          <ScanText size={19} /> QORLIQ CV
        </div>
        <h1 tabIndex={-1} ref={head}>
          {result ? "Your CV report" : "ATS CV checker"}
        </h1>
        <p>
          {result
            ? result.name + " · " + result.words + " words"
            : "See what a hiring system can read and where your CV could improve."}
        </p>
      </header>
      <div className={s.grid}>
        {!result ? (
          <section className={s.card}>
            <h2>Check your CV</h2>
            <fieldset disabled={busy}>
              <div className={s.tabs}>
                {["Upload file", "Paste text"].map((t, i) => (
                  <button
                    key={t}
                    aria-pressed={paste === !!i}
                    onClick={() => {
                      setPaste(!!i);
                      setError("");
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {paste ? (
                <textarea
                  aria-label="CV text"
                  className={s.large}
                  maxLength={60000}
                  value={raw}
                  placeholder="Paste your English CV here, keeping section headings on separate lines."
                  onChange={(e) => setRaw(e.target.value)}
                />
              ) : (
                <>
                  <label
                    className={s.drop}
                    data-drag={drag}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDrag(true);
                    }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!busy) select(e.dataTransfer.files);
                    }}
                  >
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      aria-label="Choose CV"
                      onChange={(e) => {
                        if (e.target.files.length) select(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    {file ? <FileText /> : <FileUp />}
                    <b>{file ? file.name : "Drop your CV here or browse"}</b>
                    <span>
                      {file
                        ? (file.size / 1024).toFixed(1) +
                          " KB · Click to replace"
                        : "English PDF or DOCX · Up to 5 MB"}
                    </span>
                  </label>
                  {file && (
                    <button className={s.link} onClick={() => setFile(null)}>
                      <X size={16} />
                      Remove file
                    </button>
                  )}
                </>
              )}
              <label className={s.label}>
                Job description <span>Optional</span>
                <textarea
                  maxLength={15000}
                  value={job}
                  onChange={(e) => setJob(e.target.value)}
                  placeholder="Paste the job description to compare keywords."
                />
              </label>
              {error && (
                <p role="alert" className={s.error}>
                  {error}
                </p>
              )}
              <button
                className={s.primary}
                onClick={analyse}
                disabled={busy || !(paste ? raw.trim() : file)}
              >
                {busy ? "Reading CV…" : "Check my CV"}
                <ArrowRight size={19} />
              </button>
            </fieldset>
            <div className={s.note}>
              <LockKeyhole size={15} />
              Your CV stays in this browser.
            </div>
          </section>
        ) : (
          <section className={s.card}>
            {result.known && (
              <div className={s.badge}>
                Matches a QORLIQ export on this browser
              </div>
            )}
            <h2>
              {fixes.length
                ? fixes.length +
                  " suggested " +
                  (fixes.length === 1 ? "change" : "changes")
                : "All 12 checks passed"}
            </h2>
            {fixes.length === 0 && (
              <p>
                Review your job fit and confirm every detail before applying.
              </p>
            )}
            {[...fixes]
              .sort((a, b) => b.max - a.max)
              .map((c) => (
                <div className={s.item} key={c.label}>
                  <CircleAlert />
                  <div>
                    <b>
                      {c.label} · {c.max} pts
                    </b>
                    <p>{c.tip}</p>
                  </div>
                </div>
              ))}
            <details>
              <summary>Passed checks ({12 - fixes.length})</summary>
              {result.checks
                .filter((c) => c.points)
                .map((c) => (
                  <div key={c.label} className={s.ok}>
                    <CheckCircle2 size={16} />
                    {c.label} · {c.points} pts
                  </div>
                ))}
            </details>
            {result.terms && (
              <div className={s.terms}>
                <h3>Job keywords</h3>
                <p>
                  Up to 20 frequent terms, matched literally. Only add skills
                  you have. This comparison is separate from your score.
                </p>
                <b>Found</b>
                <p>{result.terms.found.join(", ") || "None"}</p>
                <b>Missing</b>
                <p>{result.terms.missing.join(", ") || "None"}</p>
              </div>
            )}
            <details className={s.extracted}>
              <summary>Review extracted text</summary>
              <pre>{result.text}</pre>
            </details>
            <a
              href={
                process.env.NEXT_PUBLIC_QORLIQ_BUILDER_URL ||
                "https://qorliqcv.com/cv-builder"
              }
              className={s.primary}
            >
              {result.known
                ? "Open QORLIQ CV Builder"
                : "Build a new CV with QORLIQ"}
              <ArrowRight size={18} />
            </a>
            <p className={s.note}>
              The builder opens without transferring your CV.
            </p>
            <div className={s.actions}>
              <button
                onClick={() => {
                  change(null);
                  setError("");
                }}
              >
                <RotateCcw size={16} />
                Check again
              </button>
              <button
  type="button"
  onClick={handleSavePDF}
  disabled={saving}
  className={s.save}
>
  <Download size={16} />

  {saving ? "Saving..." : "Save PDF"}
</button>
              <button
                onClick={() => {
                  setFile(null);
                  setRaw("");
                  setJob("");
                  change(null);
                }}
              >
                Clear all
              </button>
            </div>
          </section>
        )}
        {!error && <Overview result={result} />}
      </div>
      <footer>
        QORLIQ estimates English CV readiness using text patterns. File origin
        does not affect points. Employer systems vary. Scanned images require
        text recognition first.
      </footer>
    </main>
  );
}
