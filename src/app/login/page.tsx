import type { Metadata } from "next";
import { LoginForm } from "@/components/account/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Rungly account and continue your controls engineering practice.",
};

export default function LoginPage() {
  return <LoginForm />;
}
