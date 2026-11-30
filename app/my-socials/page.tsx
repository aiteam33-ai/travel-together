import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Images,
  MessagesSquare,
  Mountain,
  PiggyBank,
  Scale,
  ShieldAlert,
  UserPlus,
  Vote,
  Wallet,
  Calculator,
  ReceiptIndianRupee,
} from "lucide-react";
import AuthLink from "@/app/components/auth/AuthLink";
import RevealOnScroll from "@/app/components/motion/RevealOnScroll";
import StaggerReveal from "@/app/components/motion/StaggerReveal";
import SectionHeading from "@/app/components/landing/SectionHeading";

export const metadata = {
  title: "My Socials — plan trips together",
  description: "Chat, vote, budget, book and split costs with your travel group — all in one place.",
  alternates: { canonical: "/my-socials" },
};

const STEPS = [
  {
    Icon: UserPlus,
    title: "Invite your group",
    body: "Start a group and share a link. Friends join in one tap.",
    href: "/socials/invite",
  },
  {
    Icon: Calculator,
    title: "Plan & price it together",
    body: "Shortlist tours, chat, vote, and see what the trip costs each of you.",
    href: "/socials/plan",
  },
  {
    Icon: ReceiptIndianRupee,
    title: "Book & split fairly",
    body: "One person books; everyone pays their own share. Shared costs are tracked.",
    href: "/socials/book-split",
  },
];

const FEATURES = [
  { Icon: MessagesSquare, label: "Group chat & 1:1 messages", href: "/socials/friends" },
  { Icon: Vote, label: "Polls & group voting", href: "/socials/plan" },
  { Icon: PiggyBank, label: "Vibe Check + secret budget", href: "/socials/plan" },
  { Icon: Scale, label: "AI Trip Match & compare", href: "/compare" },
  { Icon: Wallet, label: "Pay-your-share booking", href: "/socials/book-split" },
  { Icon: CalendarCheck, label: "Countdown & checklist", href: "/socials/plan" },
  { Icon: Mountain, label: "Trek & pilgrimage essentials", href: "/socials/plan" },
  { Icon: ShieldAlert, label: "Safety Center with SOS", href: "/socials/book-split" },
  { Icon: Images, label: "Memories & expense PDF", href: "/socials/book-split" },
  { Icon: BadgeCheck, label: "Badges & traveller profile", href: "/account/profile" },
];

const CHAT_PREVIEW = [
  { who: "Rohit", text: "Everyone up for the 6am trek start?", mine: false },
  { who: "You", text: "In! Booking the Mumbai departure 🙌", mine: true },
  { who: "Poll", text: "Departure city · Mumbai 4 · Pune 2", poll: true },
  { who: "Split", text: "Hotel Riverside · ₹2,400 each · 3 of 5 paid", split: true },
];

export default function MySocialsPage() {
  return (
    <div className="flex flex-col gap-16 md:gap-24">
      {/* Hero */}
      <RevealOnScroll
        as="section"
        className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent-soft via-surface to-surface p-8 md:p-12"
      >
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.18em] text-accent">My Socials</p>
            <h1 className="font-display tracking-tight mt-3 text-3xl font-extrabold leading-tight md:text-5xl">
              Plan the trip with your people — not across five apps.
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-foreground-muted">
              Chat, vote, budget, book and split costs with your group, all in one place — built around the trip
              you&apos;re actually booking.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <AuthLink
                href="/socials"
                className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-white press-feedback hover:bg-accent-strong"
              >
                Start planning — it&apos;s free
                <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
              </AuthLink>
              <AuthLink
                href="/socials/invite"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-surface px-6 text-sm font-semibold press-feedback hover:border-accent hover:text-accent"
              >
                <UserPlus size={16} aria-hidden="true" />
                Invite friends
              </AuthLink>
            </div>
          </div>

          {/* Phone mock of a group chat */}
          <div
            className="mx-auto w-full max-w-[280px] rounded-[2.25rem] border-[7px] border-foreground/85 bg-background p-3 shadow-2xl"
            aria-hidden="true"
          >
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-surface px-3 py-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">GT</span>
              <div>
                <p className="text-xs font-semibold">Goa Gang · 5 members</p>
                <p className="text-[10px] text-foreground-muted">Trip in 23 days</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {CHAT_PREVIEW.map((m) => (
                <div
                  key={m.text}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[11px] leading-snug ${
                    m.mine
                      ? "self-end bg-accent text-white"
                      : m.poll
                        ? "bg-accent-soft"
                        : m.split
                          ? "border border-border bg-surface"
                          : "bg-surface"
                  }`}
                >
                  {!m.mine && <p className="mb-0.5 font-semibold">{m.who}</p>}
                  {m.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </RevealOnScroll>

      {/* How it works */}
      <section>
        <SectionHeading eyebrow="How it works" title="Three steps from “we should go!” to booked" />
        <StaggerReveal className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map(({ Icon, title, body, href }, i) => (
            <AuthLink
              key={title}
              href={href}
              className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-6 text-left card-hover press-feedback hover:border-accent/40"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="font-heading text-3xl font-extrabold text-accent/20">0{i + 1}</span>
              </div>
              <h3 className="font-heading mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-foreground-muted">{body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
                Open
                <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </AuthLink>
          ))}
        </StaggerReveal>
      </section>

      {/* Features */}
      <section>
        <SectionHeading
          eyebrow="What's inside"
          title="Everything your group needs"
          subtitle="Every one of these is live — tap any to jump straight in."
        />
        <StaggerReveal className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {FEATURES.map(({ Icon, label, href }) => (
            <AuthLink
              key={label}
              href={href}
              className="group flex h-full flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-5 text-center card-hover press-feedback hover:border-accent/40"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent transition-transform duration-200 group-hover:scale-110">
                <Icon size={22} aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold leading-snug">{label}</span>
            </AuthLink>
          ))}
        </StaggerReveal>
      </section>

      {/* Closing CTA */}
      <RevealOnScroll
        as="section"
        className="relative overflow-hidden rounded-3xl bg-accent-deep p-8 text-center text-white md:p-12"
      >
        <div className="absolute -left-10 -bottom-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <h2 className="font-heading relative text-2xl font-bold md:text-3xl">Your next group trip starts here</h2>
        <p className="relative mx-auto mt-2 max-w-lg text-white/85">
          Create a group in seconds — just your name, no forms.
        </p>
        <AuthLink
          href="/socials"
          className="group relative mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-accent-deep press-feedback hover:bg-white/90"
        >
          Go to My Socials
          <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
        </AuthLink>
      </RevealOnScroll>
    </div>
  );
}
