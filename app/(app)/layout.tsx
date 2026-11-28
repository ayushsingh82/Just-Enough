import { AppSidebar } from "@/components/app-sidebar";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="shell">
      <AppSidebar />
      <main className="main">{children}</main>
    </div>
  );
}
