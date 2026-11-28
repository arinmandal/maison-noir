import type { Metadata } from "next";
import { AuthPage } from "../auth-page";

export const metadata: Metadata = {
  title: "Create an account | Maison Noir",
  robots: { index: false, follow: false },
};

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <AuthPage
      mode="sign-up"
      eyebrow="Account"
      title="Create an account"
      intro="Join the Maison to keep your details in one place."
      searchParams={searchParams}
    />
  );
}
