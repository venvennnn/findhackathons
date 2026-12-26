// Pages for the searches people make most. Each is the full list with filters already chosen.
// To add one, copy a line: the first word is its address. The links and sitemap pick it up.
import { NO_PICKS, type Picks } from "./listings.ts";

export type ListPage = { slug: string; name: string; title: string; description: string; intro: string; picks: Picks };
const page = (slug: string, name: string, title: string, description: string, intro: string, picks: Partial<Picks>): ListPage => ({ slug, name, title, description, intro, picks: { ...NO_PICKS, ...picks } });

export const LIST_PAGES: ListPage[] = [
  page("hackathons-in-india", "Hackathons in India", "Hackathons in India: Open Now, With Deadlines",
    "Hackathons in India you can still enter, online and in person, with deadlines, prizes and who can apply. Checked by a person.",
    "Open hackathons for people in India, online and in person, with the nearest deadline first.", { type: "hackathon", region: "india" }),
  page("online-hackathons", "Online hackathons", "Online Hackathons: Open Now, With Prizes",
    "Online hackathons you can enter from home, with deadlines, prizes in US dollars and who can apply. Checked by a person.",
    "Open hackathons you can enter from home, with the nearest deadline first.", { type: "hackathon", place: "online" }),
  page("ai-hackathons", "AI hackathons", "AI Hackathons: Open Now, With Deadlines",
    "AI hackathons that are open now, online and in person, with deadlines, prizes in US dollars and who can apply.",
    "Open hackathons about artificial intelligence, with the nearest deadline first.", { type: "hackathon", topic: "AI" }),
  page("ml-contests", "Machine learning contests", "Machine Learning Contests Open Now",
    "Open machine learning and data science contests on Kaggle, Zindi, DrivenData and more, with deadlines and prizes in US dollars.",
    "Open machine learning and data science contests from Kaggle and other platforms, with the nearest deadline first.", { type: "ml" }),
  page("startup-grants", "Startup grants", "Startup Grants Open Now, With Deadlines",
    "Startup grants open for applications, from idea stage to working prototype, with deadlines and amounts in US dollars.",
    "Grants open to founders, from just an idea to a working prototype. Use the startup stage filter to narrow them down.", { type: "grant" }),
];
