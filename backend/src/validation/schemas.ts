import { z } from "zod";

// No line breaks or hidden characters, or a name could write fake lines into the admins' Telegram.
const typed = (error?: string) => z.string(error ? { error } : undefined)
  .overwrite((s) => s.replace(/[\p{Cf}\p{Co}\p{Cs}]/gu, "").replace(/[\p{Cc}\p{Z}]+/gu, " ").trim());

// Shape only: checkRecipient and makeQuote still decide what is allowed.
export const transferInput = z.object({
  sendUsd: z.coerce.number({ error: "Enter an amount to send." }),
  channel: z.string({ error: "Choose a wallet or bank." }),
  phoneNumber: z.string().optional(),
  accountNumber: z.string().optional(),
  bankName: z.string().optional(),
  recipientName: typed().optional(),
});

export const paymentMethodInput = z.object({
  paymentMethodId: z.string({ error: "Payment method missing." }).min(1, "Payment method missing.").max(200, "Payment method missing."),
});

const adultBy = () => {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - 18);
  return d.toISOString().slice(0, 10);
};
const legalName = typed("Enter your legal name.").min(1, "Enter your legal name.").max(60, "That name is too long.");

// Older apps still send 4 digits.
export const pinInput = z.object({ pin: z.string().regex(/^\d{6}$/, "PINs now have 6 digits. Update the app to choose yours.") });
export const pinCheckInput = z.object({ pin: z.string().regex(/^(\d{4}|\d{6})$/, "Enter your PIN.") });
export const pinLongerInput = pinInput.extend({ old: z.string().regex(/^\d{4}$/, "Enter your 4-digit PIN.") });

export const pinCodeInput = z.object({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code.") });
export const pinResetInput = pinCodeInput.extend(pinInput.shape);

export const profileInput = z.object({
  firstName: legalName,
  lastName: legalName,
  birthDate: z.iso.date("Enter your date of birth.")
    .refine((d) => d >= "1900-01-01", "Check your date of birth.")
    .refine((d) => d <= adultBy(), "You must be 18 or older to send money."),
});

export const kycInput = z.object({
  docType: z.enum(["drivers_license", "passport", "state_id"], { error: "Choose the kind of ID." }),
  idImage: z.string({ error: "Add a photo of your ID." }).min(1, "Add a photo of your ID."),
  selfie: z.string({ error: "Add a photo of your face." }).min(1, "Add a photo of your face."),
});

export const approveIdInput = z.object({ submittedAt: z.iso.datetime("Open the page again, then approve.") });

export const payoutInput = z.object({
  id: z.uuid("Start the payout again."),
  channel: z.enum(["wave", "afrimoney", "qmoney", "yonna", "aps", "bank"], { error: "Choose a wallet or bank." }),
  phoneNumber: z.string().optional(),
  accountNumber: z.string().optional(),
  recipientName: typed().max(100).optional(),
  amountGmd: z.coerce.number({ error: "Enter the amount." }).int("Whole dalasi only.").min(1, "Enter the amount."),
  note: typed().max(200).optional(),
  // Only when a customer paid the admin directly.
  paidBy: z.enum(["zelle", "cash", "other"], { error: "Choose how they paid." }).optional(),
  receivedUsd: z.coerce.number({ error: "Enter the dollars you received." }).min(1, "Enter the dollars you received.").max(100000, "Check the dollars you received.").optional(),
  senderName: typed().max(100).optional(),
  paymentRef: typed().max(80).optional(),
}).refine((v) => !v.paidBy || v.receivedUsd !== undefined, "Enter the dollars you received.")
  .refine((v) => !v.paidBy || !!v.senderName, "Enter the name of the person who paid you.")
  .refine((v) => v.paidBy !== "zelle" || (v.paymentRef ?? "").length >= 4, "Enter the Zelle confirmation number.");

export const referenceInput = z.object({ reference: typed("Enter the receipt number.").min(4, "Enter the receipt number.").max(80) });
export const endSessionInput = z.object({ sessionId: z.string().min(1).max(100).optional() });
export const reasonInput = z.object({ reason: typed("Say why.").min(3, "Say why.").max(200) });

// Same ranges as the Telegram commands.
const within = (name: string, min: number, max: number) => z.coerce.number({ error: `Enter ${name}.` }).min(min, `${name} must be ${min} to ${max}.`).max(max, `${name} must be ${min} to ${max}.`);
export const pricingInput = z.object({
  rate: within("Rate", 1, 500), feePercent: within("Our fee", 0, 10), stripePercent: within("Stripe percent", 0, 10),
  stripeFlat: within("Stripe fixed fee", 0, 5), payoutPercent: within("Waychit percent", 0, 10),
  minUsd: within("Smallest amount", 1, 10000), maxUsd: within("Largest amount", 1, 10000),
  dailyUsd: within("Daily limit", 1, 100000), monthlyUsd: within("Monthly limit", 1, 1000000),
  maxPayoutGmd: within("Largest hand-made payout", 1, 1000000).int("Whole dalasi only."),
  dailyPayoutGmd: within("Hand payouts in 24 hours", 1, 10000000).int("Whole dalasi only."), blockOnDispute: z.boolean({ error: "Choose whether a dispute blocks the customer." }),
  codesPerAddress: within("Codes per email or number", 1, 20).int("Whole numbers only."), codesPerHour: within("Codes in one hour", 10, 100000).int("Whole numbers only."),
  refundsPerDay: within("Refunds per person in a day", 1, 100).int("Whole numbers only."), cardTriesPerDay: within("Cards per person in a day", 1, 100).int("Whole numbers only."),
  holdRisky: z.boolean({ error: "Choose whether risky cards wait for you." }),
}).refine((v) => v.minUsd < v.maxUsd, "The smallest amount must be below the largest.")
  .refine((v) => v.dailyUsd <= v.monthlyUsd, "The daily limit cannot be above the monthly limit.")
  .refine((v) => v.dailyUsd >= v.minUsd, "The daily limit cannot be below the smallest amount.")
  .refine((v) => v.dailyPayoutGmd >= v.maxPayoutGmd, "The 24 hour payout total cannot be below the largest payout.");

// Empty means the same as everyone.
const own = (name: string, max: number) => z.preprocess((v) => (v === "" || v === undefined ? null : v), within(name, 1, max).nullable());
export const customerLimitsInput = z.object({ maxUsd: own("Each send", 10000), dailyUsd: own("Daily limit", 100000), monthlyUsd: own("Monthly limit", 1000000) })
  .refine((v) => v.dailyUsd === null || v.monthlyUsd === null || v.dailyUsd <= v.monthlyUsd, "The daily limit cannot be above the monthly limit.");
