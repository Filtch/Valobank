# VAloBank web app

React + Vite implementation of the VAloBank Figma file (Desktop 1440 / Mobile 390 pages).

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

Demo login: any User ID, password of 6+ characters. Demo PIN: `123456`.
Data lives in the browser's localStorage. Settings > Reset demo data restores the Figma values.

## Quick access

On Welcome or Log in, choose E-Wallet, QRIS, Split Bill or SOS Lock without signing in.
Enter your six-digit PIN at confirmation. A registered account uses its own PIN.
These actions leave you signed out. Payments, QR scanning and requests are local simulations.
Split Bill requests appear separately in History after login and do not debit the account.
After SOS Lock, log in to unlock the account.

## Desktop and mobile

Below 720px wide the app uses the "Mobile – 390" Figma layout (navy app bar, bottom tabs, mobile dashboard).
On a wider screen, the button in the bottom-left corner switches to **Mobile view**: the same app runs in a 390px phone frame (an iframe), and the button switches back to the page you were on.

Mobile-only screens from Figma: `/welcome` (with Help), face login on `/login`, `/pockets`, `/split/:id` (Split bill from a receipt), Share receipt (on any receipt), and "Send again" on Transfer.

## Screens

| Figma section | Route |
|---|---|
| 01 Start & login (login, forgot password, signing in, log out) | `/login`, Settings |
| 02 Home (dashboard, privacy mode, home after transfer, banking services) | `/`, `/services` |
| 03 Transfer (form, insufficient balance, PIN, incorrect PIN, processing, receipt) | `/transfer`, `/receipt/:id`, `/history` |
| 04 Transfer safety (impact, review & PIN, safety hold, canceled) | `/transfer/impact`, `/transfer/review`, `/transfer/hold`, `/transfer/canceled` |
| 05 Top up | `/topup` |
| 06 QR Pay | `/qr` |
| 07 Settings & SOS Lock | `/settings`, `/settings/unlocked` |
| 08 Arisan | `/arisan` |
| 09 Payday Planner | `/payday` |
| 10 Subscriptions | `/bills`, `/bills/:id` |
| 11 Virtual Card | `/card` |
| 12 THR & GIFT | `/thr`, `/thr/gift` |
| 13 Zakat & Giving | `/zakat`, `/zakat?donate`, `/zakat/institutions`, `/zakat/certificate/:id` |
| 14 Simple Mode | `/` when Simple Mode is on |
| 15 Shared Pocket | `/pockets/family` |

`public/login-illustration.svg` is a redraw of the Figma login art. Export the original from Figma and drop it in with the same name to replace it.
