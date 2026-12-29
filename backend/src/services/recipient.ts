import { BadRequest } from "../errors.ts";

const WALLETS = ["wave", "afrimoney", "qmoney", "yonna", "aps"];
const BANKS = ["Ecobank Gambia", "Orabank", "Access Bank", "Megabank"];
// 9-digit numbers only: 83 QCell, 87 Africell. Gamcel (89) has not moved to 9 digits yet; add it here and in the app's phone.js when it does.
const PHONE = /^\+220(83|87)\d{7}$/;

// Checks where the money goes. Returns true for a bank account, false for a mobile wallet.
export function checkRecipient(b: any) {
  const bank = b.channel === "bank";
  if (!bank && !WALLETS.includes(b.channel)) throw new BadRequest("Choose a wallet or bank.");
  if (bank && !/^\d{6,20}$/.test(b.accountNumber ?? "")) throw new BadRequest("Enter a valid account number.");
  if (bank && b.bankName && !BANKS.includes(b.bankName)) throw new BadRequest("Choose a bank.");
  if (!bank && !PHONE.test(b.phoneNumber ?? "")) throw new BadRequest("Enter a 9-digit Gambian number that starts with 83 or 87.");
  return bank;
}
