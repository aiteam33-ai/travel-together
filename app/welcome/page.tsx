import type { Metadata } from "next";
import WelcomeExperience from "./WelcomeExperience";

export const metadata: Metadata = {
  title: { absolute: "Parikrama — Travel, together" },
  description: "Travel, together.",
  // A one-time intro screen; the homepage is the page to index.
  robots: { index: false, follow: true },
};

export default function WelcomePage() {
  return <WelcomeExperience />;
}
