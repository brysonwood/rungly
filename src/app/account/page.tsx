import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/AccountSettings";

export const metadata: Metadata = {
  title: "Account settings",
  description: "Manage your Rungly profile, bio, links, usage, and public controls portfolio.",
};

export default function AccountPage() {
  return <AccountSettings />;
}
