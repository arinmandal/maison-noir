import type { Metadata } from "next";
import { AuthPage } from "../auth-page";

export const metadata: Metadata = {
  title: "Sign in | Maison Noir",
  robots: { index: false, follow: false },
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthPage
      mode="sign-in"
      eyebrow="Account"
      title="Sign in"
      intro="Welcome back. Sign in to view your account."
      searchParams={searchParams}
    />
  );
}
