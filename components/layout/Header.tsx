
import Link from "next/link";

export default function Header() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
            CP
          </div>

          <span className="text-lg font-bold tracking-tight">
            CP Hub
          </span>
        </Link>

        <span className="hidden text-sm text-muted-foreground sm:block">
          Competitive Programming Community
        </span>
      </div>
    </header>
  );
}
