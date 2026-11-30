// The Hindi switch stays hidden until Hindi covers whole pages (Phase 3,
// next-intl). Today the dictionary only translates ~50 UI strings, so
// switching gave a half-English, half-Hindi site.
export const HINDI_ENABLED = false;

export type Locale = "en" | "hi";

// Keep this flat so Marathi/Gujarati can be added as new top-level keys later.
export const DICTIONARY: Record<string, Record<Locale, string>> = {
  "nav.india": { en: "India", hi: "भारत" },
  "nav.global": { en: "Global", hi: "विश्व" },
  "nav.regions": { en: "Regions", hi: "क्षेत्र" },
  "nav.treks": { en: "Treks", hi: "ट्रेक" },
  "nav.speciality": { en: "Women Only", hi: "केवल महिलाएँ" },
  "nav.deals": { en: "Lowest Price", hi: "सबसे कम कीमत" },
  "nav.login": { en: "Login", hi: "लॉगिन" },
  "nav.account": { en: "My account", hi: "मेरा खाता" },
  "hero.title": { en: "Know your whole trip cost, before you call anyone.", hi: "किसी को कॉल करने से पहले, अपनी पूरी यात्रा की लागत जानें।" },
  "hero.subtitle": { en: "Search fixed-departure tours, treks and pilgrimages across India and the world.", hi: "भारत और विश्व भर में तय-प्रस्थान वाले टूर, ट्रेक और तीर्थयात्राएं खोजें।" },
  "search.destination": { en: "Destination", hi: "गंतव्य" },
  "search.month": { en: "Month", hi: "महीना" },
  "search.duration": { en: "Duration", hi: "अवधि" },
  "search.budget": { en: "Budget", hi: "बजट" },
  "search.city": { en: "Departure city", hi: "प्रस्थान शहर" },
  "search.submit": { en: "Search tours", hi: "टूर खोजें" },
  "calculator.title": { en: "Trip Expense Calculator", hi: "यात्रा खर्च कैलकुलेटर" },
  "calculator.teaser": { en: "See your real trip cost — door to door — before you talk to anyone.", hi: "किसी से बात करने से पहले अपनी असली यात्रा लागत देखें।" },
  "book.now": { en: "Book now", hi: "अभी बुक करें" },
  "enquire": { en: "Enquire", hi: "पूछताछ करें" },
  "wishlist.add": { en: "Add to wishlist", hi: "विशलिस्ट में जोड़ें" },
  "compare.add": { en: "Compare", hi: "तुलना करें" },
  "price.perPerson": { en: "per person on twin sharing", hi: "प्रति व्यक्ति, दो व्यक्ति साझा" },
  "price.bookFrom": { en: "Book from", hi: "बुकिंग राशि" },
  "seats.left": { en: "seats left", hi: "सीटें बचीं" },
  "card.viewDetails": { en: "View details", hi: "विवरण देखें" },
  "card.noDepartures": { en: "No upcoming departures", hi: "कोई आगामी प्रस्थान नहीं" },
  "card.nextDates": { en: "Next dates", hi: "अगली तारीखें" },
  "search.budgetUpTo": { en: "Budget up to (₹)", hi: "अधिकतम बजट (₹)" },
  "search.durationUpTo": { en: "Duration up to (days)", hi: "अधिकतम अवधि (दिन)" },
  "account.bookings": { en: "Bookings", hi: "बुकिंग" },
  "account.wishlist": { en: "Wishlist", hi: "विशलिस्ट" },
  "account.calculations": { en: "Saved calculations", hi: "सहेजी गई गणनाएं" },
  "account.travellers": { en: "Saved travellers", hi: "सहेजे गए यात्री" },
  "account.support": { en: "Support requests", hi: "सहायता अनुरोध" },
  "account.profile": { en: "Profile", hi: "प्रोफ़ाइल" },
  "footer.about": { en: "About us", hi: "हमारे बारे में" },
  "footer.branches": { en: "Branches", hi: "शाखाएं" },
  "footer.blog": { en: "Blog", hi: "ब्लॉग" },
  "footer.contact": { en: "Contact", hi: "संपर्क करें" },
  "footer.cancellation": { en: "Cancellation policy", hi: "रद्दीकरण नीति" },
  "footer.privacy": { en: "Privacy notice (DPDP)", hi: "गोपनीयता सूचना (DPDP)" },
  "footer.terms": { en: "Terms of service", hi: "सेवा की शर्तें" },
  "footer.faqs": { en: "FAQs", hi: "अक्सर पूछे जाने वाले प्रश्न" },
  "callback.request": { en: "Request a callback", hi: "कॉलबैक का अनुरोध करें" },
  "whatsapp.us": { en: "WhatsApp us", hi: "व्हाट्सएप करें" },
  "footer.company": { en: "Company", hi: "कंपनी" },
  "footer.policies": { en: "Policies", hi: "नीतियां" },
  "footer.branchesHeading": { en: "Branches", hi: "शाखाएं" },
};

export function t(key: string, locale: Locale): string {
  return DICTIONARY[key]?.[locale] ?? DICTIONARY[key]?.en ?? key;
}
