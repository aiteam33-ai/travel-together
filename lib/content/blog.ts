// Blog posts — one list shared by /blog, /blog/[slug] and the sitemap.
export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "packing-list-himalayan-trek",
    title: "A packing list for your first Himalayan trek",
    excerpt: "What to actually carry for a beginner-friendly winter trek like Kedarkantha.",
    body: [
      "Most first-time trekkers overpack clothes and underpack for cold nights. For a beginner trek like Kedarkantha, prioritise a good pair of broken-in trekking shoes, thermal base layers, a windproof outer shell, and a 0°C-rated sleeping bag if you're camping.",
      "Carry a headlamp rather than a phone torch, a reusable water bottle, and basic blister care. Your trek operator's gear list on the tour page is tour-specific — always check it rather than relying on a generic list.",
    ],
  },
  {
    slug: "char-dham-yatra-for-seniors",
    title: "Planning a Char Dham Yatra for senior citizens",
    excerpt: "Pony, palki and pacing — what to plan for when parents or grandparents are travelling.",
    body: [
      "The steepest part of most Char Dham itineraries is the walk up to Kedarnath. Pony, palki and helicopter options exist at every dham and can be arranged locally — ask your tour manager for current rates before you go.",
      "Build in acclimatisation time, avoid over-packing the itinerary with same-day darshans at multiple dhams, and carry any regular medication clearly labelled.",
    ],
  },
  {
    slug: "understanding-tcs-international-travel",
    title: "Understanding TCS on international tour packages",
    excerpt: "What the 2% TCS line on your invoice means, and how to adjust it against your income tax.",
    body: [
      "Tax Collected at Source (TCS) on overseas tour packages is collected by us at the rate set by the government and shown separately on your invoice — it is not an extra fee we keep.",
      "You can claim this TCS amount as a credit against your income tax liability when filing your return. Speak to your tax advisor for how this applies to your specific situation.",
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
