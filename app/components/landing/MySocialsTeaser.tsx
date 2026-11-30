import Link from "next/link";
import { ArrowRight } from "lucide-react";
import RevealOnScroll from "../motion/RevealOnScroll";
import HandNote from "../ui/HandNote";

const PHONE_CARDS = [
  { icon: "💬", title: "Rohit", text: "Everyone up for the 6am trek start?", tone: "bg-surface" },
  { icon: "🗳️", title: "Poll: departure city", text: "Mumbai — 4 votes · Pune — 2 votes", tone: "bg-accent-soft" },
  { icon: "💰", title: "Split: Hotel Riverside", text: "₹2,400 each · 3 of 5 paid", tone: "bg-surface" },
  { icon: "🆘", title: "Safety check-in", text: "Priya shared her live location", tone: "bg-danger/10" },
];

export default function MySocialsTeaser() {
  return (
    <RevealOnScroll
      as="section"
      className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent-soft via-surface to-surface p-8 md:p-12"
    >
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
      <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <p className="font-heading text-xs font-bold uppercase tracking-[0.18em] text-accent">My Socials</p>
          <h2 className="font-display mt-2 text-3xl font-extrabold leading-[1.1] md:text-[2.6rem]">
            Planning with people? There&apos;s a <em className="not-italic text-sunset">better</em> way.
          </h2>
          <p className="mt-3 leading-relaxed text-foreground-muted">
            Swap the scattered WhatsApp group and spreadsheet for one place to chat, vote, split costs and stay
            safe together, built around the trip you&apos;re actually booking.
          </p>
          <Link
            href="/my-socials"
            className="group mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-white press-feedback hover:bg-accent-strong"
          >
            Discover My Socials
            <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="relative mx-auto shrink-0">
          <span className="absolute -left-44 top-6 hidden -rotate-6 lg:block">
            <HandNote arrow="down">your group, sorted</HandNote>
          </span>
        <div className="rotate-2 rounded-[2rem] border-[6px] border-foreground/80 bg-background p-3 shadow-xl" style={{ width: 230 }}>
          <div className="flex flex-col gap-2">
            {PHONE_CARDS.map((card) => (
              <div key={card.title} className={`flex items-start gap-2 rounded-lg ${card.tone} p-2.5 text-left`}>
                <span className="text-base" aria-hidden="true">{card.icon}</span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{card.title}</p>
                  <p className="truncate text-[11px] text-foreground-muted">{card.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </RevealOnScroll>
  );
}
