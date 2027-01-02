import {
  sendInvoice,
  checkAccess,
  sendBillingNotice,
} from "@/lib/billingMail";

export async function noticeStep(notice) {
  "use step";
  await sendBillingNotice(notice);
}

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
