import type { Metadata } from "next";
import { PanelSidebar } from "@/app/_components/panel-sidebar";

// Panel autenticado: no se indexa (SPEC 34).
export const metadata: Metadata = {
  robots: { index: false },
};

export default function FamilyLayout({ children }: LayoutProps<"/family">) {
  return (
    <div className="flex min-h-screen bg-cream">
      <PanelSidebar panel="family" />
      {children}
    </div>
  );
}
