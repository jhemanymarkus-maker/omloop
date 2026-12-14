"use client";

import { useRouter } from "next/navigation";
import { BackupTerugzetten } from "@/components/BackupTerugzetten";
import { beginschermGezien } from "@/components/Beginscherm";
import { Kaart, PaginaKop } from "@/components/Onderdelen";
import { nl } from "@/lib/i18n/nl";

// Voor als de app leeg is, bijvoorbeeld op een nieuwe telefoon.
export default function WelkomTerugzettenPagina() {
  const router = useRouter();
  return (
    <div className="pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <PaginaKop titel={nl.backup.terugzetten} terugNaar="/welkom" />
      <Kaart>
        <BackupTerugzetten
          opKlaar={() => {
            beginschermGezien();
            router.replace("/");
          }}
        />
      </Kaart>
    </div>
  );
}
