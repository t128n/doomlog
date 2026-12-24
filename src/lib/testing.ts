import { vi } from "vitest";

export const HOUR = 60 * 60 * 1000;
export const NOW = Date.parse("2026-12-24T12:00:00Z");

/** Answers requests by the first address part that matches. A number is a status. */
export function serve(answers: Record<string, unknown>): string[] {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    const key = Object.keys(answers).find((part) => url.includes(part));
    const answer = key === undefined ? 404 : answers[key];
    if (answer instanceof Error) throw answer;
    if (typeof answer === "number") return new Response("{}", { status: answer });
    return Response.json(answer);
  });
  return asked;
}

export function hoursAgo(hours: number): string {
  return new Date(NOW - hours * HOUR).toISOString();
}
