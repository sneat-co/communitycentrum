import { canManageNotice, isCentreStaff } from './notice-permissions';

// Founder decision (2026-09-02): edit/pin/archive is author-or-staff only;
// any member may create (create has no gate to test here — it is ungated by
// design). Three required cases: author, staff, other (ordinary) member.
describe('canManageNotice', () => {
  it('allows the AUTHOR to manage their own notice, even with no space roles at all', () => {
    expect(canManageNotice('user-1', 'user-1', undefined)).toBe(true);
  });

  it('allows STAFF (an explicit "staff" role) to manage a notice authored by someone else', () => {
    expect(canManageNotice('user-1', 'user-2', ['staff'])).toBe(true);
  });

  it('allows the space CREATOR (owner) to manage a notice authored by someone else', () => {
    expect(canManageNotice('user-1', 'user-2', ['creator'])).toBe(true);
  });

  it('refuses an ORDINARY member who is neither the author nor staff', () => {
    expect(canManageNotice('user-1', 'user-2', ['member'])).toBe(false);
  });

  it('refuses an ordinary member with no roles at all', () => {
    expect(canManageNotice('user-1', 'user-2', undefined)).toBe(false);
  });

  it('refuses a signed-out visitor, even if their (absent) id would somehow match', () => {
    expect(canManageNotice('user-1', undefined, ['staff'])).toBe(false);
  });
});

describe('isCentreStaff', () => {
  it('is true for "staff"', () => {
    expect(isCentreStaff(['staff'])).toBe(true);
  });

  it('is true for "creator"', () => {
    expect(isCentreStaff(['creator'])).toBe(true);
  });

  it('is true when staff is one of several roles', () => {
    expect(isCentreStaff(['member', 'staff'])).toBe(true);
  });

  it('is false for "member" alone', () => {
    expect(isCentreStaff(['member'])).toBe(false);
  });

  it('is false for an empty roles list', () => {
    expect(isCentreStaff([])).toBe(false);
  });

  it('is false for undefined roles', () => {
    expect(isCentreStaff(undefined)).toBe(false);
  });
});
