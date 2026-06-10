# store-onboarding

## ADDED Requirements

### Requirement: OAuth install flow
The system SHALL implement the Tiendanube OAuth 2.0 Authorization Code flow. It MUST redirect the
merchant to the Tiendanube authorize URL with a CSRF `state`, and on callback exchange the `code`
for an access token at the Tiendanube token endpoint.

#### Scenario: Successful install
- **WHEN** a merchant approves the app and Tiendanube redirects to the callback with a valid `code` and matching `state`
- **THEN** the system exchanges the code, receives `access_token`, `user_id` (store id) and `scope`, and provisions a `stores` row for that tenant

#### Scenario: Invalid or replayed state
- **WHEN** the callback `state` is missing, unknown, or already consumed
- **THEN** the system rejects the request and does not exchange the code

### Requirement: Token storage and lifecycle
Access tokens SHALL be encrypted at rest and never exposed to the client. The system MUST treat
tokens as non-expiring and invalidate them on uninstall or on an API 401.

#### Scenario: Uninstall received
- **WHEN** an `app/uninstalled` webhook is received and verified for a store
- **THEN** the system marks the store `uninstalled` and invalidates the stored token

### Requirement: Webhook subscription and verification
On install the system SHALL subscribe to required Tiendanube webhooks (`app/uninstalled`,
`order/created`, `order/paid`). All inbound webhooks MUST be verified via the
`x-linkedstore-hmac-sha256` header (HMAC-SHA256 of the raw body with the app secret) and processed
idempotently.

#### Scenario: Tampered webhook
- **WHEN** an inbound webhook's HMAC does not match
- **THEN** the system rejects it with 401 and records the failure

#### Scenario: Duplicate webhook delivery
- **WHEN** the same webhook event id is delivered more than once
- **THEN** the system processes it at most once

### Requirement: Storefront loader activation
On successful install the system SHALL ensure the storefront loader is active for the store so that
blocks can render on the storefront.

#### Scenario: Loader active after install
- **WHEN** install completes
- **THEN** the storefront loader for that store can fetch runtime config scoped to its `store_id`
