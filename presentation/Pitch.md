# Parikrama Holidays: "Travel, Together"

**Format:** 4-minute pitch and 3-minute Q&A, presented from the live site.
**Live site:** https://travel-together-xdc2.vercel.app

---

## Before you go on stage (10 minutes before)

- [ ] Open the live site in a **fresh incognito window** at 100% zoom. Sign out of everything.
- [ ] Pre-open these tabs, in order:
  1. `/welcome`
  2. `/` (homepage)
  3. `/tours`
  4. one tour page (Japan Discovery or Kerala Backwaters)
  5. `/trip-cost-calculator`
  6. `/my-socials`
- [ ] Load each tab once so it's warm and fast.
- [ ] Have the **Loom link open** in another tab, already loaded.
- [ ] Phone hotspot ready in case the venue Wi-Fi drops.
- [ ] Decide who talks and who clicks. One person drives the mouse the whole time.

---

## The 4-minute pitch (about 520 words spoken)

### 1. The topic (0:00–0:40), on `/welcome`

> "Planning a group trip in India is chaos. Five friends, three WhatsApp groups, nobody knows what the trip
> actually costs until someone calls a travel agent. Prices hide taxes, insurance and travel to the start
> point. And one person always ends up chasing everyone else for money.
>
> We built **Parikrama Holidays: Travel, Together**. It's a tour-booking site where you see the *whole* cost
> up front and plan the trip *with* your group."

### 2. The solution (0:40–1:40), on the homepage, then `/tours`, then a tour page

Click **Find your trip** on the homepage.

> "You can browse 37 real tours: treks, pilgrimages, domestic and international. Every filter lives in the URL,
> so any search is a link you can send to your group."

Use a couple of filters (region, budget), then open a tour.

> "Each tour page has the day-by-day plan, the departures with seats left, and the cancellation rules in plain
> words. The price you see is per person, and it tells you up front that you can book with just 25%."

### 3. The execution: what it does (1:40–3:10), on the calculator, then My Socials

Open the **Trip cost calculator**. Change travellers, the departure city, and tick insurance.

> "This is the heart of it. Change anything and the total updates: the tour price, the travel from your city,
> GST, insurance, and how much you'd spend there. Try a coupon: `EARLYBIRD10` works 60 or more days before
> departure, and on a near date it tells you *why* it doesn't apply.
>
> Under the hood, the browser only sends your *choices*. Every rupee is worked out on our server by one pricing
> engine. The calculator, the PDF quote, the group estimate and the checkout all use it, so the numbers never
> disagree and nobody can edit the price in their browser."

Open **My Socials**.

> "Then the 'together' part. Create a group trip and invite friends. Vote in polls on dates and spending style,
> share a packing checklist, and split expenses. Everyone's share is calculated for them."

### 4. The outcome (3:10–4:00), back on the homepage hero

> "The result is a working, deployed product. It loads fast: up to 99 out of 100 on Google's mobile speed test, and
> 100 for accessibility, best practices and SEO. You can sign up, log in and log out; passwords are stored only
> as salted hashes, with a lockout against guessing. The server never trusts prices from the browser, and secret
> keys live only on the server. Checkout is wired to Razorpay and currently runs
> in a clearly labelled demo mode.
>
> We built it with Claude Code as our AI pair programmer: we planned in small chunks, and every chunk had to
> pass type checks, tests and a build before it shipped. Travel planning, finally done together. Thank you."

**Timing tip:** if you're running long, cut the filters demo in section 2 first, then the coupon.

---

## How you'll be scored, and what to show

| Criterion | What to show | Where |
|---|---|---|
| **Frontend (5)** | Calculator updates live with correct totals; filters change results; a coupon gives the right message | `/trip-cost-calculator`, `/tours` |
| **UI/UX (5)** | Consistent sunset look, clean flow from browse → tour → cost → book, smooth animations, works on a phone | Homepage hero; resize the window or show a phone |
| **Understanding (5)** | One pricing engine, server recomputes prices, money stored in paise, how AI was used (see Q&A) | Talk track |
| **Auth & Security (5)** | Sign up with email + password → log out → wrong password refused → log in | Header **Login** button |

### Auth demo (40 seconds): show this even if the judges don't ask

1. Click **Login** (top right), then the **Sign up** tab. Enter a name, an email and a password like
   `trip2026demo`. Click **Create account**: you're signed in and the header shows **My account**.
2. Open **My account**, then **Log out**. The header shows **Login** again.
3. Click **Login** and type the *wrong* password: "Email or password is incorrect."
4. Type the right password: you're back in.

> 💡 **Create your demo account tonight** so you aren't typing under pressure. Write the email and password
> on paper, not in the slides. **Don't type the wrong password more than 4 times:** the 6th failure locks
> that email for 15 minutes (that's the brute-force protection working). If it happens, show the lockout
> message as a feature, then sign up with a new email.

---

## Q&A prep (3 minutes: keep each answer to about 20 seconds)

**How did you use AI to build this?**
We used Claude Code as a pair programmer inside our repo. We wrote a master brief with rules: plan first,
work in small chunks, and run type checks, lint, tests and a build after every chunk. Claude wrote most of
the code. We reviewed each chunk, tested it on the live site, and made the product calls: what to build
first, what to hide until it was ready (like the half-translated Hindi toggle), and what was fake data to
remove (seeded seat counts, sample reviews).

**What's the tech stack, and why?**
- Next.js 16 with React and Tailwind CSS, deployed on Vercel.
- Postgres on Supabase, accessed through Prisma.
- Next.js gives us server-rendered pages for speed and SEO, and API routes in the same codebase.
- Prisma gives us typed database access and versioned migrations.

**How does the pricing work under the hood?**
- One function, `quoteTrip`, prices every trip.
- It looks up the departure, the city fare, the tax rate in effect on that date, coupons and group discounts.
  A pure engine then adds it up.
- Money is stored in **paise** (whole numbers), so there are no rounding errors.
- The browser can't send a price: we tested that a tampered request is ignored.

**Are passwords protected?**
- We never store a password, only a **scrypt hash** with a random salt per password. Scrypt is
  deliberately slow and memory-hungry, so stolen hashes are very expensive to crack, and two people with the
  same password get different hashes.
- Passwords are compared in constant time. Every failure gives the same message, "Email or password is
  incorrect.", and an unknown email takes as long as a wrong password, so attackers can't find out which
  emails have accounts.
- **Brute-force lockout:** 5 failures per email, or 20 per IP address, in 15 minutes locks login.
- Passwords need 8 or more characters, with a letter and a number.
- One-time login codes use a secure random generator and are stored only as SHA-256 hashes. They expire in
  5 minutes and allow 5 tries.
- Sessions are random 256-bit tokens in an **HttpOnly, Secure, SameSite** cookie, so page scripts can't read
  them. Sign-out deletes the session on the server.

**Where are your API keys?**
- Only in server environment variables on Vercel.
- Never in the code and never sent to the browser. `.env` is git-ignored and was never committed.
- `.env.example` documents every key with empty values.
- We scanned the built browser bundle for secrets and found none.

**What stops someone booking at a fake price, or paying twice?**
- The server recomputes every amount.
- At checkout the browser only says "booking amount" or "full amount", and the server works out the rupees.
- Razorpay payments are checked with an HMAC signature and confirmed against Razorpay's API.
- Each payment can only be recorded once.

**Is the payment real?**
The Razorpay integration is built and switches on as soon as test keys are added in Vercel. Until then
checkout uses a demo gateway that's clearly labelled "Demo mode — no real money".

**Is the data real?**
The tours, itineraries and prices are our catalogue. We removed fake numbers: seat counts are now counted from
real bookings, and sample reviews are never shown publicly.

**What would you build next?**
- Payment confirmation by webhook, with automatic release of expired seat holds.
- GST invoices emailed after payment.
- Live group polls.
- Hindi.

**How fast is it?**
- Mobile PageSpeed: calculator 99, tours page 96 (measured after the redesign).
- 100 for accessibility, best practices and SEO.
- We trimmed about 55 KB of JavaScript and load the main image first.

---

## Backup Loom video (2–3 minutes)

**A ready-made backup is already recorded:** `presentation/Parikrama-Walkthrough.mp4` (about 3 minutes,
captioned, no sound). It's a real run-through of the live site: browse, filter, tour page, calculator with
insurance and a coupon, sign-up, My Socials, log-out, a wrong password refused, and log-in. To use it on stage,
either play the file directly, or go to loom.com → **New video → Upload a video** and keep that link open. If
you'd rather have your own voice on it, record a Loom yourself following the shot list below.


Record it in one take at 1280×720, with the browser at 100% zoom and notifications off.

| Time | Screen | Say |
|---|---|---|
| 0:00–0:15 | `/welcome` → homepage hero | "Parikrama Holidays: plan a group trip and see the whole cost first." |
| 0:15–0:45 | `/tours`: use 2 filters, open a tour | "37 tours, shareable filters, day-by-day plans, seats left, clear cancellation rules." |
| 0:45–1:30 | Calculator: change travellers and city, tick insurance, try `EARLYBIRD10` on a far and a near date | "Every rupee shown up front, worked out on the server by one pricing engine." |
| 1:30–1:55 | Download the PDF quote | "Send the exact quote to your group." |
| 1:55–2:15 | Login → Sign up with email + password → My Socials | "Sign up: passwords are stored only as salted scrypt hashes." |
| 2:15–2:45 | Log out → log in with a wrong password (refused) → right password | "Log out ends the session on the server; wrong passwords get one generic message and a lockout after repeated tries." |
| 2:45–3:00 | Homepage | "Built with Claude Code, deployed on Vercel. Thanks!" |

Before recording, open a booking checkout once to make sure it loads. Keep the Loom link pinned and open
before you go on stage.
