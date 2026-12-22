"use client";

import {
  AuthShell,
  RegisterForm,
  useRedirectIfAuthenticated,
} from "@/features/auth";

export default function RegisterPage() {
  const { isCheckingAuth } = useRedirectIfAuthenticated("/");

  if (isCheckingAuth) {
    return null;
  }

  return (
    <AuthShell
      mode="register"
      title="Create your developer workspace"
      subtitle="Register once to provision tenant-isolated app keys, private channel secrets, and live consoles."
    >
      <RegisterForm />
    </AuthShell>
  );
}
