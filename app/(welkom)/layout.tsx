import type { ReactNode } from "react";

export default function WelkomLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)]">{children}</main>
  );
}
