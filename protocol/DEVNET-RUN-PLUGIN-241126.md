# Item 9: devnet run of the Wen Counter Pay plugin on a real WordPress (Mac)

Goal: walk the buyer's and the owner's path on a live WooCommerce in the test network (devnet). No real money is involved. Time: about 40 minutes.

You need:
- a Mac with internet;
- a Phantom wallet: on the phone or as a browser extension;
- 10 minutes for test coins.

---

## Step 1. Local WordPress (Local)
1. Download the free **Local** app from localwp.com and install it.
2. **+ Create a new site** → name `wen-test` → **Preferred** → choose an admin login and password → **Add site**.
3. **WP Admin** — the site's admin opens.

## Step 2. WooCommerce and a test product
1. **Plugins → Add New** → find **WooCommerce** → **Install** → **Activate**. The setup wizard can be skipped.
2. **WooCommerce → Settings → General** → **Currency: US dollar (USD)** → save.
3. **Products → Add New**: name `Test product`, price `1` → **Publish**.

## Step 3. Our plugin
1. Download the archive: `https://wen-watt.github.io/integrations/woocommerce/wen-counter-pay.zip`.
2. Check the fingerprint in Terminal:
   ```
   shasum -a 256 ~/Downloads/wen-counter-pay.zip
   ```
   It must match `034db423a08dba59713470d29f35c05386f4eef8851a01eae7af7e47ca8e1130`.
3. **Plugins → Add New → Upload Plugin** → choose the zip → **Install** → **Activate**.

## Step 4. Two test wallets
1. In Phantom turn on the test network: **Settings → Developer Settings → Testnet Mode** → **Solana Devnet**.
2. Create two accounts: **"Shop"** (payments arrive here) and **"Buyer"**. They must be new accounts with no real money.
3. Fund the "Buyer":
   - devnet SOL: `faucet.solana.com` → the Buyer's address → Devnet;
   - devnet USDC: `faucet.circle.com` → **Solana Devnet** → the Buyer's address.
4. So that the Shop address gets a USDC account, send 0.1 USDC from Buyer to Shop. This is advice from the audit.

## Step 5. Checkout settings
**WooCommerce → Settings → Payments → Wen Counter (Solana Pay) → Manage**:
- Enable — on;
- Receiving address — the Shop's **public** address (Phantom → Receive → Solana → copy);
- Network — Devnet;
- Token — USDC;
- Rate — 1;
- Payment email — on.

Save. Keys and seed phrases are never entered anywhere.

## Test A. A normal payment
1. In Local click **Open site** → open Test product → **Add to cart** → **Checkout**. Fill in a name and any e-mail, choose **Pay with Solana Pay** → **Place order**.
2. The order page opens: amount `1 USDC`, a devnet badge, a QR.
3. Scan the QR with Phantom on the phone (Buyer account, devnet). Check the first and last characters of the address and confirm.
   If Phantom is only in the browser, the "Open in wallet" button may not open. Then scan the QR with the phone; that is fine (audit finding 6).
4. After a few seconds the page shows **✓ Paid** with a link to the transaction.
5. In admin: **WooCommerce → Orders** — the order is "Processing" with a note linking to the Explorer.

## Test B. Closed tab and the e-mail
1. Place a second order and **close the tab** at once without paying.
2. In Local click **Mailpit** (or **Open Mailpit**): there is a "Pay for order #…" e-mail. Open its link.
3. Pay as in test A. The order becomes "Processing".

## Test C (optional). Wrong amount
Third order: in Phantom manually send 0.5 USDC to the Shop address (not via the QR). The order must stay unpaid: this is by design, a manual transfer has no order reference.

---

## What to send back
- screenshots of the order page (before and after "Paid"), the order notes in admin and the Mailpit e-mails;
- Explorer links to the transactions (they are in the order notes, with `?cluster=devnet`);
- anything that looked unclear or awkward.

This is the first real run. After it: a protocol entry, "our run" links on the Lab pages (4 languages) and the next step, the WordPress.org directory.
