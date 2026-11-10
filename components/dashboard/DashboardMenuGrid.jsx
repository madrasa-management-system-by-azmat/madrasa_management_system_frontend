"use client";

import Link from "next/link";

import { useAuthContext } from "@/context/AuthContext";
import { getDashboardNavigation } from "@/lib/dashboardNavigation";

const iconTones = [
  "bg-primary/10 text-primary",
  "bg-success/10 text-success",
  "bg-warning/10 text-warning",
  "bg-info/10 text-info",
  "bg-destructive/10 text-destructive",
];

export default function DashboardMenuGrid({ hideHeading = false }) {
  const { user, isSuperAdmin } = useAuthContext();
  const items = getDashboardNavigation(user, isSuperAdmin);

  return (
    <section aria-labelledby="main-menu-heading">
      {!hideHeading && (
        <div className="mb-5">
          <p className="text-sm font-medium text-primary">مرکزی مینیو</p>
          <h2
            id="main-menu-heading"
            className="mt-1 text-xl font-bold sm:text-2xl"
          >
            انتظامی شعبہ منتخب کریں
          </h2>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6">
        {items.map(({ label, description, icon: Icon, href }, index) => (
          <Link
            key={href}
            href={href}
            className="group -mt-px -mr-px flex aspect-square items-center justify-center border border-border/70 bg-card p-4 transition-colors duration-200 first:mt-0 hover:relative hover:z-10 hover:border-primary/40 hover:bg-muted/40 focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5"
          >
            <span className="flex h-full w-full flex-col items-center justify-center gap-3 text-center">
              <span
                className={`grid size-12 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 sm:size-14 ${iconTones[index % iconTones.length]}`}
              >
                <Icon className="size-6 sm:size-7" aria-hidden="true" />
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
      </div>
    </section>
  );
}
