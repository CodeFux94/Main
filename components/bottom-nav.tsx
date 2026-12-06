"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconCalendar, IconHome, IconReport, IconSettings, IconTrophy } from "./icons";

const ITEMS = [
  { href: "/", label: "Heute", Icon: IconHome },
  { href: "/kalender", label: "Kalender", Icon: IconCalendar },
  { href: "/erfolge", label: "Erfolge", Icon: IconTrophy },
  { href: "/berichte", label: "Berichte", Icon: IconReport },
  { href: "/einstellungen", label: "Einstellungen", Icon: IconSettings },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-loam-800 bg-loam-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:inset-x-auto md:inset-y-0 md:left-0 md:w-56 md:border-r md:border-t-0 md:pb-0"
    >
      <div className="hidden px-5 pb-6 pt-8 md:block">
        <div className="num text-3xl text-loam-50">
          ENDURO <span className="text-signal-500">ONE</span>
        </div>
        <div className="mt-1 text-xs text-loam-500">Saison 2027</div>
      </div>
      <ul className="mx-auto flex max-w-xl justify-around md:mx-0 md:max-w-none md:flex-col md:gap-1 md:px-3">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium md:flex-row md:gap-3 md:rounded-lg md:px-3 md:py-2.5 md:text-sm ${
                  active ? "text-loam-50 md:bg-loam-900" : "text-loam-500 hover:text-loam-200"
                }`}
              >
                {active && (
                  <span className="absolute inset-x-5 top-0 h-[3px] rounded-b bg-signal-500 md:inset-x-auto md:left-0 md:top-2.5 md:h-5 md:w-[3px] md:rounded-r md:rounded-bl-none" />
                )}
                <Icon width={22} height={22} className={active ? "text-signal-400" : ""} />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
