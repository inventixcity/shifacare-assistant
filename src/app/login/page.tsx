import { LoginForm } from "./login-form";
import { LoginVisual } from "./login-visual";

export const metadata = { title: "Sign in — ShifaCare" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <LoginVisual />
      <LoginForm />
    </main>
  );
}
