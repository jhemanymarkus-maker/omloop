import type { ReactNode } from "react";
import { ProfielPoort } from "@/components/ProfielPoort";

export default function ZonderBalkLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full flex-col max-w-md px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <ProfielPoort>{children}</ProfielPoort>
    </main>
  );
}
