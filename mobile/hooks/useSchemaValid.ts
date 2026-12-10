import { useMemo } from "react";

/**
 * A request schema from @fleexo/shared. Typed by shape, so the app needs no
 * direct dependency on zod: `_zod.input` is what z.input<S> reads.
 */
type RequestSchema = {
  _zod: { input: unknown };
  safeParse(value: unknown): { success: boolean };
};

/** What a client may send for `S`: z.input<S>, spread over a union. */
type RequestOf<S> = S extends { _zod: { input: infer I } } ? I : never;

/**
 * Whether `value` is a request the server would accept: the shared schema
 * of the request decides, so the form never restates its rules. Use it to
 * enable Save. Pass the schema of the request Save sends, which may depend
 * on the mode (create or edit).
 *
 * Recomputed when `schema` or `value` changes by identity: a value rebuilt
 * on every render is simply checked on every render.
 */
export function useSchemaValid<S extends RequestSchema>(
  schema: S,
  value: RequestOf<S>,
): boolean {
  return useMemo(() => schema.safeParse(value).success, [schema, value]);
}
