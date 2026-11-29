// Second batch of catalogue tours — same shape as prisma/seed.ts's TOURS
// entries. Imported by seed.ts (so a full reseed includes them) and by
// prisma/add-tours.ts (which inserts only the ones missing from the database,
// without touching anything else). Prices are demo catalogue figures in
// rupees (join-at-destination base + per-city uplift), like the first batch.

export interface ExtraTourSeed {
  title: string;
  category: "DOMESTIC" | "INTERNATIONAL" | "PILGRIMAGE" | "TREK";
  region?: string; // India region — domestic/pilgrimage/trek tours in India only
  tags: string[];
  summary: string;
  description: string;
  durationDays: number;
  durationNights: number;
  mealPlan: string[];
  isInternational?: boolean;
  country?: string;
  difficulty?: string;
  altitudeMeters?: number;
  fitnessNote?: string;
  gearList?: string[];
  basePricePerPerson: number;
  cityUplift?: number;
  departureCount: number;
  itineraryTitles: string[];
  inclusions: string[];
  exclusions: string[];
  hotels: { city: string; name: string; rating: number }[];
  faqs: { q: string; a: string }[];
  documentsNeeded: string[];
}

const DOMESTIC_ID = ["Government photo ID for every adult traveller"];
const PASSPORT = ["Passport valid for at least 6 months from the return date", "Recent passport-size photographs"];

export const EXTRA_TOURS: ExtraTourSeed[] = [
  {
    title: "Madhya Pradesh Heritage & Wildlife",
    category: "DOMESTIC",
    region: "CENTRAL",
    tags: ["FAMILY"],
    summary: "Khajuraho's carved temples, riverside Orchha, and tiger country in Bandhavgarh.",
    description:
      "A circuit through the heart of India that pairs UNESCO-listed temple art with two jeep safaris in one of the country's best-known tiger reserves — with riverside Orchha in between for a slower day.",
    durationDays: 7,
    durationNights: 6,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 29500,
    cityUplift: 7000,
    departureCount: 5,
    itineraryTitles: [
      "Arrive Khajuraho, evening light-and-sound show",
      "Western and Eastern temple groups of Khajuraho",
      "Drive to Orchha, Raja Mahal and Betwa riverside",
      "Orchha cenotaphs, drive to Bandhavgarh",
      "Morning and afternoon jeep safaris, Bandhavgarh",
      "Optional morning safari, village walk",
      "Transfer to Jabalpur, departure",
    ],
    inclusions: ["6 nights stay as per itinerary", "Daily breakfast and dinner", "Two shared jeep safaris with park entry and guide", "AC vehicle for all transfers", "Tour manager throughout"],
    exclusions: ["Airfare or train fare to Khajuraho", "Lunches unless specified", "Camera fees at monuments and park", "Tips and personal expenses"],
    hotels: [{ city: "Khajuraho", name: "Temple View Retreat", rating: 4 }, { city: "Orchha", name: "Betwa Riverside Inn", rating: 3 }, { city: "Bandhavgarh", name: "Tala Forest Lodge", rating: 4 }],
    faqs: [
      { q: "Are tiger sightings guaranteed?", a: "No — sightings depend on the animals, and no operator can promise one. Two safaris in a high-density zone give you a good chance." },
      { q: "Is the safari suitable for children?", a: "Yes. Children above 5 can join the jeep safaris; park rules require them to stay seated." },
    ],
    documentsNeeded: [...DOMESTIC_ID, "Same ID for park entry (names must match the safari booking)"],
  },
  {
    title: "Darjeeling & Sikkim Himalayan Getaway",
    category: "DOMESTIC",
    region: "NORTHEAST",
    tags: ["FAMILY", "HONEYMOON"],
    summary: "Kanchenjunga sunrise at Tiger Hill, tea estates, and monasteries around Gangtok.",
    description:
      "Two hill stations in one easy loop — Darjeeling for its tea gardens and toy train, then Gangtok for monasteries and a day trip up to the high-altitude Tsomgo Lake.",
    durationDays: 7,
    durationNights: 6,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 27500,
    cityUplift: 9500,
    departureCount: 5,
    itineraryTitles: [
      "Arrive Bagdogra, drive to Darjeeling",
      "Tiger Hill sunrise, Batasia Loop, tea estate visit",
      "Toy train joyride, drive to Gangtok",
      "Gangtok monasteries and MG Marg",
      "Day trip to Tsomgo Lake and Baba Mandir",
      "Rumtek Monastery, leisure afternoon",
      "Drive to Bagdogra, departure",
    ],
    inclusions: ["6 nights stay as per itinerary", "Daily breakfast and dinner", "Toy train joyride ticket", "Private vehicle for all transfers", "Tsomgo Lake permits", "Tour manager throughout"],
    exclusions: ["Airfare to Bagdogra", "Lunches unless specified", "Entry tickets to optional sights", "Tips and personal expenses"],
    hotels: [{ city: "Darjeeling", name: "Mall Road Heights", rating: 4 }, { city: "Gangtok", name: "Kanchen View Residency", rating: 4 }],
    faqs: [
      { q: "Will we definitely see Kanchenjunga?", a: "Only on a clear morning — the view depends on the weather. October to December usually gives the clearest skies." },
      { q: "Is Tsomgo Lake okay for older travellers?", a: "It's at about 3,750 m, so we keep the visit short. Anyone with heart or breathing conditions should check with their doctor first." },
    ],
    documentsNeeded: [...DOMESTIC_ID, "Two passport-size photos per traveller for Sikkim permits"],
  },
  {
    title: "Odisha Temple & Beach Circuit",
    category: "PILGRIMAGE",
    region: "EAST",
    tags: ["PILGRIMAGE", "FAMILY"],
    summary: "Jagannath Puri, the Konark Sun Temple, and Bhubaneswar's temple city.",
    description:
      "Odisha's golden triangle at an easy pace — darshan at Puri's Jagannath Temple, the stone chariot of Konark at sunrise, and the old temples of Bhubaneswar, with evenings by the sea.",
    durationDays: 5,
    durationNights: 4,
    mealPlan: ["VEG"],
    basePricePerPerson: 16500,
    cityUplift: 7500,
    departureCount: 6,
    itineraryTitles: [
      "Arrive Bhubaneswar, Lingaraj and Mukteswar temples",
      "Udayagiri caves, drive to Puri",
      "Jagannath Temple darshan, Puri beach evening",
      "Konark Sun Temple, Chandrabhaga beach",
      "Return to Bhubaneswar, departure",
    ],
    inclusions: ["4 nights stay as per itinerary", "Daily breakfast and vegetarian dinner", "AC vehicle for all transfers", "Local guide at Konark", "Tour manager throughout"],
    exclusions: ["Airfare or train fare to Bhubaneswar", "Lunches", "Temple donations and special darshan fees", "Tips and personal expenses"],
    hotels: [{ city: "Bhubaneswar", name: "Kalinga Comfort", rating: 4 }, { city: "Puri", name: "Sea Breeze Puri", rating: 3 }],
    faqs: [
      { q: "Can non-Hindus enter the Jagannath Temple?", a: "Temple rules allow entry to Hindus only. Other travellers can view the temple from the nearby Raghunandan library rooftop." },
      { q: "Is the food pure vegetarian?", a: "Yes, all included meals on this tour are vegetarian." },
    ],
    documentsNeeded: DOMESTIC_ID,
  },
  {
    title: "Coorg & Mysore Coffee Hills Escape",
    category: "DOMESTIC",
    region: "SOUTH",
    tags: ["FAMILY", "HONEYMOON"],
    summary: "Misty coffee estates in Coorg and the illuminated Mysore Palace.",
    description:
      "A short, restful trip into Karnataka's hill country — a stay among coffee plantations, waterfalls and viewpoints in Coorg, finished with the palace and gardens of Mysore.",
    durationDays: 5,
    durationNights: 4,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 18500,
    cityUplift: 6500,
    departureCount: 6,
    itineraryTitles: [
      "Arrive Bengaluru, drive to Coorg",
      "Coffee estate walk, Abbey Falls, Raja's Seat sunset",
      "Dubare elephant camp, Namdroling Monastery",
      "Drive to Mysore, Mysore Palace, Brindavan Gardens",
      "Chamundi Hills, return to Bengaluru, departure",
    ],
    inclusions: ["4 nights stay as per itinerary", "Daily breakfast and dinner", "Guided coffee estate walk", "AC vehicle for all transfers", "Tour manager throughout"],
    exclusions: ["Airfare or train fare to Bengaluru", "Lunches unless specified", "Entry tickets to optional sights", "Tips and personal expenses"],
    hotels: [{ city: "Coorg", name: "Estate Bungalow Stay", rating: 4 }, { city: "Mysore", name: "Palace City Residency", rating: 4 }],
    faqs: [
      { q: "When is Mysore Palace lit up?", a: "The palace is illuminated on Sunday and public-holiday evenings; we time the Mysore day to catch it when the dates allow." },
      { q: "Is this a good first trip with a toddler?", a: "Yes — drives are short and the estate stay has open space, though the coffee estate walk has some uneven paths." },
    ],
    documentsNeeded: DOMESTIC_ID,
  },
  {
    title: "Hampi & Badami Heritage Trail",
    category: "DOMESTIC",
    region: "SOUTH",
    tags: ["FAMILY"],
    summary: "The boulder-strewn ruins of Vijayanagara and the rock-cut caves of Badami.",
    description:
      "For travellers who love history — two full days among Hampi's temples, bazaars and the famous stone chariot, then the cave temples of Badami and the early temples of Aihole and Pattadakal.",
    durationDays: 5,
    durationNights: 4,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 17500,
    cityUplift: 6500,
    departureCount: 5,
    itineraryTitles: [
      "Arrive Hospet, Hampi sunset from Hemakuta Hill",
      "Virupaksha Temple, Vittala Temple and stone chariot",
      "Royal enclosure, coracle ride, drive to Badami",
      "Badami cave temples, Aihole and Pattadakal",
      "Drive to Hubli, departure",
    ],
    inclusions: ["4 nights stay as per itinerary", "Daily breakfast and dinner", "Licensed heritage guide at Hampi and Badami", "AC vehicle for all transfers", "Tour manager throughout"],
    exclusions: ["Airfare or train fare to Hospet", "Lunches unless specified", "Monument entry tickets", "Tips and personal expenses"],
    hotels: [{ city: "Hampi", name: "Tungabhadra Heritage Stay", rating: 4 }, { city: "Badami", name: "Chalukya Courtyard", rating: 3 }],
    faqs: [
      { q: "How much walking is involved?", a: "A fair amount — Hampi is best seen on foot. Expect 3–5 km a day on mostly flat but uneven ground; a vehicle covers the longer gaps." },
      { q: "What's the best season?", a: "October to February, when days are cooler. Summer afternoons in Hampi get very hot." },
    ],
    documentsNeeded: DOMESTIC_ID,
  },
  {
    title: "Tirupati Balaji Darshan Yatra",
    category: "PILGRIMAGE",
    region: "SOUTH",
    tags: ["PILGRIMAGE", "SENIOR_CITIZENS"],
    summary: "Darshan at Tirumala, with Srikalahasti and Padmavathi temples, at a gentle pace.",
    description:
      "A short yatra built around a Tirumala darshan, with time planned for queues, help with the darshan process, and visits to the Padmavathi and Srikalahasti temples.",
    durationDays: 4,
    durationNights: 3,
    mealPlan: ["VEG"],
    basePricePerPerson: 12500,
    cityUplift: 5500,
    departureCount: 6,
    itineraryTitles: [
      "Arrive Tirupati, Padmavathi Temple at Tiruchanur",
      "Drive up to Tirumala, Venkateswara darshan",
      "Srikalahasti Temple, Kapila Theertham",
      "Morning at leisure, departure from Tirupati",
    ],
    inclusions: ["3 nights stay as per itinerary", "Daily breakfast and vegetarian dinner", "AC vehicle for all transfers including Tirumala ghat road", "Help with darshan booking and queues", "Tour manager throughout"],
    exclusions: ["Airfare or train fare to Tirupati", "Lunches", "Special darshan tickets and temple sevas", "Tips and personal expenses"],
    hotels: [{ city: "Tirupati", name: "Govinda Residency", rating: 4 }],
    faqs: [
      { q: "Is darshan time guaranteed?", a: "No — the temple controls darshan slots and queue times. We book the earliest available slot and build in buffer time." },
      { q: "Is there a dress code?", a: "Yes. Traditional dress is required for darshan — dhoti or kurta-pyjama for men, saree or salwar with dupatta for women." },
    ],
    documentsNeeded: [...DOMESTIC_ID, "Aadhaar card (required by the temple for darshan booking)"],
  },
  {
    title: "Lakshadweep Island Escape",
    category: "DOMESTIC",
    region: "ISLANDS",
    tags: ["HONEYMOON", "FAMILY"],
    summary: "Turquoise lagoons, coral reefs and quiet beaches in India's smallest territory.",
    description:
      "A slow, beach-first trip to one of India's least-visited corners — lagoon days on Agatti and Bangaram, glass-bottom boat rides over the reef, and optional snorkelling.",
    durationDays: 5,
    durationNights: 4,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 42000,
    cityUplift: 9000,
    departureCount: 4,
    itineraryTitles: [
      "Fly Kochi to Agatti, check in, lagoon evening",
      "Glass-bottom boat ride, snorkelling session",
      "Boat to Bangaram island, beach day",
      "Kayaking, island village walk",
      "Fly Agatti to Kochi, departure",
    ],
    inclusions: ["4 nights beach stay", "All meals", "Glass-bottom boat ride and one snorkelling session", "Boat transfer to Bangaram", "Lakshadweep entry permit processing", "Tour manager throughout"],
    exclusions: ["Airfare to Kochi", "Kochi–Agatti flights (quoted separately at booking, seats are limited)", "Scuba diving", "Tips and personal expenses"],
    hotels: [{ city: "Agatti", name: "Coral Lagoon Cottages", rating: 3 }, { city: "Bangaram", name: "Bangaram Beach Huts", rating: 3 }],
    faqs: [
      { q: "Why aren't the island flights included?", a: "The Kochi–Agatti route has very few seats, so fares change quickly. We quote them at booking once seats are confirmed." },
      { q: "Do I need a permit?", a: "Yes, every visitor needs a Lakshadweep entry permit. We process it for you once your ID and photos are in." },
    ],
    documentsNeeded: [...DOMESTIC_ID, "Two passport-size photos and police clearance certificate for the entry permit"],
  },
  {
    title: "Hampta Pass Trek",
    category: "TREK",
    region: "NORTH",
    tags: ["TREK"],
    summary: "Cross from green Kullu valley to the stark Lahaul desert over a 4,270 m pass.",
    description:
      "One of the Himalaya's most dramatic crossover treks — forests and meadows on the Kullu side, a high pass, then the barren beauty of Lahaul, with a visit to Chandratal lake to finish.",
    durationDays: 5,
    durationNights: 4,
    mealPlan: ["VEG"],
    difficulty: "Moderate",
    altitudeMeters: 4270,
    fitnessNote: "You should be able to jog 5 km in 35 minutes and climb stairs for 20 minutes without stopping.",
    gearList: ["Trekking shoes with ankle support", "Rain jacket and warm layers", "Trekking poles", "Sunglasses and sunscreen", "2-litre water bottle"],
    basePricePerPerson: 11500,
    cityUplift: 6000,
    departureCount: 5,
    itineraryTitles: [
      "Manali to Jobra, trek to Chika",
      "Chika to Balu ka Ghera",
      "Cross Hampta Pass, descend to Shea Goru",
      "Shea Goru to Chhatru, drive to Chandratal",
      "Drive back to Manali, departure",
    ],
    inclusions: ["4 nights camping on twin-sharing tents", "All vegetarian meals on the trek", "Certified trek leader and support staff", "Forest permits and camping charges", "Transport Manali to Jobra and Chhatru to Manali"],
    exclusions: ["Travel to Manali", "Personal trekking gear", "Offloading of backpack (available at extra cost)", "Tips and personal expenses"],
    hotels: [{ city: "Manali", name: "Base camp tents", rating: 3 }],
    faqs: [
      { q: "Is this suitable for first-time trekkers?", a: "Yes, if you're fit — it's a moderate trek with one long pass day. Follow the fitness note for 4–6 weeks before you go." },
      { q: "What if the weather turns bad?", a: "The trek leader decides on safety. Crossing days can be shifted or the route turned back; refunds aren't given for weather changes." },
    ],
    documentsNeeded: [...DOMESTIC_ID, "Medical fitness certificate signed by a doctor"],
  },
  {
    title: "Women-Only Rajasthan Colours Tour",
    category: "DOMESTIC",
    region: "WEST",
    tags: ["WOMEN_ONLY"],
    summary: "Jaipur, Jodhpur and Udaipur with a woman tour manager and an all-women group.",
    description:
      "Rajasthan's three great cities in a women-only group — forts and bazaars in pink Jaipur, the blue lanes of Jodhpur, and a sunset boat ride on Lake Pichola in Udaipur.",
    durationDays: 6,
    durationNights: 5,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 26500,
    cityUplift: 6500,
    departureCount: 4,
    itineraryTitles: [
      "Arrive Jaipur, Hawa Mahal and old-city bazaars",
      "Amber Fort, City Palace, block-printing workshop",
      "Drive to Jodhpur, Mehrangarh Fort",
      "Blue city walk, drive to Udaipur",
      "City Palace, Lake Pichola sunset boat ride",
      "Saheliyon ki Bari, departure from Udaipur",
    ],
    inclusions: ["5 nights stay as per itinerary", "Daily breakfast and dinner", "Woman tour manager throughout", "Block-printing workshop", "AC vehicle for all transfers", "Lake Pichola boat ride"],
    exclusions: ["Airfare or train fare to Jaipur", "Lunches unless specified", "Monument entry tickets", "Tips and personal expenses"],
    hotels: [{ city: "Jaipur", name: "Pink City Haveli", rating: 4 }, { city: "Jodhpur", name: "Blue Lane Residency", rating: 4 }, { city: "Udaipur", name: "Lakeside Courtyard", rating: 4 }],
    faqs: [
      { q: "Can I join on my own?", a: "Yes — most travellers on women-only departures come solo. We'll pair you with another traveller on twin sharing, or you can pay a single supplement." },
      { q: "Who is in the group?", a: "Only women travellers, led by a woman tour manager for the whole trip." },
    ],
    documentsNeeded: DOMESTIC_ID,
  },
  {
    title: "Sri Lanka Highlights — Kandy, Ella & Bentota",
    category: "INTERNATIONAL",
    isInternational: true,
    country: "Sri Lanka",
    tags: ["FAMILY", "HONEYMOON"],
    summary: "Sigiriya rock, Kandy's Temple of the Tooth, the hill train to Ella, and a beach finish.",
    description:
      "Sri Lanka's best-loved route in one week — the rock fortress at Sigiriya, temples in Kandy, the famous hill-country train ride to Ella, and two slow days by the sea at Bentota.",
    durationDays: 7,
    durationNights: 6,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 58000,
    cityUplift: 14000,
    departureCount: 5,
    itineraryTitles: [
      "Arrive Colombo, drive to Sigiriya",
      "Sigiriya Rock Fortress, Dambulla cave temple",
      "Drive to Kandy, Temple of the Tooth",
      "Scenic hill train Kandy to Ella",
      "Nine Arches Bridge, Little Adam's Peak, drive to Bentota",
      "Bentota beach day, Madu river boat ride",
      "Transfer to Colombo, departure",
    ],
    inclusions: ["6 nights stay as per itinerary", "Daily breakfast and dinner", "Reserved seats on the Kandy–Ella train", "Private AC vehicle with English-speaking driver-guide", "Sigiriya entry ticket"],
    exclusions: ["International airfare", "Sri Lanka ETA visa fee", "Lunches unless specified", "Tips and personal expenses"],
    hotels: [{ city: "Sigiriya", name: "Lion Rock Lodge", rating: 4 }, { city: "Kandy", name: "Hill Capital Hotel", rating: 4 }, { city: "Bentota", name: "Golden Sands Bentota", rating: 4 }],
    faqs: [
      { q: "Do Indians need a visa for Sri Lanka?", a: "Indian passport holders need an Electronic Travel Authorisation (ETA), applied for online before travel. We'll guide you through it." },
      { q: "Is the Sigiriya climb difficult?", a: "It's around 1,200 steps with some steep sections. Take it slowly; there are rest points on the way." },
    ],
    documentsNeeded: [...PASSPORT, "Sri Lanka ETA approval"],
  },
  {
    title: "Maldives Island Honeymoon",
    category: "INTERNATIONAL",
    isInternational: true,
    country: "Maldives",
    tags: ["HONEYMOON"],
    summary: "A water villa stay on a private island resort, with a sunset cruise for two.",
    description:
      "Four nights of doing very little, very well — a resort island reached by speedboat, a night in an overwater villa, reef snorkelling straight off the beach, and a sunset dolphin cruise.",
    durationDays: 5,
    durationNights: 4,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 89000,
    cityUplift: 18000,
    departureCount: 4,
    itineraryTitles: [
      "Arrive Malé, speedboat to the resort island",
      "Beach villa day, house-reef snorkelling",
      "Move to overwater villa, sunset dolphin cruise",
      "Spa time or water sports at leisure",
      "Speedboat to Malé, departure",
    ],
    inclusions: ["3 nights beach villa + 1 night overwater villa", "Half board (breakfast and dinner)", "Return speedboat transfers", "Sunset dolphin cruise", "Snorkelling gear for the stay"],
    exclusions: ["International airfare", "Lunches and drinks", "Spa treatments and motorised water sports", "Maldives green tax if not prepaid", "Tips and personal expenses"],
    hotels: [{ city: "North Malé Atoll", name: "Azure Lagoon Island Resort", rating: 5 }],
    faqs: [
      { q: "Do Indians need a visa for the Maldives?", a: "Indian passport holders get a free visa on arrival, with a confirmed hotel booking and return ticket." },
      { q: "Can we upgrade to all-inclusive?", a: "Yes, ask at booking and we'll add the resort's all-inclusive plan as a price add-on." },
    ],
    documentsNeeded: [...PASSPORT, "Confirmed return flight ticket", "Completed IMUGA traveller declaration (within 96 hours of arrival)"],
  },
  {
    title: "Japan Discovery — Tokyo, Kyoto & Osaka",
    category: "INTERNATIONAL",
    isInternational: true,
    country: "Japan",
    tags: ["FAMILY"],
    summary: "Neon Tokyo, a Mount Fuji day, temples of Kyoto, and street food in Osaka.",
    description:
      "A first trip to Japan done right — Tokyo's neighbourhoods, a day out to the Mount Fuji lakes, the bullet train to Kyoto's temples and bamboo grove, and a final night in food-loving Osaka.",
    durationDays: 8,
    durationNights: 7,
    mealPlan: ["VEG", "NON_VEG"],
    basePricePerPerson: 165000,
    cityUplift: 25000,
    departureCount: 3,
    itineraryTitles: [
      "Arrive Tokyo, Shibuya Crossing evening",
      "Asakusa Senso-ji, Akihabara, Tokyo Tower",
      "Day trip to Mount Fuji and Lake Kawaguchiko",
      "Bullet train to Kyoto, Fushimi Inari shrine",
      "Arashiyama bamboo grove, Kinkaku-ji",
      "Nara deer park, drive to Osaka",
      "Osaka Castle, Dotonbori street food evening",
      "Transfer to Kansai airport, departure",
    ],
    inclusions: ["7 nights stay as per itinerary", "Daily breakfast", "Bullet train ticket Tokyo to Kyoto", "Mount Fuji day trip", "English-speaking guide on sightseeing days", "Tour manager throughout"],
    exclusions: ["International airfare", "Japan visa fee", "Lunches and dinners", "Tips and personal expenses"],
    hotels: [{ city: "Tokyo", name: "Shinjuku City Hotel", rating: 4 }, { city: "Kyoto", name: "Gion Garden Hotel", rating: 4 }, { city: "Osaka", name: "Namba Central Hotel", rating: 4 }],
    faqs: [
      { q: "Is vegetarian food easy to find in Japan?", a: "It takes some planning — our tour manager carries a list of vegetarian-friendly restaurants at every stop, and dinners are flexible." },
      { q: "When do the cherry blossoms bloom?", a: "Usually late March to early April. Bloom dates shift each year, so a spring departure gives a good chance but not a guarantee." },
    ],
    documentsNeeded: [...PASSPORT, "Japan tourist visa", "Bank statements for the last 6 months (for the visa)"],
  },
];

// [hero, gallery1, gallery2, gallery3] — real destination photos, none
// repeated from the first batch (see lib/tour-photos.ts).
export const EXTRA_TOUR_PHOTOS: Record<string, [string, string, string, string]> = {
  "Madhya Pradesh Heritage & Wildlife": ["photo-1606298855672-3efb63017be8", "photo-1680140979890-101e2798dddf", "photo-1638814175187-bef04bac8f6e", "photo-1711980012199-2697edfc8794"],
  "Darjeeling & Sikkim Himalayan Getaway": ["photo-1622308644420-b20142dc993c", "photo-1746175832129-fddb132c075c", "photo-1615966192539-f1731963b19a", "photo-1573398643956-2b9e6ade3456"],
  "Odisha Temple & Beach Circuit": ["photo-1601815264039-67c8ba1a7f98", "photo-1639980290886-6bdd61c7582b", "photo-1706790574525-d218c4c52b5c", "photo-1708090753049-7b4b37c91c61"],
  "Coorg & Mysore Coffee Hills Escape": ["photo-1560357647-62a43d9897bb", "photo-1659126574791-13313aa424bd", "photo-1792165428206-a15067a8c8ed", "photo-1655128629694-3f94cc94b544"],
  "Hampi & Badami Heritage Trail": ["photo-1616606484004-5ef3cc46e39d", "photo-1722934804353-0d9f6a55ab5e", "photo-1591885587747-bee871855d92", "photo-1708670091638-d1595aa8af10"],
  "Tirupati Balaji Darshan Yatra": ["photo-1733805569204-41768c7d8c0f", "photo-1741003412854-bd4b264c4af3", "photo-1709389137241-af48d39f8b46", "photo-1705723116788-d11fa6e3f415"],
  "Lakshadweep Island Escape": ["photo-1572431447238-425af66a273b", "photo-1572025310208-2fd6b91764c1", "photo-1646130322178-c9d8da261891", "photo-1685701448456-ceba683d9b42"],
  "Hampta Pass Trek": ["photo-1716573249423-f2ade6ce0098", "photo-1688804470994-271ad19db477", "photo-1584160813714-746df50bf24b", "photo-1634700558461-9863429fef8b"],
  "Women-Only Rajasthan Colours Tour": ["photo-1706961121783-4ae6c933983a", "photo-1695956353120-54ce5e91632b", "photo-1686825780583-8be7c349a4b4", "photo-1550780740-828b14c1925a"],
  "Sri Lanka Highlights — Kandy, Ella & Bentota": ["photo-1566296314736-6eaac1ca0cb9", "photo-1612862862126-865765df2ded", "photo-1665849050332-8d5d7e59afb6", "photo-1772791615983-c13f6e773082"],
  "Maldives Island Honeymoon": ["photo-1573843981267-be1999ff37cd", "photo-1697898109604-e06e88b15271", "photo-1759676015346-a2ea5f4a3caa", "photo-1561571994-3c61c554181a"],
  "Japan Discovery — Tokyo, Kyoto & Osaka": ["photo-1545569341-9eb8b30979d9", "photo-1513407030348-c983a97b98d8", "photo-1768529103038-3eba56a5fa64", "photo-1578637387939-43c525550085"],
};
