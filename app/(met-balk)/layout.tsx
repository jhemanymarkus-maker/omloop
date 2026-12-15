import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { ProfielPoort } from "@/components/ProfielPoort";
import { ToevoegenProvider } from "@/components/ToevoegenProvider";

export default function MetBalkLayout({ children }: { children: ReactNode }) {
  return (
    <ProfielPoort>
      <ToevoegenProvider>
        <main
          className="mx-auto w-full max-w-md px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]"
          style={{ paddingBottom: "var(--balk-ruimte)" }}
        >
          {children}
        </main>
        <BottomNav />
      </ToevoegenProvider>
    </ProfielPoort>
  );
}
