# CAMX payment integration status

## Current status

- Card payments are disabled.
- PayHere is deferred and not active in the production checkout flow.
- Online gateway integrations are deferred.
- Cash on Delivery (COD) is available. Bank Transfer becomes available only when all bank account environment variables are configured.

## Active policy

Stage 1 enforcement: customer `POST /api/orders/checkout` accepts exactly `COD` or `BANK_TRANSFER` (omission defaults to COD). Customer orders start with pending order and payment states. POS uses the admin-only `POST /api/orders/pos/checkout` endpoint and currently accepts CASH only. Unsupported methods are rejected before inventory changes. PayHere hash, notify, and status routes return HTTP 410 even when gateway credentials are configured.

Stage 2 persists validated transfer reference, date, amount, optional informational file name, and a server-configured bank account snapshot. It enforces duplicate references with a unique partial index and compares the submitted amount with the server order total. No proof file contents are uploaded or stored.

Admin `PATCH /api/orders/:orderId/bank-transfer/verify` accepts Approved or Rejected with a reason. Approval additionally requires an independently verified statement amount matching both the stored total and submitted transfer amount. A conditional update changes payment state and appends the actor, reason, amount and timestamp to the order audit history atomically. Repeat decisions and cancelled orders are rejected. Ordinary status updates cannot fulfill an unapproved bank order. Rejection leaves the order pending with payment Failed; admins can then cancel it to release inventory transactionally. Legacy bank orders without transfer details need separate reconciliation.

Stage 3 checkout uses MongoDB transactions and scoped unique idempotency keys. Failed transactions change neither order nor inventory, and retries with identical details return the same order. Unpaid/unfulfilled cancellation releases stock once; paid orders need a separate refund workflow. General status updates cannot resurrect cancelled orders. The frontend supplies persistent retry keys and prevents duplicate in-flight submissions.

Configure BANK_NAME, BANK_ACCOUNT_NAME, BANK_ACCOUNT_NUMBER and BANK_BRANCH in the backend environment. Missing values disable transfer checkout and hide account details. Placeholder zero account numbers are rejected. Legacy payment enum values remain readable for existing records but cannot be submitted to either checkout endpoint.

The checkout flow must reject all unsupported payment methods before an order is submitted. This includes client-side tampering attempts such as `CARD`, `PAYHERE`, `ONLINE_GATEWAY`, or non-whitelisted aliases.

## Active customer methods

1. `COD`
2. `BANK_TRANSFER`

## Deferred / disabled integrations

The following payment channels are intentionally not active:

1. Card payment
2. PayHere
3. Online payment gateway integrations

These integrations remain documented as deferred, not available in production, and should not be re-enabled without explicit review and hardening.

## Bank transfer requirements

Manual bank transfers are allowed only for customer checkout with the following controls:

- the customer selects `BANK_TRANSFER` during checkout
- the order is created with a pending verification payment status
- the customer receives the configured bank account details
- the customer submits a transfer reference number, transfer date, and transferred amount
- any uploaded proof is informational only and never trusted as settlement proof
- payment status is not marked paid by the customer or by direct API requests
- only authorized admin/staff endpoints may approve or reject bank transfers
- approval or rejection must be validated server-side
- audit logs must record payment verification actions
- duplicate reference submissions must be checked where appropriate
- amount tampering and order ID / customer ID manipulation must be blocked server-side

## Security requirements for future re-enablement

When payment support is restored, the implementation must include the following server-side controls:

- server-side amount verification against the order total
- signature / hash verification for gateway callbacks and requests
- replay protection and request nonce validation
- idempotency guarantees for duplicate callback or payment submissions
- signed webhook verification and strict origin validation
- secure logging and audit trails for payment lifecycle events
- safe error handling without leaking sensitive payment data
- admin-only approval endpoints with authorization checks and audit trails

## CAMX security status

PayHere is disabled at the backend routing layer. Bank verification controls are implemented, with real account configuration still required. Transactional inventory, scoped idempotency and unpaid-order cancellation are implemented and tested with a disposable replica-set database. Shipping rules, POS discounts, refund/return workflows, authentication and reporting still require further work. Passing the existing tests does not establish that every prior security finding is resolved. Re-enabling any deferred gateway requires explicit implementation and review of the controls below.

## Future re-enablement checklist

- confirm gateway credentials and environment configuration
- implement server-side verification and signature checks
- add replay protection and idempotency keys
- restrict callback/webhook endpoints to trusted sources
- implement payment status reconciliation with order records
- add automated tests covering allowed and rejected payment states
- verify COD and BANK_TRANSFER remain the fallback behavior until the new gateway is approved

## Stage 4: totals and collected revenue
- POS submits a percentage discount; server prices, cent rounding and saved receipt totals are authoritative.
- Customer checkout loads a stock/price/delivery quote and sends expectedTotal; stale quotes abort without inventory deduction.
- Delivery configuration supports flat/district rates and free thresholds; no business rates supplied yet, so current free delivery remains.
- COD collection is admin-only, full-amount checked and audited; paid/completed transitions require collected payment. Fulfilled/completed orders cannot be moved backwards to release stock.
- Revenue and best sellers use paid non-cancelled orders; monthly chart uses actual settlements in Asia/Colombo. Legacy paid orders without settlement timestamps use createdAt.
- Validation: backend 41 tests, isolated MongoDB integration 11 tests, frontend 6 tests, lint and production build passed. Local POS/orders/analytics pages and quote/analytics API returned HTTP 200.
