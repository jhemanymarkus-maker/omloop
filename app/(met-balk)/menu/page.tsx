import Link from "next/link";
import { IconGrafiek, IconKalender, IconPijlRechts, IconReis, IconSchuifjes, IconSlot } from "@/components/Iconen";
import { PaginaKop } from "@/components/Onderdelen";
import { nl } from "@/lib/i18n/nl";

const REGELS = [
  { href: "/overzicht", titel: nl.menu.overzicht, uitleg: nl.menu.overzichtUitleg, Icon: IconGrafiek, premium: false, kleur: "kaart-oranje" },
  { href: "/reiskosten", titel: nl.menu.reiskosten, uitleg: nl.menu.reiskostenUitleg, Icon: IconReis, premium: false, kleur: "kaart-roze" },
  { href: "/agenda", titel: nl.menu.agenda, uitleg: nl.menu.agendaUitleg, Icon: IconKalender, premium: false, kleur: "kaart-blauw" },
  { href: "/instellingen", titel: nl.menu.instellingen, uitleg: nl.menu.instellingenUitleg, Icon: IconSchuifjes, premium: false, kleur: "kaart-paars" },
];

export default function MenuPagina() {
  return (
    <>
      <PaginaKop titel={nl.menu.titel} />
      <ul className="glasrand glaskaart overflow-hidden rounded-[32px] border border-rand">
        {REGELS.map(({ href, titel, uitleg, Icon, premium, kleur }) => (
          <li key={href} className="border-b border-rand last:border-b-0">
            <Link href={href} className="indrukbaar flex min-h-[72px] items-center gap-3 px-4 py-3">
              <span aria-hidden="true" className={`kaart-kleur ${kleur} grid size-11 shrink-0 place-items-center rounded-2xl border`}>
                <Icon width={22} height={22} />
              </span>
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
