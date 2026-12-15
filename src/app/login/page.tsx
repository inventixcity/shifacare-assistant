import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { LoginVisual } from "./login-visual";

export const metadata = { title: "Sign in — ShifaCare" };

export const dynamic = "force-dynamic";

const HOME = { PATIENT: "/patient", RECEPTION: "/reception", DOCTOR: "/doctor" } as const;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(HOME[session.role]);
  return (
    <main className="grid min-h-[100svh] lg:grid-cols-2">
      <LoginVisual />
      <LoginForm />
    </main>
  );
}
