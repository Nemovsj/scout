import type { Metadata, Viewport } from "next";
import { RoleProvider } from "@/components/product/role-context";
import { ProductShell } from "@/components/product/product-shell";
import { ToastProvider } from "@/components/product/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `${site.name} — Product`,
  description: `The signed-in ${site.name} network.`,
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
};

export default function ProductLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <RoleProvider>
      <ToastProvider>
        <ProductShell>{children}</ProductShell>
      </ToastProvider>
    </RoleProvider>
  );
}
