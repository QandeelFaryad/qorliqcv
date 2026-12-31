// Only visual layout properties may cross the print boundary. No URLs or scripts.
export const printStyles = [
  "display", "width", "margin", "padding", "box-sizing", "border-top",
  "border-left", "border-right", "border-bottom", "border-radius",
  "background-color", "color", "font-family", "font-size", "font-weight",
  "font-style", "line-height", "text-align", "letter-spacing", "text-transform",
  "text-decoration-line", "white-space", "overflow-wrap", "word-break",
  "list-style-type", "flex-direction", "flex-shrink", "align-items",
  "justify-content", "grid-template-columns", "gap", "height",
];
