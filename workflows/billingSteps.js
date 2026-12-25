import {
  sendInvoice,
  checkAccess,
} from "@/lib/billingMail";

// ==========================================
// INVOICE EMAIL
// ==========================================

export async function invoiceStep(
  kind,
  id
) {
  "use step";

  await sendInvoice(kind, id);
}

// ==========================================
// REMINDER EMAIL
// ==========================================

export async function reminderStep(
  userId,
  id,
  end
) {
  "use step";

  await checkAccess(
    userId,
    id,
    end,
    false,
    true
  );
}

// ==========================================
// EXPIRY RESET
// ==========================================

export async function expiryStep(
  userId,
  id,
  end,
  oneTime
) {
  "use step";

  await checkAccess(
    userId,
    id,
    end,
    oneTime,
    false
  );
}