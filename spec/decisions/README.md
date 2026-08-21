---
format: https://specscore.md/decisions-index-specification
---

# Decisions

## Decisions

| # | Decision | Status | Date | Tags | Affected |
|---|----------|--------|------|------|----------|
| [0001](0001-capacity-on-asset-and-happening.md) | Capacity lives on both the asset and the happening, and is typed | Draft | 2026-08-21 | capacity,calendarius,assetus | `communitycentrum/rooms` — rooms gain the typed capacity set., `communitycentrum/room-capacity` — the feature this decision creates., `communitycentrum/slot-booking` — consumes the `min()` rule., `communitycentrum/room-bound-happenings` — a happening declares its layout. |
| [0002](0002-bookings-are-happenings.md) | Bookings are happenings, not a parallel booking store | Draft | 2026-08-21 | calendarius,bookius,architecture | `communitycentrum/room-bound-happenings`, `communitycentrum/slot-booking`, `communitycentrum/public-venue-calendar` |
| [0003](0003-basket-of-assets.md) | A booking is a basket of assets, not a room | Draft | 2026-08-21 | bookings,calendarius,assetus | `communitycentrum/room-bound-happenings` — happenings hold one or more assets., `communitycentrum/slot-booking` — the basket is the booking flow., `communitycentrum/booking-policy` — what may enter a basket and who may commit it., `communitycentrum/public-venue-calendar` — availability is published, not inferred. |
| [0004](0004-setup-teardown-buffers.md) | A reservation is wider than its published time | Draft | 2026-08-21 | bookings,calendarius,assetus | `communitycentrum/room-bound-happenings` — the conflict check uses reservation windows., `communitycentrum/rooms` — a room configures its setup and teardown minutes., `communitycentrum/public-venue-calendar` — published windows only., `communitycentrum/slot-booking` — offered slots respect buffers. |

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/decisions-index-specification*
