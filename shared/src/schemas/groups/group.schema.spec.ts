import {
  acceptGroupInviteSchema,
  createGroupSchema,
  updateGroupSchema,
} from './group.schema';
import { MAX_GROUP_MEMBERS } from '../../constants/limits';

const UUID = '3f1c2b9e-8a7d-4c6e-9b5a-1d2e3f4a5b6c';

/** What the app's GroupForm sends when creating a group. */
const appCreate = {
  name: 'Trip',
  description: '',
  icon: '✈️',
  color: 'rgba(245, 158, 11, 0.5)',
  ownerId: UUID,
  currencyId: 'eur-id',
  usersIds: [UUID],
};

const pathsOf = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path);

describe('createGroupSchema', () => {
  it('accepts what the app sends, dropping ownerId', () => {
    // The form sends '' when the description is left empty: parsed as null.
    const expected: Record<string, unknown> = {
      ...appCreate,
      description: null,
    };
    delete expected.ownerId;
    expect(createGroupSchema.parse(appCreate)).toEqual(expected);
  });

  it('trims the name', () => {
    expect(createGroupSchema.parse({ ...appCreate, name: ' Trip ' }).name).toBe(
      'Trip',
    );
  });

  it.each([
    ['a blank name', { name: '  ' }, 'name'],
    ['a missing icon', { icon: undefined }, 'icon'],
    ['an empty color', { color: '' }, 'color'],
    ['a color longer than its column', { color: 'x'.repeat(26) }, 'color'],
    ['a missing currency', { currencyId: undefined }, 'currencyId'],
    ['an object as currency', { currencyId: { id: 'eur' } }, 'currencyId'],
    [
      'a description longer than its column',
      { description: 'x'.repeat(256) },
      'description',
    ],
  ])('rejects %s', (_case, patch, field) => {
    expect(
      pathsOf(createGroupSchema.safeParse({ ...appCreate, ...patch })),
    ).toEqual([[field]]);
  });

  it('rejects usersIds that are not a list of ids', () => {
    expect(
      pathsOf(createGroupSchema.safeParse({ ...appCreate, usersIds: UUID })),
    ).toEqual([['usersIds']]);
    expect(
      pathsOf(
        createGroupSchema.safeParse({ ...appCreate, usersIds: [UUID, 42] }),
      ),
    ).toEqual([['usersIds', 1]]);
  });

  it('accepts up to MAX_GROUP_MEMBERS ids in usersIds, not more', () => {
    const ids = (count: number) =>
      Array.from({ length: count }, (_, i) => `user-${i}`);
    for (const schema of [createGroupSchema, updateGroupSchema]) {
      expect(
        schema.safeParse({ ...appCreate, usersIds: ids(MAX_GROUP_MEMBERS) })
          .success,
      ).toBe(true);
      expect(
        pathsOf(
          schema.safeParse({
            ...appCreate,
            usersIds: ids(MAX_GROUP_MEMBERS + 1),
          }),
        ),
      ).toEqual([['usersIds']]);
    }
  });

  it('keeps each id in usersIds once, in the order sent', () => {
    for (const schema of [createGroupSchema, updateGroupSchema]) {
      expect(
        schema.parse({ ...appCreate, usersIds: ['b', 'a', 'b', 'a'] }).usersIds,
      ).toEqual(['b', 'a']);
    }
  });
});

describe('updateGroupSchema', () => {
  it('drops id, ownerId and every other unknown key', () => {
    expect(
      updateGroupSchema.parse({
        ...appCreate,
        id: 'other-group',
        createdAt: '2000-01-01',
      }),
    ).toEqual({
      name: 'Trip',
      description: null,
      icon: '✈️',
      color: 'rgba(245, 158, 11, 0.5)',
      currencyId: 'eur-id',
      usersIds: [UUID],
    });
  });

  it('lets fields be left out and description be cleared', () => {
    expect(
      updateGroupSchema.parse({ currencyId: 'eur-id', description: null }),
    ).toEqual({ currencyId: 'eur-id', description: null });
  });

  it.each([
    ['an empty description', '', null],
    ['a description of only spaces', '   ', null],
    ['a description with spaces around it', '  Summer  ', 'Summer'],
  ])('parses %s', (_case, description, expected) => {
    for (const schema of [createGroupSchema, updateGroupSchema]) {
      expect(schema.parse({ ...appCreate, description }).description).toBe(
        expected,
      );
    }
  });

  it.each([
    ['a non-string name', { name: { $ne: '' } }, 'name'],
    ['a null icon', { icon: null }, 'icon'],
    ['an array color', { color: ['#fff'] }, 'color'],
    ['a numeric description', { description: 42 }, 'description'],
    ['a missing currencyId', { currencyId: undefined }, 'currencyId'],
  ])('rejects %s', (_case, patch, field) => {
    expect(
      pathsOf(updateGroupSchema.safeParse({ currencyId: 'eur-id', ...patch })),
    ).toEqual([[field]]);
  });
});

describe('acceptGroupInviteSchema', () => {
  it('accepts a token', () => {
    expect(acceptGroupInviteSchema.parse({ token: ' abc ' })).toEqual({
      token: 'abc',
    });
  });

  it.each([{}, { token: '' }, { token: ['abc'] }])('rejects %p', (body) => {
    expect(acceptGroupInviteSchema.safeParse(body).success).toBe(false);
  });
});
