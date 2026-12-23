import { BadRequest } from "../errors.ts";

const WALLETS = ["wave", "afrimoney", "qmoney", "yonna", "aps"];

// Checks where the money goes. Returns true for a bank account, false for a mobile wallet.
export function checkRecipient(b: any) {
  const bank = b.channel === "bank";
  if (!bank && !WALLETS.includes(b.channel)) throw new BadRequest("Choose a wallet or bank.");
  if (bank && !/^\d{6,20}$/.test(b.accountNumber ?? "")) throw new BadRequest("Enter a valid account number.");
  if (!bank && !/^\+220(\d{7}|\d{9})$/.test(b.phoneNumber ?? "")) throw new BadRequest("Enter a Gambian number: +220 and 7 or 9 digits.");
  return bank;
}
