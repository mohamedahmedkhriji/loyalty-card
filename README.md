# Loyalty card for restaurants

First version. Customers get a stamp card in the browser, staff scan it, and once a week the owner answers "OUI" to bring back lost regulars.

## Start it on Windows

Double-click `start.cmd`. The first time, it installs what is needed, creates your private `.env` file, adds a demo restaurant and shows the logins **once**. Write them down.

By hand (needs Node.js 22.13 or newer):

```
npm install
npm run setup     creates .env and your admin password
npm run demo      adds an example restaurant with invented customers
npm start
```

| Page | Address | Who |
| --- | --- | --- |
| Home page | `/` | Restaurant owners who discover you |
| Customer card | `/r/restaurant-grill` | Customers, from the counter QR code |
| Till | `/staff/restaurant-grill` | Employees, name and 6-digit code |
| Owner | `/owner` | Restaurant owner |
| Super admin | `/admin` | You: what needs attention, restaurants, payments, weekly messages |

## Lost your logins?

Double-click `new-logins.cmd`, then restart the site. It makes new passwords for the admin page and the demo restaurant only.

## Test with your phone on the same Wi-Fi

Double-click `start-phone.cmd`. A page opens on the PC with a QR code to scan with the phone. The phone is the customer; the PC is the till (with its webcam), the owner page and the admin page. If Windows asks, allow Node.js on private networks only.

Use this at home, not on public Wi-Fi: the connection is not encrypted. The admin page cannot be opened from the phone in this mode. If your PC gets a new address, the QR code changes and the phone needs a new card. If the wrong address is picked, put the right one in `.env` as `LAN_IP=192.168.x.x`.

## Test the notifications on a real phone

Phones accept notifications only from an `https` address. Double-click `start-online.cmd`: it gives the site a temporary one, then opens a page with a QR code to scan. It needs the free tool cloudflared (`winget install --id Cloudflare.cloudflared`).

- **Android:** open the card, touch "Recevoir les notifications", accept.
- **iPhone (iOS 16.4 or newer):** add the card to the Home Screen first (the 3 steps are on the card), open it from its icon, then touch the button. On iOS older than 17.2 the new icon may not find the card: use "Mettre la carte sur un téléphone" on the owner page.

The address changes at each start, so use it for tests only. Anyone who has it can open the site while the window is open; the admin page stays on your PC.

## Test online with friends (Railway)

Double-click `put-online.cmd`. The first time it opens Railway in the browser (create a free account), then makes the project, a disk for the cards, a fixed `https` address and your online admin password, shown once. Start it again to send your changes or to make a new password.

- The online site starts empty. Nothing from your PC's `data/` folder or `.env` is sent.
- New accounts get a 30-day trial. When it ends the site stops, and the cards are deleted later if you do nothing.
- If Railway says "Limited Trial", notifications may not leave: verify the account at https://railway.com/verify.

## Test online with friends (Vercel)

Vercel has no lasting disk, so `src/cloud.js` copies the database to a private Vercel Blob store after each change. Connect a **private** Blob store to the project, then deploy. At the first visit the site creates "Restaurant Grill" and writes the logins **once** in the project's Logs. Anyone who can read those logs can sign in.

- For tests only: the free storage allows 2,000 saves a month, and Vercel's free plan is not for commercial use.
- Offers that wait for the morning do not leave by themselves, and email and Wallet settings are not kept.
- Logins lost? Delete `production/app.db` in the store and deploy again: the site starts again, empty.
- `public/lib` and `public/fonts/barlow`, `condensed` are copies of files from `node_modules`, because Vercel only publishes `public/`.

## Emails and alerts

In the super admin, **Emails et alertes** explains both, step by step.

- **Forgotten password:** the owner asks for a link on the login page. It works once, for one hour. Emails leave through Brevo (free account, its API key is kept in `data/mail.json`). Without Brevo, the request appears on your admin home page and you give a new password by hand.
- **Site stopped:** `/sante` answers `OK` only when the site and its database work. A free service such as UptimeRobot checks it and writes to you.
- **Error on a page:** you get one email per hour at most.

## Logo

The files are in `public/logo` (SVG and PNG). The name is in `src/brand.js`; `logo.svg`, `logo-white.svg` and `logo.png` contain the name as a drawing, so they must be made again if the name changes.

## Test from anywhere, or use a phone as the till

A camera used inside a web page needs an `https` address. With ngrok: run `ngrok http 3000`, put the address it gives in `.env` as `BASE_URL=https://...`, set `TRUST_PROXY=1`, and restart. Print the poster only once you have the final address.

## Rules

- A stamp at sign-up, a gift at stamp 5 (the owner can change it or add a second one), a free menu at stamp 10. Extra stamps are kept.
- The card has two faces: a burger that gains one ingredient per stamp, and the 10 stamps. A new stamp plays a short celebration (kept still for people who turn off animations on their phone).
- The card's QR code stays the same until the till scans it or types the card's number. Then the card shows a new one, and the used code or a photo of it stops working.
- 30 minutes between two stamps and a daily limit per employee. The owner can change both, and can cancel a mistake.
- A lost customer is someone who came on at least 2 different days, then not for 30 days. Only customers who accepted offers are contacted.
- When 5 or more can be contacted, one in five gets no message. Comparing the two groups shows the real effect.

## Notifications

- Customers choose them with a button on their card, and can stop at any time.
- They get one when they win a gift or a free menu, and one when the owner's OUI includes them. Offers leave between 9:00 and 21:00 (Paris time); at night they wait until 9:00.
- The restaurant owner can write one: **Accueil → Écrire un message**. Tick customers by name or choose a group, write, send, as often as needed. It leaves at once, at any hour, and stays on the card for 7 days. Customers without notifications read it when they open their card. Customers cannot reply.
- A customer with notifications gets no SMS or WhatsApp. The others stay in the super admin, under **Messages**.
- Someone who only accepted notifications is never put in the SMS list.
- The keys come from `SECRET` in `.env`. If you change it, customers must switch notifications on again.
- Changing the site's address also means switching them on again, so choose the final address before real customers.

## Home page

Your name, city, WhatsApp, price and company details are in `src/brand.js`. Change them there. The page stays hidden from search engines until `live` is `true`. Call-back requests arrive in the super admin, under **Demandes**.

## Owner pages

- **Accueil:** the one thing to do this week, today's numbers, last actions.
- **Analyse:** over 7 days, 30 days or 12 weeks. Visits, returning customers, busy and quiet moments, customer groups, sales with the card and the effect of offers. A visit is one customer on one day.
- **Clients:** regular, drifting away (absent for half the limit), lost (over the limit, 30 days by default) and to confirm (fewer than 2 visits). Each customer has a history.
- **What the owner can manage:** customers (add, edit, correct stamps with a reason, move the card to a phone, delete), employees (add, rename, new code, block, delete), gifts (up to 2 before the free menu), offers (launch, change the gift, stop, delete).
- **Équipe** and **Réglages:** employees, card, colour, average menu price, limits and poster.

The database upgrades itself at the first start of a new version and keeps a copy in `data/backup-before-v1.db`.

## Super admin

- **Accueil:** what to do now (messages, late payments, restaurants that stopped scanning for 3 days, trials ending), subscriptions and use of the card.
- **Restaurants:** add, edit, pause, delete, new owner password, payments. A payment moves the "paid until" date and makes the restaurant a subscriber. Payments are written down by hand; nothing is charged.
- **En pause** closes the till and the owner page. Customer cards are kept.

## Languages

French and English for the customer, the till, the owner and the super admin. **FR | EN** is at the top of each screen and the choice is kept. Without a choice, the app follows the language of the phone or computer: French for French, English for the others. The public home page is in French only.

- Notifications, Wallet cards and SMS texts follow the language of each customer's card.
- What people type (restaurant, gift and meal names, messages) is never translated.
- French is written in the code and the English is in `src/en.js` (`public/i18n.js` for the text written by the scripts). `npm test` fails when a sentence has no English.

## Google reviews

**Réglages → Avis Google.** The owner pastes the review link of the restaurant. After 3 visits (can be changed), the card invites the customer once, at least 2 hours after a visit. Everybody is invited and nothing is offered in exchange, because Google forbids gifts and asking only happy customers.

## Apple Wallet and Google Wallet

The super admin page **Wallet** shows each step and receives the files. The button appears on the customer's card only when an account is ready and the site has an `https` address.

- **Apple:** a paid Apple Developer account, one certificate made with the request from that page, and Apple's intermediate certificate G4. Renew the certificate before it expires.
- **Google:** an issuer account (Issuer ID) and the key of a service account. Google starts in demo mode, for your test accounts only, until it accepts your request to publish.
- Files are kept in `data/wallet/`. They are private. Back them up with `data/`.
- Stamps and the owner's messages update the wallet card. The wallet code does not change after a scan like the one on the web card, so the till shows the first name to check. It stops working when the card moves to a new phone.
- Before opening to the public, replace the two text buttons with the official Apple and Google buttons, as their rules ask.

## Not done yet

- **Automatic SMS and WhatsApp:** notifications leave by themselves; the other messages wait in `/admin` and you send each from your phone.
- **Owner password reset by email**, online payment, several locations per restaurant.
- **Before real customers:** hosting with https, a daily backup of `data/`, a final privacy text checked by a lawyer.

## Files

`src/core.js` holds all the loyalty rules and `src/analysis.js` the owner's numbers. `src/app.js` is the website, `src/views.js` the screens, `src/db.js` the database, `src/push.js` the notifications, `test/` the tests (`npm test`).
Never share `.env` or `data/`: they hold your secrets and customer data.
