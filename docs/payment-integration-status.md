# CAMX payment integration status

## Current status

- Card payments are disabled.
- PayHere is deferred and not active in the production checkout flow.
- Online gateway integrations are deferred.
- Cash on Delivery (COD) and manual Bank Transfer are the only active customer payment methods.

## Active policy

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

CAMX-001 through CAMX-022 remain valid security fixes for the application. The payment integration remains outside the active customer checkout path and is not considered a production-ready issue in the current audit state; the PayHere and card-specific findings are treated as deferred and disabled work, not active vulnerabilities in the live flow.

## Future re-enablement checklist

- confirm gateway credentials and environment configuration
- implement server-side verification and signature checks
- add replay protection and idempotency keys
- restrict callback/webhook endpoints to trusted sources
- implement payment status reconciliation with order records
- add automated tests covering allowed and rejected payment states
- verify COD and BANK_TRANSFER remain the fallback behavior until the new gateway is approved
