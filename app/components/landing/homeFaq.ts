// Homepage FAQ — plain strings so the same list can feed the FAQPage
// structured data (chunk 0.7). Keep every answer true for every tour.
export const HOME_FAQ: { q: string; a: string }[] = [
  {
    q: "Is it safe for solo women travellers?",
    a: "Our women-only departures have a woman tour manager and all-women local support staff, start to finish.",
  },
  {
    q: "What if my parents can't walk much?",
    a: "Senior-citizen departures mean fewer hotel changes, shorter drives and a slower, gentler day.",
  },
  {
    q: "Why is your price higher than an ad I saw?",
    a: "Because ours is the whole thing: taxes, your departure city and add-ons included. No surprise extras later.",
  },
  {
    q: "How much do I pay to book?",
    a: "25% of the trip total confirms your seats. The rest is paid before you travel, and you can choose to pay in full upfront.",
  },
  {
    q: "What if I need to cancel?",
    a: "Cancel 45 or more days before departure and the fee is 10% of the trip cost. It rises as the date gets closer, and every tour page lists the exact steps.",
  },
  {
    q: "Do prices include GST?",
    a: "Yes. The calculator and every price breakdown show GST as its own line, and TCS for international trips, so the total is the total.",
  },
  {
    q: "Can I join the tour at the destination?",
    a: "Yes. Choose “Join at destination” as your departure city and we'll price the trip without travel from your city.",
  },
];

// The full /faqs list: everything on the homepage plus a few more.
export const ALL_FAQ: { q: string; a: string }[] = [
  ...HOME_FAQ,
  {
    q: "How accurate is the trip cost calculator?",
    a: "Tour price, travel from your city, GST and TCS come straight from our pricing engine. Travel to join a tour, insurance, visa fees and your own spending are labelled as estimates.",
  },
  {
    q: "Can I get Jain food on tour?",
    a: "Many tours offer a Jain meal option. Check the tour's meal plan, and choose it for each traveller at checkout.",
  },
  {
    q: "Do you offer EMI?",
    a: "Not yet. You can pay 25% to book and the balance before you travel, which spreads the cost without interest.",
  },
];
