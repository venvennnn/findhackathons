import { readFileSync, writeFileSync } from "node:fs";
import type { Listing, Rates } from "../lib/listings.ts";
const dir = process.env.DATA_DIR ? new URL(`file://${process.env.DATA_DIR}/`) : new URL("../data/", import.meta.url);
const read = (n: string) => JSON.parse(readFileSync(new URL(n, dir), "utf8"));
/** One entry per line, so each change is easy to read on GitHub. */
const lines = (v: unknown[]) => (v.length ? `[\n${v.map((x) => JSON.stringify(x)).join(",\n")}\n]\n` : "[]\n");
export type State = { rates: Rates; lastSearch: string | null; lastWeekly: string | null; lastAlert: string | null };
export type Skipped = { name: string; url: string; on: string };
export const getListings = (): Listing[] => read("listings.json");
export const getSkipped = (): Skipped[] => read("skipped.json");
export const getState = (): State => read("state.json");
export const saveListings = (v: Listing[]) => writeFileSync(new URL("listings.json", dir), lines(v));
export const saveSkipped = (v: Skipped[]) => writeFileSync(new URL("skipped.json", dir), lines(v));
export const saveState = (v: State) => writeFileSync(new URL("state.json", dir), JSON.stringify(v, null, 2) + "\n");
