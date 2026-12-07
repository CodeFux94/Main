import { BottomNav } from "@/components/bottom-nav";

/**
 * Handy: Spalte aus Inhalt und Leiste. Die Leiste klebt unten am Bildschirm (sticky) und liegt im
 * normalen Seitenfluss, statt über "fixed" am Fenster zu hängen. Das vermeidet das Hochrutschen der Leiste
 * in iOS-Web-Apps. Desktop: Seitenleiste links, fest.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col md:block">
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-8 pt-[calc(1rem+env(safe-area-inset-top))] md:max-w-none md:pb-10 md:pl-60 md:pr-6 lg:pr-10">
        <div className="mx-auto max-w-3xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
