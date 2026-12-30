"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { XIcon } from "lucide-react";

const horas = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const minutos = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

export function TimePicker({ id, name, label }: { id: string; name: string; label: string }) {
  const [hora, setHora] = useState("");
  const [minuto, setMinuto] = useState("00");
  return <div className="flex min-w-0 items-center gap-1">
    <input type="hidden" name={name} value={hora ? `${hora}:${minuto}` : ""} />
    <Select value={hora} onValueChange={setHora}>
      <SelectTrigger id={id} aria-label={`${label}, horas`} className="min-w-0 flex-1">
        <SelectValue placeholder="HH" />
      </SelectTrigger>
      <SelectContent position="popper">{horas.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
    </Select>
    <span aria-hidden="true">:</span>
    <Select value={minuto} onValueChange={setMinuto} disabled={!hora}>
      <SelectTrigger aria-label={`${label}, minutos`} className="min-w-0 flex-1"><SelectValue /></SelectTrigger>
      <SelectContent position="popper">{minutos.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
    </Select>
    {hora && <Button type="button" variant="ghost" size="icon-sm" aria-label={`Limpiar ${label}`}
      onClick={() => { setHora(""); setMinuto("00"); }}><XIcon /></Button>}
  </div>;
}
