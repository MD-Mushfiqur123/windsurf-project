import Link from "next/link";
import { Button } from "../components/ui/button";

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Build, collaborate, and ship code faster</h1>
          <p className="text-lg text-slate-600">
            CodeCollab is a GitHub-like platform for hosting repositories, reviewing pull requests, and collaborating in
            real-time.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register">
              <Button size="lg">Get started</Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-2 text-lg font-semibold">Secure auth</h3>
          <p className="text-sm text-slate-600">JWT access + refresh tokens with email verification and password reset.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-2 text-lg font-semibold">Modern UI</h3>
          <p className="text-sm text-slate-600">Next.js App Router with Tailwind and shadcn-style components.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-2 text-lg font-semibold">Real-time ready</h3>
          <p className="text-sm text-slate-600">Socket.io already wired for upcoming notifications and collaboration.</p>
        </div>
      </section>
    </div>
  );
}
