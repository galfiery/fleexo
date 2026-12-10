import {
  PARAMTYPES_METADATA,
  SELF_DECLARED_DEPS_METADATA,
} from '@nestjs/common/constants';
import { getRepositoryToken } from '@nestjs/typeorm';

type Type<T> = abstract new (...args: any[]) => T;

/**
 * The dependencies a spec cares about, keyed by what the constructor injects:
 * a provider class (`UsersService`, `DataSource`), an entity class for its
 * `@InjectRepository` repository (`Budget`), or any other injection token.
 */
export type Dependencies = ReadonlyArray<readonly [unknown, unknown]>;

/**
 * An auto-mock for a dependency the spec did not pass: every property is a
 * `jest.fn()` returning `undefined`. It is not thenable, so returning it from
 * an async function does not hang.
 */
export function autoMock(): any {
  const fns = new Map<PropertyKey, jest.Mock>();
  return new Proxy(
    {},
    {
      get: (_, prop) => {
        if (prop === 'then') return undefined;
        if (!fns.has(prop)) fns.set(prop, jest.fn());
        return fns.get(prop);
      },
    },
  );
}

function tokenOf(Class: Type<unknown>, index: number): unknown {
  const declared: { index: number; param: any }[] =
    Reflect.getMetadata(SELF_DECLARED_DEPS_METADATA, Class) ?? [];
  const param = declared.find((dep) => dep.index === index)?.param;
  if (param === undefined) {
    const types: unknown[] = Reflect.getMetadata(PARAMTYPES_METADATA, Class);
    return types[index];
  }
  return typeof param?.forwardRef === 'function' ? param.forwardRef() : param;
}

function matches(key: unknown, token: unknown): boolean {
  return (
    key === token ||
    (typeof key === 'function' && getRepositoryToken(key as any) === token)
  );
}

/**
 * Builds `Class` the way Nest would, from the constructor's injection
 * metadata, so specs do not list its dependencies by position: the ones in
 * `deps` are used as given, every other one is an {@link autoMock}. Adding a
 * dependency to a service therefore does not break specs that do not use it.
 *
 * Throws when a key in `deps` is not one of the constructor's dependencies,
 * so a stale or misspelled mock does not go unnoticed.
 */
export function createService<T>(Class: Type<T>, deps: Dependencies = []): T {
  const types: unknown[] =
    Reflect.getMetadata(PARAMTYPES_METADATA, Class) ?? [];
  const tokens = types.map((_, index) => tokenOf(Class, index));

  for (const [key] of deps) {
    if (!tokens.some((token) => matches(key, token))) {
      const name = typeof key === 'function' ? key.name : String(key);
      throw new Error(`${Class.name} does not inject ${name}`);
    }
  }

  const args = tokens.map((token) => {
    const dep = deps.find(([key]) => matches(key, token));
    return dep ? dep[1] : autoMock();
  });
  return new (Class as new (...args: any[]) => T)(...args);
}
