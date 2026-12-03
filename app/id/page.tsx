import { Landing, landingMetadata } from "@/components/marketing/landing";
import { aboutId } from "@/data/landing";

export const metadata = landingMetadata(aboutId);

export default function Page() {
  return <Landing content={aboutId} />;
}
