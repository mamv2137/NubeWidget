# event-ingestion

## ADDED Requirements

### Requirement: Event ingestion endpoint
The system SHALL expose a public ingestion endpoint that accepts batched storefront events,
validates each against the `StorefrontEvent` contract, and rejects malformed payloads. Each event
MUST be associated with a valid `store_id`.

#### Scenario: Valid batch accepted
- **WHEN** a batch of valid events is posted
- **THEN** each event is accepted and acknowledged

#### Scenario: Malformed event rejected
- **WHEN** an event fails contract validation
- **THEN** that event is rejected without affecting valid events in the batch

### Requirement: Idempotent ingestion
Events SHALL be deduplicated by `event_id` so retried beacons do not double-count.

#### Scenario: Duplicate event id
- **WHEN** the same `event_id` is ingested more than once
- **THEN** it is counted at most once

### Requirement: Rollups vs metering
Passive `block_viewed` events SHALL be aggregated into daily rollups and MUST NOT count against plan
limits. Actionable events (`block_clicked`, `block_submitted`, `assisted_add_to_cart`) SHALL
increment the store's actionable-event usage counter for the current period.

#### Scenario: View aggregated only
- **WHEN** a `block_viewed` event is ingested
- **THEN** the daily rollup for that instance and day increments and no plan counter changes

#### Scenario: Actionable metered
- **WHEN** a `block_clicked` event is ingested
- **THEN** the store's actionable-event usage counter for the current period increments

### Requirement: Decoupled processing
Ingestion SHALL emit a domain event for downstream processing so that rollup, metering, and workflow
evaluation run asynchronously and retryably, off the hot ingest path.

#### Scenario: Downstream fan-out
- **WHEN** an event is successfully ingested
- **THEN** a `nube/event.ingested` domain event is emitted for asynchronous processing
