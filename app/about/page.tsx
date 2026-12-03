import { Landing, landingMetadata } from "@/components/marketing/landing";
import { aboutEn } from "@/data/landing";

export const metadata = landingMetadata(aboutEn);

export default function Page() {
  return <Landing content={aboutEn} />;
}
