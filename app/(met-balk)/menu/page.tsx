import Link from "next/link";
import { IconGrafiek, IconKalender, IconPijlRechts, IconReis, IconSchuifjes, IconSlot } from "@/components/Iconen";
import { PaginaKop } from "@/components/Onderdelen";
import { nl } from "@/lib/i18n/nl";

const REGELS = [
  { href: "/overzicht", titel: nl.menu.overzicht, uitleg: nl.menu.overzichtUitleg, Icon: IconGrafiek, premium: false },
  { href: "/reiskosten", titel: nl.menu.reiskosten, uitleg: nl.menu.reiskostenUitleg, Icon: IconReis, premium: false },
  { href: "/agenda", titel: nl.menu.agenda, uitleg: nl.menu.agendaUitleg, Icon: IconKalender, premium: false },
  { href: "/instellingen", titel: nl.menu.instellingen, uitleg: nl.menu.instellingenUitleg, Icon: IconSchuifjes, premium: false },
];

export default function MenuPagina() {
  return (
    <>
      <PaginaKop titel={nl.menu.titel} />
      <ul className="overflow-hidden rounded-[1.75rem] border border-rand bg-kaart">
        {REGELS.map(({ href, titel, uitleg, Icon, premium }) => (
          <li key={href} className="border-b border-rand last:border-b-0">
            <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3">
              <Icon width={24} height={24} className="shrink-0 text-tekst-zacht" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-semibold">
                  {titel}
                  {premium && (
                    <>
                      <IconSlot width="1rem" height="1rem" className="shrink-0 text-primair-tekst" />
                      <span className="sr-only">{nl.algemeen.premium}</span>
                    </>
                  )}
                </span>
                <span className="block text-sm text-tekst-zacht">{uitleg}</span>
              </span>
              <IconPijlRechts width={20} height={20} className="shrink-0 text-tekst-zacht" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
