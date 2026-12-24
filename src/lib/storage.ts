import * as v from "valibot";

function keyOf(name: string): string {
  return `${__APP__.name}:${name}`;
}

/** Undefined when nothing usable is stored under the key. */
export function readRaw<S extends v.GenericSchema>(key: string, schema: S): v.InferOutput<S> | undefined {
  try {
    const result = v.safeParse(schema, JSON.parse(localStorage.getItem(key) ?? "null"));
    return result.success ? result.output : undefined;
  } catch {
    return undefined;
  }
}

export function read<S extends v.GenericSchema>(name: string, schema: S): v.InferOutput<S> | undefined {
  return readRaw(keyOf(name), schema);
}

export function write(name: string, value: unknown): void {
  try {
    localStorage.setItem(keyOf(name), JSON.stringify(value));
  } catch {
    // Storage is full or blocked. The value still holds until the page closes.
  }
}
