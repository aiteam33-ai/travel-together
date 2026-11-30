# ROADMAP — Travel, Together (Parikrama Holidays)

Status as of 30 Nov 2026 · live at https://travel-together-xdc2.vercel.app · repo `aiteam33-ai/travel-together` (branch `main`)

Legend: ✅ done · 🟡 partly there · ❌ missing · ⚠️ broken or risky

---

## 1. What exists today

### Stack actually in use
| Layer | Today | Matches master prompt? |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript strict | ✅ |
| Styling | Tailwind v4 (+ `tailwind.config.ts`), design tokens in `app/globals.css` | ✅ (no shadcn/ui yet) |
| ORM / DB | Prisma 5.22 → Supabase Postgres (Mumbai), via `DATABASE_URL` / `DIRECT_URL` | ✅ |
| Auth | **Custom**: OTP codes + `Session` table + httpOnly cookie (`lib/auth/*`); guest sign-in (name only) while SMS/email keys are missing | 🟡 spec says Supabase Auth — see Decision D1 |
| Email / SMS | Brevo + 2Factor wired in `lib/messaging/providers.ts`, **keys not set in Vercel** | 🟡 |
| Payments | **Mock** gateway (`lib/mocks/payment-gateway.ts`, 80% random success) | ❌ Razorpay |
| PDFs | `pdf-lib` (invoice, group expense summary, quote) | 🟡 spec says React-PDF |
| Motion | framer-motion, GSAP, Lenis | — (not in the approved list, already installed; keeping) |
| Tests | Vitest, 55 tests across 7 files | 🟡 no Playwright |
| Migrations | **None** — schema applied with `prisma db push` | ⚠️ |
| Hosting | Vercel, region `bom1`; env vars set: `DATABASE_URL`, `DIRECT_URL` only | 🟡 |

### Routes (54 pages)
- **Public:** `/`, `/welcome`, `/tours`, `/tours/[slug]`, `/destinations`, `/compare`, `/trip-cost-calculator`, `/my-socials`, `/about`, `/branches`, `/blog`, `/blog/[slug]`, `/contact`, `/faqs`, `/overview`, `/policies/{cancellation,privacy,terms}`, `/invite/[token]`
- **Account:** `/account` (+ `bookings`, `bookings/[id]`, `calculations`, `profile`, `support`, `travellers`, `wishlist`)
- **Checkout:** `/checkout/new`, `/checkout/[id]`, `/checkout/[id]/confirmation`
- **My Socials:** `/socials` (+ `friends`, `messages`, `invite`, `plan`, `book-split`, and per group `[id]/{overview,plan,estimate,budget,expenses,members,memories,vibe-check}`)
- **Admin (isAdmin only):** `/admin` (+ `tours`, `bookings`, `coupons`, `leads`, `reviews`, `outbox`, `analytics`, `audit-log`)
- **API:** 70 route handlers (auth, bookings + pay/cancel/rehold/shares/invoice, pricing calculate + PDF, groups: feed, polls, budget, budget-match, trip-match, expenses, settlements, checklist, safety/SOS, invite links, shortlist, members; friends, messages, wishlist, leads, support, admin)

### Prisma models (46)
User, Session, OtpCode, Tour, Departure, DepartureCityPrice, FareTableEntry, TaxConfig, PricingConfig, EmiConfig, GroupDiscountTier, Coupon, WishlistItem, SavedCalculation, SavedTraveller, Cart, Booking, BookingShare, MemberReadiness, MemberSafetyInfo, SosAlert, TripChecklistItem, Group, GroupMember, GroupInviteLink, GroupShortlistItem, GroupFeedItem, Poll, PollOption, PollVote, FriendRequest, DirectMessage, TripBudget, MemberPreference, Vote, Expense, ExpenseParticipant, Settlement, AuditLog, ProductEvent, Payment, Review, Lead, SupportRequest, OutboxMessage, Branch

Itinerary, gallery, hotels, inclusions, FAQs and cancellation slabs are **JSON/CSV strings on `Tour`**, not their own tables. Booking `status` is a free string (`HELD`, `CONFIRMED`, `PARTIALLY_PAID`, `CANCELLED`).

### Libraries
- `lib/pricing/` — **one pricing engine already** (`computePricing`, unit-tested): adults, child with/without bed, infant, single supplement, departure-city fare, group-discount tiers, coupon %/flat, GST, TCS (international), spending estimate, insurance flag. Used by calculator, tour page, checkout, group estimate.
- `lib/match/` rule-based trip match · `lib/budget/` secret-budget engine · `lib/expenses/` Splitwise-style settle-up · `lib/gamification/` badges · `lib/trek/` gear essentials · `lib/groups/` access control

---

## 2. What works, what's broken, what's missing

### Works ✅
- 37 tours with real photos, departures, per-city prices; listing with category/region/traveller/duration/budget/sort filters in the URL
- Tour detail: gallery, itinerary, sticky section tabs, price panel, sticky mobile bottom bar, trek details (difficulty, altitude, fitness, gear)
- Calculator with full line-item breakdown, save, PDF
- Checkout: travellers, 15-minute seat hold inside a DB transaction, mock payment, invoice PDF
- My Socials: groups, invite links, shortlist, polls/votes, secret budget, trip match, expenses + settle-up, booking shares (pay-your-share, nudge, cover the rest), checklists, SOS, memories
- Admin: tours, bookings, coupons, leads, reviews, outbox, analytics, audit log
- Branded 404 and error pages; light/dark theme; welcome intro

### Broken or risky ⚠️
| # | Problem | Where |
|---|---|---|
| B1 | Placeholder business data everywhere: `+91 98765 43210`, `support@parikramaholidays.example`, GSTIN `27AAAPL1234C1Z5`, branch numbers `+91 22 4567 8901…` | `lib/brand.ts`, `Branch` rows, footer, contact, invoice |
| B2 | Payments are simulated (random success) — nothing real can be sold | `lib/mocks/payment-gateway.ts`, `api/bookings/[id]/pay` |
| B3 | Login codes can't be delivered (no Brevo/2Factor keys in Vercel); guest sign-in is the stop-gap | Vercel env |
| B4 | Expired seat holds are only released lazily when someone tries to pay — seats stay "taken" otherwise | `api/bookings` |
| B5 | Seeded data shown as real: `seatsBooked` on departures is random, so "1,702+ seats booked so far" and "Only 3 left" are not real | `prisma/seed.ts`, homepage stats |
| B6 | No migrations folder — schema changes go straight to the production DB with `db push` | `prisma/` |
| B7 | No Supabase RLS on any table | Supabase |
| B8 | "EMI from ₹X/mo" shown on every card without real EMI terms | `TourCard.tsx` |
| B9 | Hindi toggle only translates ~50 UI strings; most content stays English | `lib/i18n/` |
| B10 | Rate limiting only on OTP requests (DB-based); none on coupons, contact, leads, AI | `lib/auth/otp.ts` |
| B11 | Nav: "Treks" appears as a menu item and as a category filter with different meanings | header + `/tours` |
| B12 | Tour pages show duplicate chips (e.g. "TREK · TREK") and ALL-CAPS labels | `/tours/[slug]` |

### Missing ❌
- SEO: no `sitemap.ts`, `robots.ts`, OG images, JSON-LD; only 7 pages set metadata, none use `generateMetadata`
- Razorpay (checkout, webhooks, payment links, refunds), WhatsApp Cloud API, Inngest jobs, Upstash, Cloudinary, Google Maps, next-intl, Sentry, PostHog, Speed Insights, Playwright, shadcn/ui
- `config/business.ts`, `.env.example`, `README` setup docs
- DPDP consent at sign-up, cookie/analytics consent, data download/delete
- "How it works", trust badges and FAQ sections on the homepage; "Global" region tile
- Booking-amount (25%) / balance / due-date lines in the calculator; WhatsApp share of a quote

---

## 3. Decisions I need from you before "go"

| # | Question | My recommendation |
|---|---|---|
| D1 | **Auth:** move to Supabase Auth, or keep the working custom OTP + session system? | **Keep custom** (it's tested and wired into ~90 places). Add the 2Factor rate limits from the spec. Moving to Supabase Auth is a large rewrite with no visible gain. |
| D2 | **RLS:** the app talks to Postgres through Prisma as a privileged role, so RLS doesn't protect app queries — it protects against the public Supabase REST/Realtime API. | Enable RLS **deny-all** on every table now; add narrow policies only for the tables Realtime needs in Phase 2. |
| D3 | **Migrations:** create a baseline migration from the current production schema and use `prisma migrate` from then on? | Yes — baseline first (no data change), before any schema work. |
| D4 | **Guest sign-in** (added so Account/My Socials work without SMS keys): keep, or remove once OTP works? | Keep until 2Factor keys are live, then hide it in production. |
| D5 | **Seeded seat counts and sample data** (B5): reset `seatsBooked` to 0 on all departures and remove the "seats booked" stat? | Yes — it's the only way the "X left" badges become true. Needs your OK because it changes production data. |
| D6 | **PDFs:** keep `pdf-lib` (works today) or switch to React-PDF? | Keep `pdf-lib` for now; switch only if invoice layout needs it. |
| D7 | **Accounts/keys you'll need to create** (I can't sign up for you): Razorpay (test mode first), Meta WhatsApp Cloud API, Inngest, Upstash, Cloudinary, Google Maps, Anthropic, Sentry, PostHog, plus Brevo/2Factor already pending. | Get Razorpay test keys first — it unblocks Phase 1. |
| D8 | **Real business details** for `config/business.ts`: phone, WhatsApp, email, GSTIN, address, branch phones, social links, support hours. | Send when ready; I'll leave `TODO(owner)` markers meanwhile. |

---

## 4. Phases → chunks

Each chunk ends with `tsc` · lint · tests · `next build`, and the report format from the master prompt.

### Phase 0 — Launch fixes
- [ ] **0.1 Foundations:** baseline Prisma migration (D3) · `.env.example` with docs links · `config/business.ts` + replace every placeholder with references and `TODO(owner)` · grep proof
- [ ] **0.2 Honest numbers:** reset seeded seat counts (D5) · drop the "seats booked" stat · replace "EMI from" with "Book from ₹X (25%)"
- [ ] **0.3 Homepage order per spec:** hero ("Go somewhere, together." + video poster, `preload="none"` on mobile) → featured carousel → regions incl. Global → traveller types → How it works → calculator teaser → My Socials teaser → reviews → trust badges → FAQ → final CTA
- [ ] **0.4 /tours:** budget range slider · duration chips · all filters and sort in the URL · result count · "Clear filters" empty state · one link per card · Title Case labels · fix the double "Treks" (B11, B12)
- [ ] **0.5 Calculator:** defaults 2 adults / 1 room · steppers everywhere · no duplicate city list · "View full tour" follows the selected tour · add booking amount (25%), balance and due date · Save · Share on WhatsApp · PDF
- [ ] **0.6 Hindi:** hide the toggle until Phase 3 (B9)
- [ ] **0.7 SEO:** `generateMetadata` on every page · `sitemap.ts` · `robots.ts` · per-tour OG image (`next/og`) · JSON-LD Organization, TouristTrip, FAQPage · canonical URLs
- [ ] **0.8 Performance pass:** Lighthouse mobile ≥ 90 on `/`, `/tours`, `/tours/[slug]`, `/trip-cost-calculator`

### Phase 1 — Booking core
- [ ] **1.1 Schema:** Booking status enum (HELD → PARTIALLY_PAID → PAID → CANCELLED → COMPLETED), `User.role`, `TourDay`, `TourImage`, `PriceRule` (effective dates), `CancellationSlab`, `Quote`, `Refund`, `Traveller`, `seatsHeld`, `pickupPoints` — migrate JSON fields with a data-preserving script
- [x] **1.2 Pricing:** expose `lib/pricing.ts` as the single entry point (wraps the existing engine) · add deposit/balance · price rules by date · more unit tests
- [x] **1.3 Razorpay checkout** (test mode) · 25% or full · server-recomputed totals
- [ ] **1.4 Webhooks:** signature check · idempotent on payment id · confirmation only from webhook
- [ ] **1.5 Seat holds:** `seatsHeld` + Inngest job releasing expired holds (B4)
- [ ] **1.6 After payment:** GST invoice + voucher PDFs to Supabase Storage · Brevo email · WhatsApp template
- [ ] **1.7 Scheduled jobs (Inngest):** balance reminders T-30/15/7 with payment links · info pack T-3 · review request T+2
- [ ] **1.8 Auth hardening:** 2Factor OTP limits (3 per 10 min per number and per IP, Upstash) · DPDP consent at sign-up
- [ ] **1.9 /account:** My Trips upcoming/past · invoices · saved quotes · cancellation with slab-based refund → admin approval → Razorpay refund
- [ ] **1.10 Admin:** CRUD days, images, departures, price rules, slabs · bookings filters + CSV · refund approvals · audit every change
- [ ] **1.11 Tour page:** Cloudinary gallery · Google Map of stops · pickup points · slabs table · hotels per spending style · "22 left"

### Phase 2 — My Socials
- [ ] **2.1** Create group trip with 1–3 tours/departures · signed invite token · "Invite on WhatsApp" (🟡 exists, needs signing + WhatsApp)
- [ ] **2.2** Leader/member roles, join after OTP (🟡 organiser role exists)
- [ ] **2.3** Polls on tour/departure/spending style, live via Supabase Realtime, leader locks (🟡 polls exist, not realtime)
- [ ] **2.4** Per-member choices → per-person share via `lib/pricing.ts` (🟡 group estimate exists)
- [ ] **2.5** Split payment with Razorpay Payment Links per member · auto reminders · leader dashboard (🟡 shares exist on the mock gateway)
- [ ] **2.6** Realtime wall, packing + document checklists (ILP, Amarnath) (🟡 feed + checklist exist)
- [ ] **2.7** Expenses: equal / amount / share splits · settle-up · UPI deep link (🟡 engine exists; add UPI)
- [ ] **2.8** AI planner with Claude: retrieves our tours only · Zod-validated output · rule-based fallback (existing `lib/match`) · rate-limited

### Phase 3 — Growth
- [ ] **3.1** Hindi with next-intl on the main flows · `hreflang`
- [ ] **3.2** Verified reviews from COMPLETED bookings, photos, Review JSON-LD (🟡 Review model exists)
- [ ] **3.3** MDX blog with authors, tags, related tours; "Buran Ghati trek guide" template (🟡 static blog exists)
- [ ] **3.4** Compare: add meals, hotels, difficulty, inclusions (🟡 exists)
- [ ] **3.5** Wishlist synced to account (✅ mostly done — verify)
- [ ] **3.6** Referrals with coupons
- [ ] **3.7** "Send this quote to my WhatsApp" → Lead
- [ ] **3.8** Floating WhatsApp button from `config/business.ts` (🟡 HelpButton exists)

### Phase 4 — Quality & operations
- [ ] **4.1** Sentry (client/server/edge, source maps) · **4.2** PostHog funnels after consent · **4.3** Speed Insights
- [ ] **4.4** Vitest: pricing (all traveller types, coupon, GST/TCS, dates, rounding), refund slabs, settle-up
- [ ] **4.5** Playwright: search/filter, calculator, Razorpay test checkout, mocked OTP, split payment, admin departure
- [ ] **4.6** DPDP: cookie/analytics consent, "Download my data", "Delete my account"
- [ ] **4.7** Loading skeletons on data pages (✅ 404/error pages exist)
- [ ] **4.8** README: setup, env vars, scripts, deploy, adding a tour

---

## 5. Suggested first chunk after "go"
**0.1 Foundations** — baseline migration, `.env.example`, `config/business.ts` with every placeholder routed through it. It touches no visible design and makes every later chunk safer.
