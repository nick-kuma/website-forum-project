
import Link from "next/link";

type SidebarProps = {
  activeItem?: string;
};

export default function Sidebar({
  activeItem = "Discussions",
}: SidebarProps) {
  const navigation = [
    { icon: "⌂", label: "Home", href: "/" },
    { icon: "▤", label: "Discussions", href: "/discussions" },
    { icon: "✎", label: "Editorials", href: "/editorials" },
    { icon: "⌘", label: "Roadmap & Resources", href: "/roadmap" },
    { icon: "◈", label: "Announcements", href: "/announcements" },
  ];

  return (
    <aside className="hidden lg:block">
      <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Navigation
      </p>

      <nav className="space-y-1">
        {navigation.map((item) => {
          const active = item.label === activeItem;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                active
                  ? "bg-blue-600/10 font-semibold text-blue-600"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
