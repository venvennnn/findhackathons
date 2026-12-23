// Runs every Monday, so prizes in other currencies stay close to right in US dollars.
import { todayInIndia } from "../lib/listings.ts";
import { freshRates } from "../lib/sources.ts";
import { getState, saveState } from "./files.ts";

const state = getState();
state.rates = await freshRates(state.rates, todayInIndia());
saveState(state);
console.log(`Rates from ${state.rates.date}`);
