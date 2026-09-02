import { AUTHORITY_CONFERRING_ROLES, canManageNotice, isCentreStaff } from './notice-permissions';

// Founder decision (2026-09-02): edit/pin/archive is author-or-staff only;
// any member may create (create has no gate to test here — it is ungated by
// design). Role vocabulary MUST mirror the server's table — cc#45's
// facade4invitus.AuthorityConferringSpaceMemberRoles
// (grantable_member_role.go:52-57): owner, admin, creator, contributor.
// (Fixed from a first version that checked 'staff'/'creator' — MB-1, review
// round 1 on communitycentrum#44 — which agreed with the server on exactly
// one of five values.)
describe('AUTHORITY_CONFERRING_ROLES', () => {
  it('matches grantable_member_role.go:52-57 AuthorityConferringSpaceMemberRoles exactly', () => {
    expect([...AUTHORITY_CONFERRING_ROLES].sort()).toEqual(['admin', 'contributor', 'creator', 'owner'].sort());
  });
});

describe('canManageNotice', () => {
  it('allows the AUTHOR to manage their own notice, even with no space roles at all', () => {
    expect(canManageNotice('user-1', 'user-1', undefined)).toBe(true);
  });

  it('allows an OWNER to manage a notice authored by someone else', () => {
    expect(canManageNotice('user-1', 'user-2', ['owner'])).toBe(true);
  });

  it('allows an ADMIN to manage a notice authored by someone else', () => {
    expect(canManageNotice('user-1', 'user-2', ['admin'])).toBe(true);
  });

  it('allows the space CREATOR to manage a notice authored by someone else', () => {
    expect(canManageNotice('user-1', 'user-2', ['creator'])).toBe(true);
  });

  it('allows a CONTRIBUTOR to manage a notice authored by someone else', () => {
    expect(canManageNotice('user-1', 'user-2', ['contributor'])).toBe(true);
  });

  it('refuses an ORDINARY member ("member") who is neither the author nor staff', () => {
    expect(canManageNotice('user-1', 'user-2', ['member'])).toBe(false);
  });

  it('refuses the OLD, now-wrong "staff" value on its own — staff is not a contactus role', () => {
    expect(canManageNotice('user-1', 'user-2', ['staff'])).toBe(false);
  });

  it('refuses an ordinary member with no roles at all', () => {
    expect(canManageNotice('user-1', 'user-2', undefined)).toBe(false);
  });

  it('refuses a signed-out visitor, even if their (absent) id would somehow match', () => {
    expect(canManageNotice('user-1', undefined, ['owner'])).toBe(false);
  });
});

describe('isCentreStaff', () => {
  it.each(AUTHORITY_CONFERRING_ROLES)('is true for "%s"', (role) => {
    expect(isCentreStaff([role])).toBe(true);
  });

  it('is true when an authority role is one of several', () => {
    expect(isCentreStaff(['member', 'admin'])).toBe(true);
  });

  it('is false for "member" alone', () => {
    expect(isCentreStaff(['member'])).toBe(false);
  });

  it('is false for the old "staff" value alone', () => {
    expect(isCentreStaff(['staff'])).toBe(false);
  });

  it('is false for an empty roles list', () => {
    expect(isCentreStaff([])).toBe(false);
  });

  it('is false for undefined roles', () => {
    expect(isCentreStaff(undefined)).toBe(false);
  });
});
