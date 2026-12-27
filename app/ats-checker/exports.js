const key = "qorliq.export.v1";
async function digest(blob) {
  const bytes = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
function recent() {
  return JSON.parse(localStorage.getItem(key) || "[]").filter(
    (row) => row.until > Date.now(),
  );
}
export async function rememberExport(blob) {
  try {
    const id = await digest(blob);
    localStorage.setItem(
      key,
      JSON.stringify(
        [
          { id, until: Date.now() + 30 * 86400000 },
          ...recent().filter((row) => row.id !== id),
        ].slice(0, 50),
      ),
    );
    return true;
  } catch {
    return false;
  }
}
export async function recognised(blob) {
  try {
    const id = await digest(blob);
    return recent().some((row) => row.id === id);
  } catch {
    return false;
  }
}
