/**
 * Founder decision (2026-09-02): a notice may be edited, pinned or archived
 * only by its AUTHOR or by centre STAFF (owner/admin); any signed-in member
 * may create one. This module is a UI-level GATE only — it decides whether
 * to show the edit/archive/restore affordances at all. The real enforcement
 * is server-side, on a companion backend branch (`notices-author-staff`, not
 * yet merged at the time this ships): a disallowed write still comes back as
 * a 403, which `notice-write.service.ts` classifies as `'forbidden'`
 * independently of what this file decides to render — so a stale/incorrect
 * client-side role snapshot can never let an unauthorized write through, it
 * can only mis-render a button, and the server has the final say either way.
 *
 * Reuses the platform's OWN roles source rather than inventing a new lookup
 * (per the founder's own instruction): `SneatUserService.userState`'s
 * `record.spaces[spaceID].roles` — `@sneat/auth-models`' `IUserSpaceBrief.roles`,
 * whose values are `SpaceMemberTypeEnum`'s `creator | member | pet | pupil |
 * staff`. This is the SAME field the fleet's one existing UI role-gate
 * precedent reads (`sneat-apps/libs/space/pages/.../data-storage/ovdb-github.utils.ts`'s
 * `isSpaceAdmin`, which checks `'admin'`/`'creator'` — an app-local, ungated
 * derivation by its own doc comment). This module checks the platform's own
 * canonical `'staff'` value instead of the ad-hoc `'admin'`, plus `'creator'`
 * for the space's owner, matching `SpaceMemberTypeEnum`.
 */

/** Whether `roles` (this user's roles in the space, from
 * `IUserSpaceBrief.roles`) mark them as centre staff — the space's creator
 * (owner) or an explicit `staff` role. */
export function isCentreStaff(roles: readonly string[] | undefined): boolean {
  return !!roles && (roles.includes('staff') || roles.includes('creator'));
}

/** Whether the signed-in user (`currentUserID`) may edit, pin or archive a
 * notice authored by `authorID`: they wrote it themselves, or they are
 * centre staff. A signed-out visitor (`currentUserID` undefined) never can. */
export function canManageNotice(
  authorID: string,
  currentUserID: string | undefined,
  roles: readonly string[] | undefined,
): boolean {
  if (!currentUserID) {
    return false;
  }
  return authorID === currentUserID || isCentreStaff(roles);
}
