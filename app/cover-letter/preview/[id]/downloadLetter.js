import { triggerDownload } from "@/app/cv-builder/success/downloadUtils";

const types = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
};

async function digest(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

function encode(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

const decode = text => Uint8Array.from(atob(text), char => char.charCodeAt(0));
const transfers = new Map();

function remember(id, data) {
  const key = "letter-transfer:" + id;
  if (data) transfers.set(key, data);
  else transfers.delete(key);
  try {
    if (data) sessionStorage.setItem(key, JSON.stringify(data));
    else sessionStorage.removeItem(key);
  } catch { /* Private browsing may only allow in-memory retries. */ }
}

function recall(id) {
  const key = "letter-transfer:" + id;
  try {
    return transfers.get(key) || JSON.parse(sessionStorage.getItem(key));
  } catch {
    return transfers.get(key);
  }
}

async function post(id, payload) {
  const response = await fetch("/api/cover-letters/" + encodeURIComponent(id) + "/download", {
    method: "POST", headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(65000), body: JSON.stringify(payload),
    keepalive: payload.action === "complete",
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw Object.assign(new Error(), { downloadMessage: result?.error, code: result?.code, status: response.status });
  }
  return response;
}

export async function confirmSavedLetter(id) {
  const receipt = recall(id);
  if (!receipt?.proof) return;
  try {
    const response = await post(id, receipt);
    if (!(await response.json()).success) throw new Error("Confirmation failed");
  } catch (error) {
    // A receipt for a superseded order must not block the next payment check.
    // Network failures keep the receipt queued for a later retry.
    if (error.code !== "TRANSFER_INACTIVE") throw error;
  }
  if (recall(id)?.deliveryId === receipt.deliveryId) remember(id, null);
}

export async function checkLetterDownload(id) {
  await confirmSavedLetter(id);
  const response = await fetch("/api/cover-letters/" + encodeURIComponent(id) + "/payment", {
    method: "POST", headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30000), body: JSON.stringify({ action: "check" }),
  });
  const access = await response.json();
  if (!response.ok || !access.success) {
    throw Object.assign(new Error(), { downloadMessage: access.error || "Could not verify your payment." });
  }
  if (access.paid && access.downloadUsed !== 0)
    throw Object.assign(new Error(), { downloadMessage: "This payment has already been used." });
  return access;
}

export async function downloadLetter(id, access, format, revision, snapshot) {
  const { order, pendingFormat } = access;
  const filename = "Cover-letter." + format;
  const cached = recall(id);
  if (pendingFormat && (pendingFormat !== format || cached?.order !== order || !cached?.bytes)) {
    throw Object.assign(new Error(), {
      downloadMessage: "Finish the " + pendingFormat.toUpperCase() + " download in the original tab.",
    });
  }

  // Ask before requesting a file so cancelling the native picker costs nothing.
  let handle;
  if (window.showSaveFilePicker && navigator.userActivation?.isActive) {
    try {
      handle = await window.showSaveFilePicker({
        suggestedName: filename, types: [{ accept: { [types[format]]: ["." + format] } }],
      });
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
    }
  }

  const deliveryId = pendingFormat ? cached.deliveryId : crypto.randomUUID();
  const transfer = { order, deliveryId };
  let bytes;
  if (pendingFormat) {
    bytes = decode(cached.bytes);
  } else {
    const payload = { ...transfer, format, revision };
    if (format === "pdf") payload.snapshot = await snapshot();
    try {
      const response = await post(id, payload);
      bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length <= 28 || bytes.length >= 1000028) throw new Error("Invalid file");
      // Only the sealed file is retained for retries. Never persist the key.
      remember(id, { ...transfer, bytes: encode(bytes) });
    } catch (error) {
      if (!error.status) await post(id, { ...transfer, action: "cancel" }).catch(() => {});
      throw error;
    }
  }

  const response = await post(id, { ...transfer, action: "unlock", digest: await digest(bytes) });
  const { key } = await response.json();
  const secret = await crypto.subtle.importKey("raw", decode(key), "AES-GCM", false, ["decrypt"]);
  const file = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.subarray(0, 12) }, secret, bytes.subarray(12)
  );
  const proof = await digest(file);
  const blob = new Blob([file], { type: types[format] });
  if (handle) {
    const stream = await handle.createWritable();
    try {
      await stream.write(blob);
      await stream.close();
      const saved = await handle.getFile();
      if (saved.size !== file.byteLength || await digest(await saved.arrayBuffer()) !== proof)
        throw new Error("Saved file verification failed");
    } catch (error) {
      await stream.abort().catch(() => {});
      throw error;
    }
  } else {
    // Standard browser downloads expose full byte receipt and handoff, not disk completion.
    triggerDownload(blob, filename);
  }
  remember(id, { ...transfer, action: "complete", proof });
  try {
    await confirmSavedLetter(id);
  } catch {
    throw Object.assign(new Error(), {
      downloadMessage: "File received. Reconnect to confirm this download.",
    });
  }
}
