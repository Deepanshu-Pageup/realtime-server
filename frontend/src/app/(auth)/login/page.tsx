"use client";

import {
  AuthShell,
  LoginForm,
  useRedirectIfAuthenticated,
} from "@/features/auth";

export default function LoginPage() {
  const { isCheckingAuth } = useRedirectIfAuthenticated("/");

  if (isCheckingAuth) {
    return null;
  }

  return (
    <AuthShell
      mode="login"
      title="Real-time channels for your apps"
      subtitle="Sign in to manage project credentials, inspect live WebSocket frames, and trigger test events."
    >
      <LoginForm />
    </AuthShell>
  );
}
