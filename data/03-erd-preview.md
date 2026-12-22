# Conceptual ERD Preview

16 canonical entities, reconciled with the current spec baseline and the 16 migrations on 2026-12-22 — see [ERD Review](03-erd-review.md) §1.

```mermaid
erDiagram
    ROUTE }o--o{ CHECKPOINT : lists
    CHECKPOINT ||--o{ QR_CODE : has
    ROUTE o|--o{ MEDIA : owns
    CHECKPOINT o|--o{ MEDIA : owns

    ROUTE o|--o{ REVISION : has
    CHECKPOINT o|--o{ REVISION : has
    QR_CODE o|--o{ REVISION : has
    REVISION }o--o{ MEDIA : references

    ROUTE ||--o{ JOURNEY_SNAPSHOT : produces
    ROUTE o|--o| JOURNEY_SNAPSHOT : activates
    JOURNEY_SNAPSHOT o|--o| JOURNEY_SNAPSHOT : precedes

    ADMIN_ACCOUNT o|--o{ AUDIT_RECORD : acts_in

    ROUTE ||--o| SELECTED_ROUTE_CONTEXT : is_selected_in
    ROUTE ||--o{ OFFLINE_PACKAGE : has
    OFFLINE_PACKAGE ||--o{ OFFLINE_RESOURCE : contains
    QR_CODE ||--o{ OFFLINE_RESOURCE : is_packaged_for
    CHECKPOINT ||--o{ OFFLINE_RESOURCE : holds

    SELECTED_ROUTE_CONTEXT ||--o| PLAY_SESSION : originated_at_start
    ROUTE ||--o{ PLAY_SESSION : is_experienced_by
    PLAY_SESSION ||--o{ CHECKPOINT_VISIT : records
    CHECKPOINT ||--o{ CHECKPOINT_VISIT : is_visited_in
    PLAY_SESSION ||--o| PENDING_SYNC_ITEM : queues

    PLAY_SESSION ||--o| SESSION_RECORD : yielded_at_intake
    ROUTE ||--o{ SESSION_RECORD : reports
    JOURNEY_SNAPSHOT ||--o{ SESSION_RECORD : validates

    LANGUAGE_PREFERENCE {
    }
```
