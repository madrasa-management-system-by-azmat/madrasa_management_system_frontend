"use client";

import { PartyPopper } from "lucide-react";

export default function TaqreebNavHeader({
  title,
  subtitle,
  actions,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4 mb-6">
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
          <PartyPopper className="size-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {title || "تقریب و تقریبات"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {subtitle || "تقریبات کا انعقاد، طلبہ و اساتذہ ڈیوٹی کارڈز اور دعوتی کارڈز"}
          </p>
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
}

