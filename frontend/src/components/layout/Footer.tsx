import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
        <div>© {new Date().getFullYear()} CodeCollab</div>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-slate-900">
            Home
          </Link>
          <Link href="/login" className="hover:text-slate-900">
            Login
          </Link>
          <Link href="/register" className="hover:text-slate-900">
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}
