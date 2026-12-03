import { Landing, landingMetadata } from "@/components/marketing/landing";
import { onlineClipboardEn } from "@/data/landing";

export const metadata = landingMetadata(onlineClipboardEn);

export default function Page() {
  return <Landing content={onlineClipboardEn} />;
}
