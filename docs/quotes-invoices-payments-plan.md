# Plan: quotes, invoices and payments

**Status:** not built. This is a plan only. Nothing here works yet, and the app must not claim it does.

## What exists today
- **Quote and invoice drafts.** The Workspace has "Quote" and "Invoice draft" document templates. They are plain text. They do not add up totals, send anything or take payment.
- **Activity logs.** Staff can log "invoice" or "payment" on an opportunity. A log only records that something happened elsewhere.
- **Copied screens.** Orders, Payments, Products and Shipping screens were copied from another app. They have no backend and are hidden from the menu.
- **No payment provider.** There is no Stripe, Square or other payment account, key or code connected.

## What A1Z needs (to confirm with the owner)
1. Does A1Z send written quotes, or quote by phone and text?
2. Are deposits taken? If so, how much, and when?
3. How do customers pay today: card in the shop, cash, Square, Stripe, other?
4. Is sales tax charged on labor, film or both? An accountant should confirm this.
5. Who can send a quote or invoice: any staff member, or only admins?

## Suggested build, in small steps
Each step can ship on its own. Each needs your approval first.

### Step 1: Quotes (no money handled)
- A quote belongs to an opportunity. It holds line items (item, quantity, price), notes, an expiry date and a status: draft, sent, accepted, declined or expired.
- Totals are worked out on the server, not in the browser.
- Prices are typed in by staff for each quote. The app does not invent a price list.
- The quote's status moves the pipeline checklist: "Quote created", "Quote sent" and "Customer approved the quote".
- The customer sees the quote in their portal and can accept it. Accepting saves the time and the account that accepted.
- New database table with row level security, like the other tables. Each change bumps a revision number, so two people can't overwrite each other.

### Step 2: Invoices (still no money handled)
- An invoice is made from an accepted quote or a finished job, with numbers like `A1Z-INV-26-001`.
- Status: draft, sent, paid (marked by staff) or void. An invoice that was sent is never edited; it is voided and replaced.
- "Mark as paid" records how it was paid (cash, card in the shop or other) and who marked it.

### Step 3: Online payments (only if the owner wants them)
- Use a hosted checkout page from the payment provider (for example, Stripe Checkout or a Square payment link). Card numbers never touch this app.
- The provider tells the app a payment went through, using a signed webhook. The app checks the signature before marking anything paid.
- Refunds happen in the provider's dashboard first. The app records them.
- Test with the provider's test mode only. No real charge until you approve going live.

## Safety rules for this work
- No real charges, refunds, emails or texts during building or testing.
- Payment keys are entered by you, never written in code or committed.
- Every money change is logged: who, what and when.
- Demo mode never calls a payment provider.

## Rough order of effort
| Step | Size | Needs from you |
|---|---|---|
| 1. Quotes | Medium | Answers to questions 1, 4 and 5 |
| 2. Invoices | Medium | Invoice number format; tax answer |
| 3. Online payments | Large | Provider choice and account; your approval to go live |
