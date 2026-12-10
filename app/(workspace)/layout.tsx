import { redirect } from "next/navigation";
import WorkspaceShell from "@/src/Components/workspace/WorkspaceShell";
import { getSessionUserId } from "@/src/lib/auth";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/sign-in");
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
