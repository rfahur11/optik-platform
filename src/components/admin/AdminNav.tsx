"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackageCheck, Eye, Glasses, Settings, LogIn } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useServerlessLiveSync } from "@/hooks/useServerlessLiveSync";

export function AdminNav() {
  const pathname = usePathname();
  const { locale } = useI18n();
  const isEn = locale === "en";

  useServerlessLiveSync({
    enabled: pathname !== "/admin/login",
    locale,
    showToasts: true,
  });

  const links = [
    { href: "/admin/orders", label: isEn ? "Orders & Lab" : "Pesanan & Lab", icon: PackageCheck },
    { href: "/admin/rx-queue", label: isEn ? "Rx Queue" : "Antrean Resep", icon: Eye },
    { href: "/admin/catalog", label: isEn ? "Catalog & Stock" : "Katalog & Stok", icon: Glasses },
    { href: "/admin/settings", label: isEn ? "White-Label" : "Pengaturan Toko", icon: Settings },
    { href: "/admin/login", label: isEn ? "Staff Sign In" : "Masuk Staff", icon: LogIn },
  ];

  return (
    <div className="border-b border-[#E5DDD0] bg-[#F5EFE6]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        {links.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#14532D] text-[#FAF8F5]"
                  : "bg-white text-[#133C2D] hover:bg-[#EAE1D3]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
