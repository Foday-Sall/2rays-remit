# Control the rate and fee from Telegram

Only these two settings can change from Telegram: the exchange rate and the fee percent.
Everything else (Stripe and payout costs, limits) stays as it is.

Commands (send them to your bot):

- `/status` shows the live rate, fee and limits
- `/rate 72` sets the rate (1 to 500)
- `/fee 1` sets our fee in percent (0 to 10)
- `/admins`, `/admin add <chat id>`, `/admin remove <chat id>` manage who else can (owner only)

The app reads the rate the next time it refreshes its prices.

## Setup

On the server (Ubuntu), run this once. It installs everything, gets HTTPS and connects your bot:

    curl -fsSL https://raw.githubusercontent.com/Foday-Sall/2rays-remit/main/backend/deploy/setup.sh | sudo bash

Ports 80 and 443 must be open in the server's firewall. Run the same command again to update.
It asks for the bot token on the server itself, so the token never goes into the repo or a chat.
Settings are kept in `/etc/2rays.env`.
