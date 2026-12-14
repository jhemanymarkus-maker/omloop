import type { ReactNode, SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

function Basis({ children, ...props }: Props & { children: ReactNode }) {
  return (
    <svg
      width="1.5rem"
      height="1.5rem"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconHome = (p: Props) => (
  <Basis {...p}>
    <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
  </Basis>
);

export const IconKalender = (p: Props) => (
  <Basis {...p}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
    <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
  </Basis>
);

export const IconPlus = (p: Props) => (
  <Basis strokeWidth="2.4" {...p}>
    <path d="M12 5v14M5 12h14" />
  </Basis>
);

export const IconLogboek = (p: Props) => (
  <Basis {...p}>
    <path d="M6 3.5h11a2 2 0 0 1 2 2V20H7.5A2.5 2.5 0 0 1 5 17.5v-13a1 1 0 0 1 1-1Z" />
    <path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H19M9 7.5h6M9 11h4" />
  </Basis>
);

export const IconMenu = (p: Props) => (
  <Basis {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Basis>
);

export const IconKruis = (p: Props) => (
  <Basis {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Basis>
);

export const IconPijlLinks = (p: Props) => (
  <Basis {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Basis>
);

export const IconPijlRechts = (p: Props) => (
  <Basis {...p}>
    <path d="M9 5l7 7-7 7" />
  </Basis>
);

export const IconCamera = (p: Props) => (
  <Basis {...p}>
    <path d="M4 8.5a1.5 1.5 0 0 1 1.5-1.5H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
    <circle cx="12" cy="13" r="3.5" />
  </Basis>
);

export const IconAfbeelding = (p: Props) => (
  <Basis {...p}>
    <rect x="4" y="4.5" width="16" height="15" rx="2.5" />
    <circle cx="9" cy="9.5" r="1.5" />
    <path d="m4.5 17 4.5-4 3 2.5 3.5-3.5 4 4" />
  </Basis>
);

export const IconPotlood = (p: Props) => (
  <Basis {...p}>
    <path d="M4 20l1-4.5L16 4.5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z" />
    <path d="m14 6.5 3.5 3.5" />
  </Basis>
);

export const IconSlot = (p: Props) => (
  <Basis {...p}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </Basis>
);

export const IconGrafiek = (p: Props) => (
  <Basis {...p}>
    <path d="M6 19v-5M12 19V6M18 19v-9M3.5 21h17" />
  </Basis>
);

export const IconEuro = (p: Props) => (
  <Basis {...p}>
    <path d="M18 6.5A7 7 0 0 0 7 12a7 7 0 0 0 11 5.5M4.5 10.5h9M4.5 13.5h8" />
  </Basis>
);

export const IconSchuifjes = (p: Props) => (
  <Basis {...p}>
    <path d="M4 8h9M18 8h2M4 16h2M11 16h9" />
    <circle cx="15.5" cy="8" r="2.5" />
    <circle cx="8.5" cy="16" r="2.5" />
  </Basis>
);

export const IconReis = (p: Props) => (
  <Basis {...p}>
    <rect x="6" y="3.5" width="12" height="14" rx="3" />
    <path d="M6 11.5h12M9 20.5l1.5-3M15 20.5l-1.5-3" />
  </Basis>
);

export const IconLogo = (p: Props) => (
  <svg width="2.5rem" height="2.5rem" viewBox="0 0 64 64" fill="none" aria-hidden="true" {...p}>
    {/* Precies in het midden: van de bovenkant van de stip tot de onderkant van de ring. */}
    <circle cx="32" cy="34" r="23" stroke="var(--primair-tekst)" strokeWidth="6" />
    <path d="M22 34h20" stroke="var(--primair-tekst)" strokeWidth="6" strokeLinecap="round" />
    <circle cx="32" cy="10" r="6" fill="var(--primair-tekst)" />
  </svg>
);
