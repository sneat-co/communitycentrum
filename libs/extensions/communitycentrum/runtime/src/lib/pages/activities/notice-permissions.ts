/**
 * Founder decision (2026-09-02): a notice may be edited, pinned or archived
 * only by its AUTHOR or by centre STAFF; any signed-in member may create one.
 * This module is a UI-level GATE only — it decides whether to show the
 * edit/archive/restore affordances at all. The real enforcement is
 * server-side, on the companion backend branch (`notices-author-staff`,
 * communitycentrum#45, merged `b24e3b3`): a disallowed write still comes back
 * as a 403, which `notice-write.service.ts` classifies as `'forbidden'`
 * independently of what this file decides to render — so a stale/incorrect
 * client-side role snapshot can never let an unauthorized write through, it
 * can only mis-render a button, and the server has the final say either way.
 *
 * FIXED (adversarial review, MB-1 on communitycentrum#44 round 1): the first
 * version of this file checked `roles.includes('staff') || roles.includes('creator')`
 * against `SneatUserService.userState`'s `record.spaces[spaceID].roles` —
 * `'staff'` is not a contactus role at all (it is `@sneat/auth-models`'
 * `SpaceMemberTypeEnum`'s member-TYPE value, a different vocabulary), so it
 * agreed with the server's actual table (below) on exactly ONE of five
 * values: owners, admins and contributors saw no Edit button at all, while a
 * `staff`-typed member saw one and was refused with a 403. Both directions
 * were wrong.
 *
 * **Role vocabulary — MUST mirror the server's table, not invent one.** cc#45's
 * backend guard (`facade4communitycentrum.requireAuthorOrStaff`) authorises via
 * `facade4invitus.HasSpaceManagementAuthority` over
 * `facade4invitus.AuthorityConferringSpaceMemberRoles`
 * (`sneat-core-modules/invitus/facade4invitus/grantable_member_role.go:52-57`):
 *
 * ```go
 * var AuthorityConferringSpaceMemberRoles = []const4contactus.SpaceMemberRole{
 *     const4contactus.SpaceMemberRoleOwner,       // "owner"
 *     const4contactus.SpaceMemberRoleAdmin,       // "admin"
 *     const4contactus.SpaceMemberRoleCreator,     // "creator"
 *     const4contactus.SpaceMemberRoleContributor, // "contributor"
 * }
 * ```
 *
 * `AUTHORITY_CONFERRING_ROLES` below is that same four-value table, kept as
 * ONE array (not four booleans) so it stays data-driven: this is the
 * founder's own open question ("does contributor count as staff-for-notices
 * the same as it counts as staff-for-membership") — if the answer narrows the
 * set, that is a one-line change here, not a re-derivation.
 *
 * **Role SOURCE — the contact brief, not the user-record mirror.** The first
 * version read `SneatUserService.userState().record.spaces[spaceID].roles` — a
 * join-time union-only mirror, corrected on neither promotion nor demotion
 * (review's "stale-mirror" finding). `notices-board.component.ts` now reads
 * roles from `CONTACTUS_SPACE_SERVICE.watchContactBriefs(spaceID)`
 * (`@sneat/extension-contactus-contract`) instead — already injected
 * elsewhere in this very library (`pages/contacts/contacts-page.component.ts:104,121`,
 * `pages/dashboard/dashboard-page.component.ts`) — matching EXACTLY the
 * record cc#45's own backend guard reads
 * (`backend/facade4communitycentrum/centre_access.go`'s `RequireCentreMember`,
 * merged `b24e3b3`: it fetches `spaces/{spaceID}/ext/contactus` itself, via
 * `briefs4contactus.WithSingleSpaceContactsWithoutContactIDs`, and calls
 * `GetContactBriefByUserID` to find the caller's OWN live contact brief —
 * the doc comment there names the SAME `dbo4userus.UserDbo.Spaces[].Roles`
 * mirror as stale and deliberately avoids it, for the identical reason this
 * file does), and a reuse-first fix rather than a second lookup.
 * `IContactBrief.roles`/`.userID` (`@sneat/extension-contactus-contract`) carry
 * exactly what is needed on the client side: find the brief whose `userID`
 * equals the signed-in user's, read its `roles`.
 */

/**
 * The role vocabulary that confers "centre staff" authority over a notice —
 * MUST equal `AuthorityConferringSpaceMemberRoles`
 * (`grantable_member_role.go:52-57`) character-for-character. A plain array,
 * not a set of named booleans, so narrowing it (e.g. dropping `contributor`,
 * pending the founder's own open question) is a one-line edit here.
 */
export const AUTHORITY_CONFERRING_ROLES: readonly string[] = ['owner', 'admin', 'creator', 'contributor'];

/** Whether `roles` (this user's roles in the space, from the CURRENT user's
 * own `IContactBrief.roles`) mark them as centre staff. */
export function isCentreStaff(roles: readonly string[] | undefined): boolean {
  return !!roles && roles.some((role) => AUTHORITY_CONFERRING_ROLES.includes(role));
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
