"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { IconEuro, IconHome, IconKalender, IconMenu, IconPlus } from "@/components/Iconen";
import { useToevoegen } from "@/components/ToevoegenProvider";
import { nl } from "@/lib/i18n/nl";

type Item = {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  actief: (pad: string) => boolean;
};

const MENU_PADEN = ["/menu", "/overzicht", "/reiskosten", "/instellingen", "/agenda"];

const LINKS: Item[] = [
  { href: "/", label: nl.nav.home, Icon: IconHome, actief: (p) => p === "/" },
  { href: "/kalender", label: nl.nav.kalender, Icon: IconKalender, actief: (p) => p === "/kalender" },
];

const RECHTS: Item[] = [
  { href: "/verdiensten", label: nl.nav.verdiensten, Icon: IconEuro, actief: (p) => p === "/verdiensten" },
  { href: "/menu", label: nl.nav.menu, Icon: IconMenu, actief: (p) => MENU_PADEN.includes(p) },
];

function NavLink({ item, pad }: { item: Item; pad: string }) {
  const actief = item.actief(pad);
  return (
    <Link
      href={item.href}
      aria-current={actief ? "page" : undefined}
      className={`indrukbaar flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[min(0.6875rem,11px,3.4vw)] leading-tight font-medium whitespace-nowrap ${
        actief ? "bg-tekst/16 text-tekst" : "text-tekst-zacht"
      }`}
    >
      <item.Icon width={24} height={24} />
      <span>{item.label}</span>
    </Link>
  );
}

export function BottomNav() {
  const pad = usePathname();
  const openToevoegen = useToevoegen();

  return (
    // De achtergrond onder de balk is dicht, zodat er geen inhoud onderdoor schijnt.
    // De balk groeit bewust niet mee met grotere tekst (net als bij iPhone-apps),
    // anders passen de vijf vakken niet meer naast elkaar.
    <div
      data-onderbalk
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 bg-gradient-to-t from-bg from-60% to-transparent px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
    >
      <nav
        aria-label={nl.nav.label}
        className="glasrand pointer-events-auto mx-auto grid h-[var(--balk-hoogte)] max-w-md grid-cols-5 items-center rounded-full border border-rand bg-kaart/80 px-1.5 shadow-2xl shadow-black/30 backdrop-blur-xl"
      >
        {LINKS.map((item) => (
          <NavLink key={item.href} item={item} pad={pad} />
        ))}
        <button
          type="button"
          onClick={openToevoegen}
          aria-label={nl.nav.toevoegen}
          className="indrukbaar mx-auto grid size-[52px] place-items-center rounded-full bg-knop text-op-knop"
        >
          <IconPlus width={24} height={24} />
        </button>
        {RECHTS.map((item) => (
          <NavLink key={item.href} item={item} pad={pad} />
        ))}
      </nav>
    </div>
  );
}
