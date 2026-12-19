import { GuideVisitMarker } from "@/components/guides/guide-visit-marker";

export default function GuidesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GuideVisitMarker />
      {children}
    </>
  );
}
