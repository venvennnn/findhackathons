import listings from "../data/listings.json" with { type: "json" };
import state from "../data/state.json" with { type: "json" };
import type { Listing, Rates } from "./listings.ts";
export const LISTINGS = listings as unknown as Listing[];
export const RATES = state.rates as Rates;
