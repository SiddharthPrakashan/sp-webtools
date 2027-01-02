/** Valid country calling code: 1 to 3 digits, not starting with 0. */
export const isCountryCode = (value: string) => /^[1-9]\d{0,2}$/.test(value);

/**
 * Converts user input to international format ("+919876543210"), adding the
 * default country code when there is none. Returns null if it isn't a phone
 * number.
 */
export function normalizePhone(
  input: string,
  countryCode: string,
): string | null {
  let value = input.trim();
  // A full number pasted after the prefilled code: "+91 +91 98765 43210".
  const lastPlus = value.lastIndexOf("+");
  if (lastPlus > 0 && /^[+\d\s]*$/.test(value.slice(0, lastPlus))) {
    value = value.slice(lastPlus);
  }
  // Also rejects numbers a spreadsheet has mangled, such as "9.19877E+11".
  if (!/^\+?[\d\s().\-/\u00a0\u2010-\u2015]+$/.test(value)) return null;

  let digits = value.replace(/\D/g, "");
  let international = value.startsWith("+");
  if (!international && digits.startsWith("00")) {
    digits = digits.slice(2);
    international = true;
  }
  // Spreadsheets drop the "+". National numbers are shorter than 12 digits
  // (11 with the code for one-digit codes such as +1).
  if (
    !international &&
    !digits.startsWith("0") &&
    (digits.length >= 12 ||
      (countryCode.length === 1 &&
        digits.length === 11 &&
        digits.startsWith(countryCode)))
  ) {
    international = true;
  }

  // Drop the leading 0 used for domestic calls. Italy (39) keeps it.
  const stripTrunk = (national: string) =>
    countryCode === "39" ? national : national.replace(/^0+/, "");

  if (!international) {
    digits = countryCode + stripTrunk(digits);
  } else if (digits.startsWith(countryCode)) {
    digits = countryCode + stripTrunk(digits.slice(countryCode.length));
  }

  // E.164 allows up to 15 digits.
  return /^[1-9]\d{6,14}$/.test(digits) ? `+${digits}` : null;
}

/** Groups a stored number for display. */
export function formatPhone(phone: string, countryCode: string): string {
  const indian = /^\+91(\d{5})(\d{5})$/.exec(phone);
  if (indian) return `+91 ${indian[1]} ${indian[2]}`;
  const prefix = `+${countryCode}`;
  return phone.startsWith(prefix)
    ? `${prefix} ${phone.slice(prefix.length)}`
    : phone;
}

export const callUrl = (phone: string) => `tel:${phone}`;
export const smsUrl = (phone: string) => `sms:${phone}`;
export const whatsAppUrl = (phone: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}`;
