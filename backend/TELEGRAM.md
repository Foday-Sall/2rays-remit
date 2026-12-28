# Control prices from Telegram, and hear about every payment

Commands (send them to your bot):

- `/status` shows the live rate, fees, limits and an example price
- `/rate 72` sets the rate (1 to 500)
- `/fee 1` sets our fee in percent (0 to 10)
- `/stripe 2.9 0.30` sets what Stripe charges us: percent, then dollars
- `/payout 1.6` sets what Waychit charges us, in percent
- `/limits 5 1000` sets the smallest and largest amount, in dollars
- `/admins`, `/admin add <chat id>`, `/admin remove <chat id>` manage who else can (owner only)

The owner and every admin get a message when a payment is received, delivered, refunded, or stuck
(for example when the Waychit balance is empty). Full phone and account numbers are never sent.

The app reads the rate the next time it refreshes its prices.

## Setup

On the server (Ubuntu), run this once. It installs everything, gets HTTPS and connects your bot:

    curl -fsSL https://raw.githubusercontent.com/Foday-Sall/2rays-remit/main/backend/deploy/setup.sh | sudo bash

Ports 80 and 443 must be open in the server's firewall. Run the same command again to update.
It asks for the bot token on the server itself, so the token never goes into the repo or a chat.
Settings are kept in `/etc/2rays.env`.
