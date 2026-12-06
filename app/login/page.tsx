import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Anmelden" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <h1 className="num text-6xl text-loam-50">
          ENDURO <span className="text-signal-500">ONE</span>
        </h1>
        <p className="mt-2 text-sm text-loam-400">Saison 2027 · persönlicher Trainingsplan</p>
      </div>
      <LoginForm />
    </main>
  );
}
