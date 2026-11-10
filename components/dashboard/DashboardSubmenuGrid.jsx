"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { useAuthContext } from "@/context/AuthContext";
import { moduleSubmenus } from "@/lib/dashboardNavigation";

export default function DashboardSubmenuGrid({ moduleKey }) {
  const { user, isSuperAdmin } = useAuthContext();
  const menu = moduleSubmenus[moduleKey];

  if (
    !menu ||
    isSuperAdmin ||
    (menu.roles && !menu.roles.includes(user?.role))
  ) {
    return (
      <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-destructive">
        یہ مینیو دستیاب نہیں ہے۔
      </section>
    );
  }

  const Icon = menu.icon;

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Icon className="size-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-primary">ذیلی مینیو</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              {menu.label}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {menu.description}
            </p>
          </div>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 self-start rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          مرکزی مینیو
        </Link>
      </header>

      <section
        className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6"
        aria-label={`${menu.label} مینیو`}
      >
        {menu.items.map(({ label, description, icon: ItemIcon, href }) => (
          <Link
            key={href}
            href={href}
            className="group -mt-px -mr-px flex aspect-square items-center justify-center border border-border/70 bg-card p-4 transition-colors duration-200 first:mt-0 hover:relative hover:z-10 hover:border-primary/40 hover:bg-muted/40 focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5"
          >
            <span className="flex h-full w-full flex-col items-center justify-center gap-3 text-center">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105 sm:size-14">
                <ItemIcon className="size-6 sm:size-7" aria-hidden="true" />
              </span>
              <span className="line-clamp-2 text-lg font-bold leading-7 text-foreground sm:text-xl">
                {label}
              </span>
              <span className="line-clamp-2 max-w-44 text-xs leading-5 text-muted-foreground sm:text-sm">
                {description}
              </span>
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
