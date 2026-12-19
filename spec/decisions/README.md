---
format: https://specscore.org/decisions-index-specification
---

# Decisions

## Decisions

| # | Decision | Status | Date | Tags | Affected |
|---|----------|--------|------|------|----------|
| [0001](0001-capacity-on-asset-and-happening.md) | Capacity lives on both the asset and the happening, and is typed | Draft | 2026-08-21 | capacity,calendarius,assetus | `communitycentrum/rooms` — rooms gain the typed capacity set., `communitycentrum/room-capacity` — the feature this decision creates., `communitycentrum/slot-booking` — consumes the `min()` rule., `communitycentrum/room-bound-happenings` — a happening declares its layout. |
| [0002](0002-bookings-are-happenings.md) | Bookings are happenings, not a parallel booking store | Draft | 2026-08-21 | calendarius,bookius,architecture | `communitycentrum/room-bound-happenings`, `communitycentrum/slot-booking`, `communitycentrum/public-venue-calendar` |
| [0003](0003-basket-of-assets.md) | A booking is a basket of assets, not a room | Draft | 2026-08-21 | bookings,calendarius,assetus | `communitycentrum/room-bound-happenings` — happenings hold one or more assets., `communitycentrum/slot-booking` — the basket is the booking flow., `communitycentrum/booking-policy` — what may enter a basket and who may commit it., `communitycentrum/public-venue-calendar` — availability is published, not inferred. |
| [0004](0004-setup-teardown-buffers.md) | A reservation is wider than its published time | Draft | 2026-08-21 | bookings,calendarius,assetus | `communitycentrum/room-bound-happenings` — the conflict check uses reservation windows., `communitycentrum/rooms` — a room configures its setup and teardown minutes., `communitycentrum/public-venue-calendar` — published windows only., `communitycentrum/slot-booking` — offered slots respect buffers. |
| [0005](0005-venue-is-an-asset.md) | The venue is an asset, and rooms are its sub-assets | Draft | 2026-08-21 | assetus,calendarius,availability | `communitycentrum/rooms` — rooms become sub-assets of the venue., `communitycentrum/centre-registration` — registration creates the venue asset., `communitycentrum/room-availability` — declared on the venue, overridden per room., `communitycentrum/booking-policy` — inherits down the tree., `communitycentrum/room-bound-happenings` — buffers inherit; venue/room conflicts., `communitycentrum/public-venue-calendar` — the venue has a page of its own., `communitycentrum/room-capacity` — the venue total and the sum constraint. |
| [0006](0006-public-url-shape.md) | Public pages live at /venue/<slug> | Draft | 2026-08-21 | routing,seo,cloudflare | `communitycentrum/public-venue-calendar` — the public URL shape., `communitycentrum/public-happening-page` — happening URLs hang below the venue., `communitycentrum/centre-registration` — the space slug is the public identity. |
| [0007](0007-booking-model-is-a-platform-capability.md) | The booking model is a platform capability, and NoticeBoard is its first consumer | Draft | 2026-09-02 | platform,calendarius,assetus,booking-policy,reuse | `communitycentrum/booking-policy` — its requirements and eligibility become the shared primitives., `communitycentrum/slot-booking` — conflict detection and capacity enforcement land in Calendarius., `communitycentrum/room-capacity` — typed capacity becomes platform-owned., `communitycentrum/room-bound-happenings` — reservation windows and containment move with it., `communitycentrum/rooms` — the venue tree is now platform, not NoticeBoard., `communitycentrum/public-venue-calendar` — its booking action awaits a platform decision. |

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/decisions-index-specification*
