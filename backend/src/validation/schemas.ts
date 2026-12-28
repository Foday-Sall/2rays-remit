import { z } from "zod";

// Shape only: checkRecipient and makeQuote still decide what is allowed.
export const transferInput = z.object({
  sendUsd: z.coerce.number({ error: "Enter an amount to send." }),
  channel: z.string({ error: "Choose a wallet or bank." }),
  phoneNumber: z.string().optional(),
  accountNumber: z.string().optional(),
  bankName: z.string().optional(),
  recipientName: z.string().optional(),
});

export const paymentMethodInput = z.object({
  paymentMethodId: z.string({ error: "Payment method missing." }).min(1, "Payment method missing."),
});

const adultBy = () => {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - 18);
  return d.toISOString().slice(0, 10);
};
const legalName = z.string({ error: "Enter your legal name." }).trim().min(1, "Enter your legal name.").max(60, "That name is too long.");

export const pinInput = z.object({ pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit PIN.") });

export const profileInput = z.object({
  firstName: legalName,
  lastName: legalName,
  birthDate: z.iso.date("Enter your date of birth.")
    .refine((d) => d >= "1900-01-01", "Check your date of birth.")
    .refine((d) => d <= adultBy(), "You must be 18 or older to send money."),
});
