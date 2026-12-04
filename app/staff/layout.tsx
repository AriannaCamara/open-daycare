import { PanelSidebar } from "@/app/_components/panel-sidebar";

export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <div className="flex min-h-screen bg-cream">
      <PanelSidebar panel="staff" />
      {children}
    </div>
  );
}
