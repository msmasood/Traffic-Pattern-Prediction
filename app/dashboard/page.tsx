import WorkspaceErrorBoundary from "@/components/providers/WorkspaceErrorBoundary";
import { FirebaseProvider } from "@/components/providers/FirebaseProvider";
import CommandWorkspace from "@/components/workspace/CommandWorkspace";
import { getTrafficStateSnapshot } from "@/lib/traffic";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const initialTraffic = getTrafficStateSnapshot();

  return (
    <WorkspaceErrorBoundary>
      <FirebaseProvider>
        <CommandWorkspace initialTraffic={initialTraffic} />
      </FirebaseProvider>
    </WorkspaceErrorBoundary>
  );
}
