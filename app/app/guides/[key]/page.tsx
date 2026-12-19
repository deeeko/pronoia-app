import { notFound } from "next/navigation";
import { HowToGuideView } from "@/components/guides/how-to-guide";
import { getHowToGuide } from "@/lib/guides";

export default async function HowToGuidePage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const guide = getHowToGuide(key);
  if (!guide) notFound();
  return <HowToGuideView guide={guide} />;
}
