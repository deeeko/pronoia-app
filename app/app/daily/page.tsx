import Link from "next/link";
import { EmptyState } from "@/components/ui/states";

export default function DailyPage() {
  return (
    <EmptyState
      title="Daily"
      line="No activity, meals or sleep logged yet."
      action={
        <Link className="btn" href="/app">
          Back to Home
        </Link>
      }
    />
  );
}
