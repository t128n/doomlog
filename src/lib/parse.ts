import * as v from "valibot";

/** Parses each entry on its own, so one odd entry does not cost the whole answer. */
export function each<S extends v.GenericSchema>(schema: S, entries: unknown[]): v.InferOutput<S>[] {
  return entries.flatMap((entry) => {
    const result = v.safeParse(schema, entry);
    return result.success ? [result.output] : [];
  });
}

/** ISO date to epoch milliseconds. */
export const Timestamp = v.pipe(v.string(), v.transform(Date.parse), v.finite());
