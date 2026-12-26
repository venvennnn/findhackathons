// Pages for things people search for. Each one is the same directory with some filters already chosen.
import { NO_PICKS, type Picks } from "./listings.ts";

export type Page = { slug: string; title: string; about: (n: number) => string; picks: Partial<Picks> };
export const PAGES: Page[] = [
  { slug: "hackathons-in-india", title: "Hackathons in India", picks: { type: "hackathon", region: "india" }, about: (n) => `${n} open hackathons for people in India, online and in person, with deadlines and prizes in US dollars.` },
  { slug: "online-hackathons", title: "Online Hackathons", picks: { type: "hackathon", place: "online" }, about: (n) => `${n} open hackathons you can enter from home, with deadlines, prizes in US dollars and who can enter.` },
  { slug: "ai-hackathons", title: "AI Hackathons", picks: { type: "hackathon", topic: "AI" }, about: (n) => `${n} open AI hackathons, online and in person, with deadlines, prizes in US dollars and who can enter.` },
  { slug: "hackathons-for-working-professionals", title: "Hackathons for Working Professionals", picks: { type: "hackathon", for: "pro" }, about: (n) => `${n} open hackathons that take working professionals, with deadlines and prizes in US dollars.` },
  { slug: "ml-competitions", title: "Machine Learning Competitions", picks: { type: "ml" }, about: (n) => `${n} open machine learning competitions on Kaggle, Zindi and other sites, with deadlines and prizes in US dollars.` },
  { slug: "startup-grants", title: "Startup Grants", picks: { type: "grant" }, about: (n) => `${n} open grants, fellowships and accelerators for startups, with deadlines and amounts in US dollars.` },
];
export const pagePicks = (p: Page): Picks => ({ ...NO_PICKS, ...p.picks });
