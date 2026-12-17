import { redirect } from "next/navigation";
import { getMyProfile } from "@/lib/data/profile";
import { resumePath } from "@/lib/joining";

/* /join picks up at the first needed step that is not done yet. */
export default async function JoinIndex() {
  const profile = await getMyProfile();
  redirect(resumePath(profile?.profile_steps_completed) ?? "/app");
}
