import { applyPatch } from './apply-patch';

describe('applyPatch', () => {
  type Entity = {
    title: string;
    note: string | null;
    count: number;
    flag: boolean;
    walletId?: string | null;
    ownerId: string;
  };
  type Dto = {
    title?: string | null;
    note?: string | null;
    count?: number;
    flag?: boolean;
    walletId?: string | null;
    ownerId?: string;
  };

  const entity = (): Entity => ({
    title: 'Old',
    note: 'old note',
    count: 1,
    flag: true,
    walletId: 'wallet-1',
    ownerId: 'user-1',
  });

  it('keeps every field the DTO leaves out', () => {
    const target = entity();

    applyPatch(target, {} as Dto, {
      title: 'required',
      note: 'value',
      walletId: 'optionalRef',
    });

    expect(target).toEqual(entity());
  });

  it("copies 'value' fields as-is, null, '', false and 0 included", () => {
    const target = entity();

    applyPatch(target, { note: '', flag: false, count: 0 } as Dto, {
      note: 'value',
      flag: 'value',
      count: 'value',
    });
    expect(target).toMatchObject({ note: '', flag: false, count: 0 });

    applyPatch(target, { note: null } as Dto, { note: 'value' });
    expect(target.note).toBeNull();
  });

  it("ignores null and '' on 'required' fields", () => {
    const target = entity();

    applyPatch(target, { title: null } as Dto, { title: 'required' });
    applyPatch(target, { title: '' } as Dto, { title: 'required' });
    expect(target.title).toBe('Old');

    applyPatch(target, { title: 'New' } as Dto, { title: 'required' });
    expect(target.title).toBe('New');
  });

  it("detaches an 'optionalRef' on null or '', storing null", () => {
    const blank = entity();
    applyPatch(blank, { walletId: '' } as Dto, { walletId: 'optionalRef' });
    expect(blank.walletId).toBeNull();

    const cleared = entity();
    applyPatch(cleared, { walletId: null } as Dto, {
      walletId: 'optionalRef',
    });
    expect(cleared.walletId).toBeNull();

    const moved = entity();
    applyPatch(moved, { walletId: 'wallet-2' } as Dto, {
      walletId: 'optionalRef',
    });
    expect(moved.walletId).toBe('wallet-2');
  });

  it('never reads a field the rules do not list', () => {
    const target = entity();

    applyPatch(target, { ownerId: 'someone-else', count: 5 } as Dto, {
      count: 'value',
    });

    expect(target.ownerId).toBe('user-1');
    expect(target.count).toBe(5);
  });

  it('only accepts fields whose DTO type fits the entity column', () => {
    const target = entity();

    applyPatch(target, { count: 'two' } as { count?: string }, {
      // @ts-expect-error a string DTO field can't be copied onto a number column
      count: 'value',
    });
  });
});
