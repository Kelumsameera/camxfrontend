# Payment status

| Method | State |
| --- | --- |
| Cash on delivery | Working. An admin records the cash when it is collected |
| Bank transfer | Working once `BANK_NAME`, `BANK_ACCOUNT_NAME`, `BANK_ACCOUNT_NUMBER` and `BANK_BRANCH` are set |
| Till sale (cash, or a separate card machine) | Working, needs an open till |
| PayHere (cards) | Written, off by default. Callbacks, duplicates, late messages and refunds are tested with simulated messages, never with PayHere itself |
| WEBXPAY | Not implemented |

## Rules the server enforces

- Prices, discounts, delivery and totals are calculated on the server. The browser sends the total it showed, and checkout stops if it has changed.
- Every checkout carries an `Idempotency-Key`, so a retry returns the same order.
- A bank transfer is paid only after an admin approves it with the amount seen on the statement. A reference can be used once.
- Card details never reach CAMX servers; customers enter them on PayHere's page.
- A PayHere order becomes paid only through a correctly signed server callback for the exact amount and currency. Returning to the site proves nothing. Unpaid card orders are cancelled and restocked after an hour.
- Every payment, refund and chargeback is kept in a ledger. A refund is requested, approved, and then either sent through PayHere (needs `PAYHERE_APP_ID` and `PAYHERE_APP_SECRET`) or recorded with its bank reference. It can never exceed what was paid.

## Turning PayHere on

1. Get sandbox credentials and set `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_SANDBOX=true`.
2. Set `PAYHERE_NOTIFY_URL` to the public HTTPS address of `POST /api/payments/payhere/notify`, and `STORE_URL` to the shop.
3. Set `PAYHERE_ENABLED=true` and restart.
4. Test a paid, a declined and a cancelled sandbox payment.
5. Only then switch to live credentials and `PAYHERE_SANDBOX=false`.
