import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/server/http/currentAccount";
import { AuthForm } from "./AuthForm";

export const metadata: Metadata = { title: "Logowanie" };

export default async function LoginPage() {
  if (await getCurrentAccount()) redirect("/");
  return <AuthForm />;
}
