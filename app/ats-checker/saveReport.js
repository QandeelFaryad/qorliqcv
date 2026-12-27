import { jsPDF } from "jspdf";

export function saveReport(result) {
  const { total, words, checks, terms } = result;

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const navy = "#07183f";
  const muted = "#52617a";
  const teal = "#007680";
  const cyan = "#00d5df";

  const passed = checks.filter((c) => c.points);

  const fixes = checks
    .filter((c) => !c.points)
    .sort((a, b) => b.max - a.max);

  const date = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  let y = 0;

  /* =========================================
     PDF TEXT HELPER
  ========================================= */

  function text(
    value,
    x,
    positionY,
    size = 10,
    color = navy,
    bold = false,
    align = "left"
  ) {
    pdf.setFont(
      "helvetica",
      bold ? "bold" : "normal"
    );

    pdf.setFontSize(size);
    pdf.setTextColor(color);

    pdf.text(String(value), x, positionY, {
      align,
    });
  }

  /* =========================================
     PDF PROPERTIES
  ========================================= */

  pdf.setProperties({
    title: "QORLIQ CV - ATS Report",
    author: "QORLIQ CV",
    subject: "CV Analysis Report",
    creator: "QORLIQ CV",
  });

  /* =========================================
     HEADER
  ========================================= */

  function header() {
    pdf.setFillColor(navy);
    pdf.rect(0, 0, 210, 39, "F");

    text(
      "QORLIQ CV",
      16,
      12,
      11,
      cyan,
      true
    );

    text(
      "ATS Readiness Report",
      16,
      24,
      20,
      "#ffffff",
      true
    );

    text(
      `${date}  |  ${words} words  |  ${passed.length}/${checks.length} checks passed`,
      16,
      32,
      9,
      "#dce6f3"
    );

    text(
      total,
      193,
      23,
      30,
      cyan,
      true,
      "right"
    );

    text(
      "OUT OF 100",
      193,
      31,
      9,
      "#ffffff",
      true,
      "right"
    );

    y = 51;
  }

  /* =========================================
     AUTOMATIC PAGE BREAK
  ========================================= */

  function checkSpace(height) {
    if (y + height > 277) {
      pdf.addPage();
      header();
    }
  }

  function heading(value, height = 15) {
    checkSpace(height);

    text(value, 16, y, 14, navy, true);

    y += 8;
  }

  function splitText(value, width = 177) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    return pdf.splitTextToSize(
      String(value).replace(/[“”]/g, '"'),
      width
    );
  }

  function paragraph(rows) {
    for (const row of rows) {
      checkSpace(5);

      text(row, 16, y, 10, muted);

      y += 4.8;
    }

    y += 3;
  }

  header();

  /* =========================================
     SCORE BREAKDOWN
  ========================================= */

  const categories = [
    "Contact",
    "Sections",
    "Evidence",
    "Readability",
  ];

  categories.forEach((group, index) => {
    const x = 16 + index * 46;

    const groupChecks = checks.filter(
      (item) => item.group === group
    );

    const points = groupChecks.reduce(
      (sum, item) => sum + item.points,
      0
    );

    const max = groupChecks.reduce(
      (sum, item) => sum + item.max,
      0
    );

    text(group, x, y, 10, muted);

    text(
      `${points} / ${max}`,
      x,
      y + 7,
      13,
      navy,
      true
    );

    pdf.setFillColor("#e2eaf5");

    pdf.roundedRect(
      x,
      y + 10,
      40,
      2,
      1,
      1,
      "F"
    );

    if (points > 0 && max > 0) {
      pdf.setFillColor(teal);

      pdf.rect(
        x,
        y + 10,
        (points / max) * 40,
        2,
        "F"
      );
    }
  });

  y += 24;

  /* =========================================
     IMPROVEMENT SUGGESTIONS
  ========================================= */

  if (fixes.length > 0) {
    heading("Suggested Improvements", 23);

    for (const item of fixes) {
      const rows = splitText(item.tip);

      checkSpace(10 + rows.length * 5);

      text(
        item.label,
        16,
        y,
        11,
        navy,
        true
      );

      text(
        `${item.max} pts`,
        194,
        y,
        10,
        teal,
        true,
        "right"
      );

      y += 5.5;

      paragraph(rows);
    }
  }

  /* =========================================
     PASSED CHECKS
  ========================================= */

  if (passed.length > 0) {
    heading("Passed Checks", 20);

    for (let i = 0; i < passed.length; i += 2) {
      checkSpace(7);

      passed.slice(i, i + 2).forEach((item, index) => {
        text(
          `${item.label} +${item.points}`,
          16 + index * 91,
          y,
          10,
          teal,
          true
        );
      });

      y += 6;
    }

    y += 5;
  }

  /* =========================================
     JOB DESCRIPTION KEYWORDS
  ========================================= */

  if (terms) {
    heading("Job Keywords", 23);

    const keywordGroups = [
      ["Found", terms.found],
      ["Missing", terms.missing],
    ];

    for (const [label, list] of keywordGroups) {
      const rows = splitText(
        `${label}: ${list.join(", ") || "None"}`
      );

      checkSpace(
        Math.min(200, rows.length * 5 + 3)
      );

      paragraph(rows);
    }
  }

  /* =========================================
     FOOTER AND PAGE NUMBER
  ========================================= */

  const pageCount = pdf.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    pdf.setPage(page);

    pdf.setDrawColor("#cbd8e9");
    pdf.line(16, 280, 194, 280);

    text(
      "QORLIQ CV | www.qorliqcv.com",
      16,
      286,
      9,
      navy,
      true
    );

    text(
      "This report is an estimate. Employer ATS systems may vary.",
      16,
      291,
      8,
      muted
    );

    text(
      `Page ${page} of ${pageCount}`,
      194,
      287,
      9,
      navy,
      true,
      "right"
    );
  }

  /* =========================================
     DIRECT PDF DOWNLOAD
  ========================================= */

  pdf.save("QORLIQ-ATS-Report.pdf");
}