"use client";

import { useState } from "react";
import { es } from "date-fns/locale";
import { CalendarIcon, XIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function aFecha(value?: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function aTexto(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function DatePicker({ value, onChange, label, min, disabled = false, allowClear = false, transparent = false }: {
  value: string; onChange: (value: string) => void; label: string; min?: string; disabled?: boolean; allowClear?: boolean; transparent?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = aFecha(value);
  const minDate = aFecha(min);
  return <div className="flex min-w-0 items-center gap-1">
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled} aria-label={`${label}: ${selected ? selected.toLocaleDateString("es") : "Seleccionar fecha"}`}
          className={`w-full min-w-0 justify-start font-normal ${transparent ? "bg-transparent shadow-none dark:bg-transparent" : ""}`}>
          <CalendarIcon className="text-primary" />
          <span className={selected ? "truncate" : "truncate text-muted-foreground"}>{selected
            ? new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" }).format(selected)
            : "Seleccionar fecha"}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(23rem,calc(100vw-2rem))] p-3">
        <p className="mb-3 border-b pb-3 text-sm font-semibold">{label}</p>
        <Calendar mode="single" locale={es} weekStartsOn={1} selected={selected}
          className="w-full p-0 [--cell-size:clamp(2rem,9vw,2.65rem)]"
          classNames={{
            root: "w-full",
            months: "relative flex w-full flex-col",
            month: "flex w-full flex-col gap-3",
            month_grid: "w-full table-fixed border-collapse",
            weekdays: "flex w-full",
            weekday: "flex-1 text-center text-xs text-muted-foreground",
            week: "mt-1 flex w-full",
            day: "relative flex flex-1 justify-center p-0 text-center",
          }}
          defaultMonth={selected || (minDate && minDate > new Date() ? minDate : new Date())}
          disabled={minDate ? { before: minDate } : undefined}
          onSelect={(date) => { if (date) { onChange(aTexto(date)); setOpen(false); } }} />
      </PopoverContent>
    </Popover>
    {allowClear && value && <Button type="button" variant="ghost" size="icon" disabled={disabled}
      aria-label={`Quitar ${label}`} onClick={() => onChange("")}><XIcon /></Button>}
  </div>;
}
