import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  MessageCircle,
  MessagesSquare,
  Plus,
  ReceiptIndianRupee,
  Scale,
  UserPlus,
  Users,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getSocialsDashboardData } from "@/lib/socials/dashboard-data";
import MarkSocialsSeen from "@/app/components/socials/MarkSocialsSeen";
import RevealOnScroll from "@/app/components/motion/RevealOnScroll";
import StaggerReveal from "@/app/components/motion/StaggerReveal";

const QUICK_ACTIONS = [
  { Icon: UserPlus, title: "Invite your group", body: "Share a link — friends join in one tap.", href: "/socials/invite" },
  { Icon: Calculator, title: "Plan & price", body: "Shortlist tours, vote and see each share.", href: "/socials/plan" },
  { Icon: ReceiptIndianRupee, title: "Book & split", body: "Everyone pays their own share.", href: "/socials/book-split" },
  { Icon: Users, title: "Friends", body: "Find and add your travel buddies.", href: "/socials/friends" },
  { Icon: MessageCircle, title: "Messages", body: "1:1 chats with friends.", href: "/socials/messages" },
  { Icon: Scale, title: "Compare tours", body: "Side by side, same travellers.", href: "/compare" },
];

export default async function SocialsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/?login=1&next=/socials");

  const { groups } = await getSocialsDashboardData(user.id);

  const recentFeed = groups.length
    ? await prisma.groupFeedItem.findMany({
        where: { groupId: { in: groups.map((g) => g.id) }, deletedAt: null, type: { not: "SYSTEM" } },
        include: { author: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      })
    : [];

  const firstName = user.name?.trim().split(" ")[0] || "traveller";
  const groupSummary =
    groups.length === 0
      ? "Start a group, invite your people, and plan the whole trip together."
      : `You're in ${groups.length} ${groups.length === 1 ? "group" : "groups"}. Pick up where you left off.`;

  return (
    <div className="flex flex-col gap-10 md:gap-14">
      <MarkSocialsSeen />

      {/* Greeting */}
      <RevealOnScroll
        as="section"
        className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent-soft via-surface to-surface p-6 md:p-10"
      >
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.18em] text-accent">My Socials</p>
            <h1 className="font-display tracking-tight mt-2 text-3xl font-extrabold leading-tight md:text-4xl">Hey {firstName} 👋</h1>
            <p className="mt-2 max-w-xl text-foreground-muted">{groupSummary}</p>
          </div>
          <Link
            href="/socials/invite"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 self-start rounded-full bg-accent px-6 text-sm font-semibold text-white press-feedback hover:bg-accent-strong md:self-auto"
          >
            <Plus size={18} aria-hidden="true" />
            Create a group
          </Link>
        </div>
      </RevealOnScroll>

      {/* Quick actions */}
      <section>
        <h2 className="font-heading text-xl font-bold">Quick actions</h2>
        <StaggerReveal as="div" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {QUICK_ACTIONS.map(({ Icon, title, body, href }) => (
            <Link
              key={title}
              href={href}
              className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-4 card-hover press-feedback hover:border-accent/40 md:p-5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-transform duration-200 group-hover:scale-110">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold leading-snug">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-foreground-muted md:text-sm">{body}</span>
              </span>
            </Link>
          ))}
        </StaggerReveal>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        {/* Groups */}
        <section>
          <h2 className="font-heading text-xl font-bold">Your groups</h2>
          {groups.length === 0 ? (
            <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Users size={26} aria-hidden="true" />
              </span>
              <p className="font-heading mt-4 text-lg font-bold">No groups yet</p>
              <p className="mt-1 max-w-sm text-sm text-foreground-muted">
                Create one for your next trip, or ask a friend to send you their invite link.
              </p>
              <Link
                href="/socials/invite"
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white press-feedback hover:bg-accent-strong"
              >
                <Plus size={16} aria-hidden="true" />
                Create your first group
              </Link>
            </div>
          ) : (
            <StaggerReveal as="div" className="mt-4 space-y-3">
              {groups.map((group) => {
                const joined = group.members.filter((m) => m.status === "JOINED").length;
                return (
                  <Link
                    key={group.id}
                    href={`/socials/${group.id}`}
                    className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 card-hover hover:border-accent/40"
                  >
                    <span className="font-heading flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-white">
                      {group.name.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{group.name}</span>
                      <span className="block truncate text-sm text-foreground-muted">
                        {group.tour ? group.tour.title : "No tour picked yet"} · {joined} joined
                        {group.bookings[0] && <> · Booked</>}
                      </span>
                    </span>
                    <ArrowRight
                      size={18}
                      aria-hidden="true"
                      className="shrink-0 text-foreground-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent"
                    />
                  </Link>
                );
              })}
            </StaggerReveal>
          )}
        </section>

        {/* Recent group chat */}
        <RevealOnScroll as="section">
          <h2 className="font-heading text-xl font-bold">Recent chat</h2>
          <div className="mt-4 rounded-2xl border border-border bg-surface p-5">
            {recentFeed.length === 0 ? (
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <MessagesSquare size={18} aria-hidden="true" />
                </span>
                <p className="text-sm text-foreground-muted">Messages from your groups show up here. It&apos;s quiet for now.</p>
              </div>
            ) : (
              <ul className="space-y-4">
                {recentFeed.map((item) => (
                  <li key={item.id} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                      {(item.author?.name ?? "?").trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 text-sm">
                      <span className="block font-semibold">{item.author?.name ?? "Someone"}</span>
                      <span className="line-clamp-2 text-foreground-muted">{item.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </RevealOnScroll>
      </div>
    </div>
  );
}
