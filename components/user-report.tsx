"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/abroad-icons";
import { Modal, TIPOS, type Tipo } from "@/components/absence-dialog";
import { fechaLegible } from "@/components/absence-details";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/lib/supabase";

type FilaReporte = {
  id: string; tipo: Tipo; fecha_inicio: string; fecha_fin: string;
  hora_inicio: string | null; hora_fin: string | null; destino: string | null; motivo: string | null;
};
type Periodo = { desde: string; hasta: string; tipo: "todos" | Tipo };
type Reporte = { periodo: Periodo; filas: FilaReporte[] };

function periodoInicial(): Periodo {
  const hoy = new Date();
  const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  return { desde: fecha.slice(0, 8) + "01", hasta: fecha, tipo: "todos" };
}

function rangoFecha(fecha: string, hora: string | null) {
  return fechaLegible(fecha) + (hora ? ` · ${hora.slice(0, 5)}` : "");
}

function celdaCsv(value: string) {
  // Evita que las hojas de cálculo interpreten texto del usuario como fórmulas.
  const seguro = /^[\s\t\r\n]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + seguro.replace(/"/g, '""') + '"';
}

function descargarCsv(reporte: Reporte) {
  const encabezados = ["Tipo", "Fecha de inicio", "Hora de inicio", "Fecha de fin", "Hora de fin", "Destino", "Motivo"];
  const filas = reporte.filas.map((f) => [
    TIPOS[f.tipo], f.fecha_inicio, f.hora_inicio?.slice(0, 5) || "", f.fecha_fin,
    f.hora_fin?.slice(0, 5) || "", f.destino || "", f.motivo || "",
  ]);
  const csv = "\uFEFF" + [encabezados, ...filas].map((f) => f.map(celdaCsv).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `mis-ausencias-${reporte.periodo.desde}-${reporte.periodo.hasta}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ContenidoReporte({ nombre, reporte }: { nombre: string; reporte: Reporte }) {
  return <div className="grid gap-4">
    <div className="grid gap-1"><p className="text-xs font-semibold tracking-widest text-muted-foreground">REPORTE PERSONAL</p>
      <h3 className="text-xl font-semibold">{nombre}</h3>
      <p className="text-sm text-muted-foreground">{fechaLegible(reporte.periodo.desde)} al {fechaLegible(reporte.periodo.hasta)}</p>
    </div>
    {reporte.filas.length ? <Table>
      <TableHeader><TableRow><TableHead>Tipo</TableHead><TableHead>Desde</TableHead><TableHead>Hasta</TableHead><TableHead>Destino / motivo</TableHead></TableRow></TableHeader>
      <TableBody>{reporte.filas.map((f) => <TableRow key={f.id}>
        <TableCell>{TIPOS[f.tipo]}</TableCell><TableCell>{rangoFecha(f.fecha_inicio, f.hora_inicio)}</TableCell>
        <TableCell>{rangoFecha(f.fecha_fin, f.hora_fin)}</TableCell><TableCell>{[f.destino, f.motivo].filter(Boolean).join(" · ") || "—"}</TableCell>
      </TableRow>)}</TableBody>
    </Table> : <p className="text-sm text-muted-foreground">No hay registros en el período seleccionado.</p>}
  </div>;
}

export function ReporteUsuario({ uid, nombre, onClose }: { uid: string; nombre: string; onClose: () => void }) {
  const [periodo, setPeriodo] = useState<Periodo>(periodoInicial);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function cambiar(next: Periodo) { setPeriodo(next); setReporte(null); setError(""); }
  async function generar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!periodo.desde || !periodo.hasta) { setError("Selecciona las dos fechas del período."); return; }
    if (periodo.hasta < periodo.desde) { setError("La fecha final debe ser igual o posterior a la inicial."); return; }
    setBusy(true); setError(""); setReporte(null);
    try {
      const filas: FilaReporte[] = [];
      const size = 500;
      for (let offset = 0; ; offset += size) {
        let query = supabase.from("ausencias")
          .select("id, tipo, fecha_inicio, fecha_fin, hora_inicio, hora_fin, destino, motivo")
          .eq("user_id", uid).lte("fecha_inicio", periodo.hasta).gte("fecha_fin", periodo.desde)
          .order("fecha_inicio", { ascending: true }).order("id", { ascending: true })
          .range(offset, offset + size - 1);
        if (periodo.tipo !== "todos") query = query.eq("tipo", periodo.tipo);
        const { data, error: consulta } = await query;
        if (consulta || !data) { setError("No se pudo generar el reporte. Intenta de nuevo."); return; }
        filas.push(...data as FilaReporte[]);
        if (data.length < size) break;
      }
      setReporte({ periodo: { ...periodo }, filas });
    } catch { setError("No se pudo conectar para generar el reporte."); }
    finally { setBusy(false); }
  }
  return <>
    <Modal wide title="Generar mi reporte" subtitle="Selecciona un período para consultar y descargar tus ausencias." onClose={onClose} busy={busy}>
      <form onSubmit={generar} className="py-3">
        <fieldset disabled={busy} className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid min-w-0 gap-2"><Label>Desde</Label><DatePicker label="Desde" value={periodo.desde} disabled={busy}
              onChange={(desde) => cambiar({ ...periodo, desde, hasta: periodo.hasta < desde ? desde : periodo.hasta })} /></div>
            <div className="grid min-w-0 gap-2"><Label>Hasta</Label><DatePicker label="Hasta" min={periodo.desde} value={periodo.hasta} disabled={busy}
              onChange={(hasta) => cambiar({ ...periodo, hasta })} /></div>
          </div>
          <div className="grid gap-2"><Label>Tipo de ausencia</Label>
            <Select value={periodo.tipo} disabled={busy} onValueChange={(tipo) => cambiar({ ...periodo, tipo: tipo as Periodo["tipo"] })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>
                <SelectItem value="todos">Todos los tipos</SelectItem>
                {(Object.keys(TIPOS) as Tipo[]).map((t) => <SelectItem value={t} key={t}>{TIPOS[t]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-muted-foreground">Se incluyen tus registros que coincidan total o parcialmente con el período.</p>
          <Button type="submit" className="justify-self-start" disabled={busy}><Icon name="file" /> {busy ? "Generando…" : "Generar reporte"}</Button>
        </fieldset>
      </form>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {reporte && <div className="border-t pt-4" aria-live="polite"><ContenidoReporte nombre={nombre} reporte={reporte} /></div>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cerrar</Button>
        {reporte && <>
          <Button type="button" variant="outline" onClick={() => window.print()}>Imprimir / PDF</Button>
          <Button type="button" onClick={() => descargarCsv(reporte)}>Descargar CSV</Button>
        </>}
      </DialogFooter>
    </Modal>
    {reporte && createPortal(<section className="hidden p-4 print:block"><h1 className="mb-4 text-2xl font-bold">Reporte de ausencias</h1>
      <ContenidoReporte nombre={nombre} reporte={reporte} /></section>, document.body)}
  </>;
}
