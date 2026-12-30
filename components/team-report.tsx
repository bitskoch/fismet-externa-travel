"use client";

import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { Modal, TIPOS, type Tipo } from "@/components/absence-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { descargarReporteEquipo, type PeriodoEquipo } from "@/lib/reporte-equipo";

function periodoInicial(): PeriodoEquipo {
  const hoy = new Date();
  const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  return { desde: fecha.slice(0, 8) + "01", hasta: fecha, tipo: "todos" };
}

export function ReporteEquipo({ onClose }: { onClose: () => void }) {
  const [periodo, setPeriodo] = useState(periodoInicial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!periodo.desde || !periodo.hasta || periodo.hasta < periodo.desde) {
      setError("Selecciona un período válido.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await descargarReporteEquipo(periodo);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el archivo Excel.");
    } finally { setBusy(false); }
  }

  return <Modal title="Reporte del equipo" subtitle="Descarga un Excel con una hoja por usuario." onClose={onClose} busy={busy}>
    <form onSubmit={generar} className="grid gap-4 py-3">
      <fieldset disabled={busy} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid min-w-0 gap-2"><Label>Desde</Label>
            <DatePicker label="Desde" value={periodo.desde} disabled={busy} onChange={(desde) => setPeriodo({ ...periodo, desde, hasta: periodo.hasta < desde ? desde : periodo.hasta })} /></div>
          <div className="grid min-w-0 gap-2"><Label>Hasta</Label>
            <DatePicker label="Hasta" value={periodo.hasta} min={periodo.desde} disabled={busy} onChange={(hasta) => setPeriodo({ ...periodo, hasta })} /></div>
        </div>
        <div className="grid gap-2"><Label>Tipo de ausencia</Label>
          <Select value={periodo.tipo} disabled={busy} onValueChange={(tipo) => setPeriodo({ ...periodo, tipo: tipo as PeriodoEquipo["tipo"] })}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todos">Todos los tipos</SelectItem>
              {(Object.keys(TIPOS) as Tipo[]).map((t) => <SelectItem key={t} value={t}>{TIPOS[t]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground">Se incluyen todos los usuarios y sus registros dentro del período seleccionado.</p>
      </fieldset>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
        <Button type="submit" disabled={busy}><FileSpreadsheet /> {busy ? "Generando…" : "Descargar Excel"}</Button>
      </DialogFooter>
    </form>
  </Modal>;
}
