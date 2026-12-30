"use client";

import { useState } from "react";
import { Icon } from "@/components/abroad-icons";
import { FilePicker, Modal, TIPOS, type Tipo } from "@/components/absence-dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { BUCKET, borrarComprobante, subirComprobantes, type ArchivoComprobante } from "@/lib/viaticos";

export type Comprobante = { id: string; ruta_imagen: string; descripcion: string | null };
export type Ausencia = {
  id: string; tipo: Tipo; fecha_inicio: string; fecha_fin: string; destino: string | null;
  hora_inicio: string | null; hora_fin: string | null; motivo: string | null; user_id: string;
  usuarios: { alias: string } | null;
  comprobantes: Comprobante[];
};

export function fechaLegible(fecha: string) {
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(fecha + "T12:00:00Z"));
}

export function DetalleAusencia({ ausencia: a, uid, admin, onClose, onChanged }: {
  ausencia: Ausencia; uid: string; admin: boolean; onClose: () => void; onChanged: (message: string) => void;
}) {
  const [files, setFiles] = useState<ArchivoComprobante[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [borrarId, setBorrarId] = useState("");
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);
  const propio = !admin && a.user_id === uid;
  async function abrir(c: Comprobante) {
    setError("");
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(c.ruta_imagen, 120);
    if (error || !data) setError("No se pudo abrir el comprobante.");
    else setLink({ id: c.id, url: data.signedUrl });
  }
  async function subir() {
    setBusy(true); setError("");
    try {
      const pending = await subirComprobantes(uid, a.id, files);
      setFiles(pending);
      if (pending.length) setError("Algunos archivos no se pudieron subir. Intenta de nuevo.");
      onChanged(pending.length ? "Comprobantes pendientes de subir." : "Comprobantes guardados.");
    } catch { setError("No se pudieron subir los archivos."); }
    finally { setBusy(false); }
  }
  async function quitar(c: Comprobante) {
    setBusy(true); setError("");
    try {
      if (!await borrarComprobante(c.id, c.ruta_imagen)) setError("No se pudo eliminar el comprobante.");
      else { setBorrarId(""); setLink(null); onChanged("Comprobante eliminado."); }
    } catch { setError("No se pudo eliminar el comprobante."); }
    finally { setBusy(false); }
  }
  async function eliminar() {
    setBusy(true); setError("");
    try {
      for (const c of a.comprobantes) {
        if (!await borrarComprobante(c.id, c.ruta_imagen)) {
          setError("No se pudieron eliminar todos los comprobantes. Intenta de nuevo.");
          onChanged("Revisa los comprobantes pendientes.");
          return;
        }
      }
      const { error } = await supabase.from("ausencias").delete().eq("id", a.id).eq("user_id", uid);
      if (error) { setError("No se pudo eliminar la ausencia."); onChanged("Revisa la ausencia."); return; }
      onChanged("Ausencia eliminada."); onClose();
    } catch { setError("No se pudo eliminar la ausencia."); }
    finally { setBusy(false); }
  }
  return <Modal title={TIPOS[a.tipo]} subtitle={admin ? a.usuarios?.alias || "Detalle de ausencia" : "Detalle de tu ausencia"} onClose={onClose} busy={busy}>
    <div className="grid gap-4 py-3">
      <div className="grid gap-4">
        {a.destino && <div className="grid gap-1"><span className="text-xs text-muted-foreground">Destino</span><span className="text-lg font-medium">{a.destino}</span></div>}
        <div className="grid grid-cols-2 gap-3">
          <div className="grid min-w-0 gap-1"><span className="text-xs text-muted-foreground">Desde</span><span className="text-xl font-medium uppercase">{fechaLegible(a.fecha_inicio)} {a.hora_inicio?.slice(0, 5)}</span></div>
          <div className="grid min-w-0 gap-1"><span className="text-xs text-muted-foreground">Hasta</span><span className="text-xl font-medium uppercase">{fechaLegible(a.fecha_fin)} {a.hora_fin?.slice(0, 5)}</span></div>
        </div>
      </div>
      {a.motivo && <div className="grid gap-1"><span className="text-sm font-medium">Motivo</span><p className="break-words text-sm text-muted-foreground">{a.motivo}</p></div>}
      {a.tipo === "viaje" && <>
        <div className="grid gap-2"><span className="text-sm font-medium">Comprobantes</span>
          {!a.comprobantes.length && <p className="text-sm text-muted-foreground">Todavía no hay comprobantes.</p>}
          {a.comprobantes.map((c, i) => <div className="flex items-center gap-2 rounded-lg border bg-muted p-2" key={c.id}>
            <Icon name="file" className="shrink-0" /><div className="min-w-0 flex-1 text-sm"><p>Comprobante {i + 1}</p>
              {c.descripcion && <p className="break-words text-muted-foreground">{c.descripcion}</p>}</div>
            <Button variant="ghost" size="sm" type="button" onClick={() => abrir(c)}>Ver</Button>
            {propio && <Button variant="ghost" size="sm" type="button" disabled={busy} onClick={() => setBorrarId(c.id)}>Quitar</Button>}
          </div>)}
          {link && <a className="text-sm font-medium text-primary underline" href={link.url} target="_blank" rel="noopener noreferrer">Abrir comprobante en otra pestaña</a>}
          {borrarId && <Alert variant="destructive"><AlertDescription>¿Quitar este comprobante?
            <div className="mt-2 flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setBorrarId("")}>Cancelar</Button>
              <Button type="button" variant="destructive" disabled={busy} onClick={() => { const c = a.comprobantes.find((x) => x.id === borrarId); if (c) quitar(c); }}>Quitar</Button></div>
          </AlertDescription></Alert>}
        </div>
        {propio && <><FilePicker files={files} setFiles={setFiles} disabled={busy} />
          {files.length > 0 && <Button type="button" disabled={busy} onClick={subir}>{busy ? "Subiendo…" : "Guardar comprobantes"}</Button>}</>}
      </>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {confirmar && <Alert variant="destructive"><AlertDescription>Se eliminarán la ausencia y sus comprobantes. ¿Continuar?
        <div className="mt-2 flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmar(false)}>Cancelar</Button>
          <Button type="button" variant="destructive" disabled={busy} onClick={eliminar}>{busy ? "Eliminando…" : "Sí, eliminar"}</Button></div>
      </AlertDescription></Alert>}
    </div>
    <DialogFooter>
      {propio && !confirmar && <Button type="button" variant="destructive" onClick={() => setConfirmar(true)}>Eliminar ausencia</Button>}
      <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cerrar</Button>
    </DialogFooter>
  </Modal>;
}
