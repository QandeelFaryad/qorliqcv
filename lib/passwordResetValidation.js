export function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function getPasswordValidationError(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Use at least 8 characters for your new password.";
  }

  if (
    password.length > 72 ||
    new TextEncoder().encode(password).length > 72
  ) {
    return "Your password must be no more than 72 bytes.";
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Include at least one uppercase letter, one lowercase letter, and one number.";
  }

  return "";
}
