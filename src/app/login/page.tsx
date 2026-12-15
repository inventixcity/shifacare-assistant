import { LoginForm } from "./login-form";
import { LoginVisual } from "./login-visual";

export const metadata = { title: "Sign in — ShifaCare" };

export default function LoginPage() {
  return (
    <main className="grid min-h-[100svh] lg:grid-cols-2">
      <LoginVisual />
      <LoginForm />
    </main>
  );
}
