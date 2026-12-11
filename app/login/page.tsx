import WorkspaceErrorBoundary from "@/components/providers/WorkspaceErrorBoundary";
import { FirebaseProvider } from "@/components/providers/FirebaseProvider";
import LoginView from "@/components/auth/LoginView";

export default function LoginPage() {
  return (
    <WorkspaceErrorBoundary>
      <FirebaseProvider>
        <LoginView redirectOnAuth />
      </FirebaseProvider>
    </WorkspaceErrorBoundary>
  );
}
