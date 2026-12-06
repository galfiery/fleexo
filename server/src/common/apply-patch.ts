/**
 * How a field of a partial update (PATCH-style DTO) is copied onto the
 * entity. A field missing from the DTO (`undefined`) always keeps the
 * entity's current value.
 *
 * - `value`: copied as-is, `null` and `''` included. For text, booleans
 *   and numbers whose column accepts whatever the client sends.
 * - `required`: `null` and `''` are ignored too, keeping the current value.
 *   For NOT NULL columns, where they could only fail in the database.
 * - `optionalRef`: an optional foreign key id. `null` or `''` detaches it
 *   (stored as `null`); a blank id would otherwise fail its foreign key.
 */
export type PatchRule = 'value' | 'required' | 'optionalRef';

// The DTO fields that can be copied onto the entity: present on both, with
// a DTO type the entity column accepts (null aside, which the rules handle).
type PatchableKeys<T, D> = {
  [K in keyof D & keyof T]-?: Exclude<D[K], undefined> extends T[K] | null
    ? K
    : never;
}[keyof D & keyof T];

// DTO fields that don't fit are typed `never`, so listing one is a compile
// error (a plain mapped type would collapse to `{}`, which accepts any key).
type PatchRules<T, D> = { [K in PatchableKeys<T, D>]?: PatchRule } & {
  [K in Exclude<keyof D, PatchableKeys<T, D>>]?: never;
};

/**
 * Copies the fields listed in `rules` from `patch` onto `target`, each by
 * its rule. Only the listed fields are read, never the whole body, so a
 * stray field in the request (`id`, `ownerId`, ...) can't reach the entity.
 */
export function applyPatch<T extends object, D extends object>(
  target: T,
  patch: D,
  rules: PatchRules<T, D>,
): void {
  for (const key of Object.keys(rules) as PatchableKeys<T, D>[]) {
    const value: unknown = patch[key];
    if (value === undefined) continue;

    const blank = value === null || value === '';
    const rule = (rules as Record<PropertyKey, PatchRule | undefined>)[key];
    if (rule === 'required' && blank) continue;

    (target as Record<PropertyKey, unknown>)[key] =
      rule === 'optionalRef' && blank ? null : value;
  }
}
