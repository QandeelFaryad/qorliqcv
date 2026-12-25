import { sleep } from "workflow";

// ==========================================
// AUTOMATIC CV REMINDER WORKFLOW
// ==========================================

export async function cvReminderWorkflow(
  cvId,
  reminderTime
) {
  "use workflow";

  // Wait until reminder time

  await sleep(new Date(reminderTime));

  // Check CV download status

  const result = await deliverReminder(cvId);

  return result;
}

// ==========================================
// CHECK DATABASE AND SEND EMAIL
// ==========================================

async function deliverReminder(cvId) {
  "use step";

  const { connectDB } = await import(
    "@/lib/mongodb"
  );

  const { default: CV } = await import(
    "@/models/CV"
  );

  const { default: User } = await import(
    "@/models/User"
  );

  const { sendCVReminderEmail } = await import(
    "@/lib/cvReminderEmail"
  );

  await connectDB();

  // ==========================================
  // CHECK CV
  // ==========================================

  const cv = await CV.findOne({
    _id: cvId,

    isdownload: false,

    reminderSentAt: null,

    reminderAt: {
      $lte: new Date(),
    },

    expiresAt: {
      $gt: new Date(),
    },
  })
    .select("_id user expiresAt")
    .lean();

  // Downloaded, expired or deleted CV

  if (!cv?.user) {
    console.log(
      "CV reminder skipped:",
      cvId
    );

    return {
      success: true,
      status: "skipped",
    };
  }

  // ==========================================
  // GET REGISTERED USER EMAIL
  // ==========================================

  const user = await User.findById(
    cv.user
  )
    .select("email")
    .lean();

  if (!user?.email) {
    return {
      success: false,
      status: "user-not-found",
    };
  }

  // ==========================================
  // FINAL DOWNLOAD CHECK
  // ==========================================

  const stillUndownloaded = await CV.exists({
    _id: cvId,

    user: cv.user,

    isdownload: false,

    reminderSentAt: null,

    reminderAt: {
      $lte: new Date(),
    },

    expiresAt: {
      $gt: new Date(),
    },
  });

  if (!stillUndownloaded) {
    return {
      success: true,
      status: "skipped",
    };
  }

  // ==========================================
  // SEND REMINDER EMAIL
  // ==========================================

  await sendCVReminderEmail({
    email: user.email,

    cvId: cv._id.toString(),

    expiresAt: cv.expiresAt,
  });

  // ==========================================
  // MARK EMAIL AS SENT
  // ==========================================

  await CV.updateOne(
    {
      _id: cvId,
      reminderSentAt: null,
    },

    {
      $set: {
        reminderSentAt: new Date(),
      },

      $unset: {
        reminderAt: 1,
      },
    },

    {
      timestamps: false,
    }
  );

  console.log(
    "CV reminder email accepted:",
    cvId
  );

  return {
    success: true,
    status: "sent",
  };
}