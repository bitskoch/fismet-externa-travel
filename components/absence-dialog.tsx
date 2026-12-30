"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/abroad-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/lib/supabase";
import { FILE_TYPES, MAX_FILE_SIZE, subirComprobantes, type ArchivoComprobante } from "@/lib/viaticos";

export const TIPOS = { viaje: "Viaje", permiso: "Permiso", otro: "Otro motivo" };
export type Tipo = keyof typeof TIPOS;

function mensajeGuardado(codigo?: string) {
  if (codigo === "PGRST204" || codigo === "42703") return "La estructura de Supabase aún no está actualizada. Contacta al administrador.";
  if (codigo === "42501") return "Tu cuenta no tiene permiso para registrar ausencias. Revisa tu sesión o contacta al administrador.";
  if (codigo === "23503") return "No se encontró tu perfil de usuario. Contacta al administrador.";
  if (codigo === "23514") return "Los datos no cumplen las condiciones del registro. Revisa las fechas.";
  return "No se pudo guardar la ausencia. Intenta de nuevo o contacta al administrador.";
}

export function Modal({ title, subtitle, onClose, children, busy = false, wide = false }: {
  title: string; subtitle: string; onClose: () => void; children: React.ReactNode; busy?: boolean; wide?: boolean;
}) {
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent showCloseButton={false} className={`max-h-[90dvh] overflow-y-auto p-4 sm:p-6 print:hidden ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"}`}
      onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }}
      onInteractOutside={(e) => { if (busy) e.preventDefault(); }}>
      <DialogHeader className="pr-8">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground">GESTIÓN DE AUSENCIAS</p>
        <DialogTitle className="text-2xl">{title}</DialogTitle><DialogDescription>{subtitle}</DialogDescription>
      </DialogHeader>
      <Button type="button" variant="ghost" size="icon-sm" className="absolute right-3 top-3" aria-label="Cerrar" disabled={busy} onClick={onClose}><Icon name="close" /></Button>
      {children}
    </DialogContent>
  </Dialog>;
}

export function FilePicker({ files, setFiles, disabled = false }: {
  files: ArchivoComprobante[]; setFiles: (files: ArchivoComprobante[]) => void; disabled?: boolean;
}) {
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  function add(list: FileList | null) {
    if (!list || disabled) return;
    const incoming = Array.from(list);
    const valid = incoming.filter((f) => FILE_TYPES.includes(f.type) && f.size > 0 && f.size <= MAX_FILE_SIZE);
    setError(valid.length !== incoming.length ? "Solo se admiten JPG, PNG, WebP o PDF de hasta 5 MB." : "");
    setFiles([...files, ...valid.filter((f) => !files.some(({ file: old }) => old.name === f.name && old.size === f.size && old.lastModified === f.lastModified)).map((file) => ({ file, descripcion: "" }))]);
  }
  return <div className="grid gap-2">
    <Label>Comprobantes <span className="font-normal text-muted-foreground">Opcional</span></Label>
    <input ref={input} type="file" className="sr-only" accept={FILE_TYPES.join(",")} multiple disabled={disabled}
      onChange={(e) => { add(e.target.files); e.target.value = ""; }} tabIndex={-1} />
    <Button type="button" variant="outline" disabled={disabled} className={`h-auto min-h-20 justify-start gap-3 whitespace-normal border-dashed p-3 text-left ${dragging ? "bg-accent" : ""}`}
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}>
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon name="upload" /></span>
      <span><strong className="text-primary">Seleccionar archivos</strong> o arrastrarlos aquí<small className="block text-xs font-normal text-muted-foreground">JPG, PNG, WebP o PDF · Máximo 5 MB por archivo</small></span>
    </Button>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {files.map(({ file: f, descripcion }, i) => <div className="grid gap-2 rounded-lg border bg-muted p-3" key={`${f.name}-${f.lastModified}`}>
      <div className="flex items-center gap-2">
        <Icon name="file" className="text-primary" /><span className="min-w-0 flex-1 break-all text-sm">{f.name}<small className="block text-muted-foreground">{(f.size / 1024).toFixed(0)} KB</small></span>
        <Button type="button" variant="ghost" size="icon-sm" disabled={disabled} aria-label={`Quitar ${f.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}><Icon name="close" /></Button>
      </div>
      <Label htmlFor={`descripcion-comprobante-${i}`}>Descripción · Opcional</Label>
      <Textarea id={`descripcion-comprobante-${i}`} value={descripcion} disabled={disabled} maxLength={1000} rows={2}
        placeholder="Describe este comprobante" onChange={(e) => setFiles(files.map((item, n) => n === i ? { ...item, descripcion: e.target.value } : item))} />
    </div>)}
  </div>;
}

export function AbsenceDialog({ uid, onClose, onSaved }: { uid: string; onClose: () => void; onSaved: (message: string) => void }) {
  const [tipo, setTipo] = useState<Tipo>("viaje");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [files, setFiles] = useState<ArchivoComprobante[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState("");
  const viaje = tipo === "viaje";
  const dias = inicio && fin && fin >= inicio ? Math.round((Date.parse(fin) - Date.parse(inicio)) / 86400000) + 1 : 0;

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const values = new FormData(e.currentTarget);
    if (!inicio || !fin) return setError("Selecciona las fechas de inicio y fin.");
    if (fin < inicio) return setError("La fecha de retorno debe ser igual o posterior a la salida.");
    if (viaje && !createdId && !String(values.get("destino") || "").trim()) return setError("Indica un destino para el viaje.");
    const hi = String(values.get("hora_inicio") || "");
    const hf = String(values.get("hora_fin") || "");
    if (!viaje && inicio === fin && hi && hf && hf < hi) return setError("La hora de fin debe ser posterior a la de inicio.");
    setBusy(true);
    setError("");
    try {
      let id = createdId;
      if (!id) {
        const { data, error: insertError } = await supabase.from("ausencias").insert({
          user_id: uid, tipo, fecha_inicio: inicio, fecha_fin: fin,
          destino: viaje ? String(values.get("destino") || "").trim() : null,
          hora_inicio: viaje ? null : hi || null, hora_fin: viaje ? null : hf || null,
          motivo: String(values.get("motivo") || "").trim() || null,
        }).select("id").single();
        if (insertError || !data) { setError(mensajeGuardado(insertError?.code)); return; }
        id = data.id;
        setCreatedId(id);
      }
      const pending = viaje ? await subirComprobantes(uid, id, files) : [];
      if (pending.length) {
        setFiles(pending);
        setError("El viaje se guardó. Algunos comprobantes no se pudieron subir. Puedes reintentar o cerrar y añadirlos después.");
        onSaved("Viaje registrado. Quedan comprobantes pendientes.");
        return;
      }
      onSaved(viaje ? "Viaje registrado correctamente." : "Ausencia registrada correctamente.");
      onClose();
    } catch {
      setError("No se pudo completar la operación. Revisa tu conexión e intenta de nuevo.");
    } finally { setBusy(false); }
  }
  return <Modal title="Registrar ausencia" subtitle="Completa los datos para informar tu ausencia." onClose={onClose} busy={busy}>
    <form onSubmit={guardar}>
      <div className="grid gap-4 py-3">
        <fieldset disabled={busy || !!createdId} className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Tipo de ausencia</legend>
          <Tabs value={tipo} onValueChange={(t) => { setTipo(t as Tipo); setError(""); }}>
            <TabsList className="grid h-auto w-full grid-cols-3">
              {(Object.keys(TIPOS) as Tipo[]).map((t) => <TabsTrigger key={t} value={t} disabled={busy || !!createdId}>
                {t === "viaje" && <Icon name="plane" />}{t === "permiso" && <Icon name="permiso" />}{TIPOS[t]}
              </TabsTrigger>)}
            </TabsList>
          </Tabs>
        </fieldset>
        <fieldset disabled={busy || !!createdId} className="grid gap-4">
          {viaje && <div className="grid gap-2"><Label htmlFor="destino">Destino</Label>
            <Input id="destino" name="destino" className="bg-transparent shadow-none dark:bg-transparent" placeholder="Ej. Bogotá, Colombia" required maxLength={160} />
          </div>}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid min-w-0 gap-2"><Label>{viaje ? "Fecha de salida" : "Fecha de inicio"}</Label>
              <DatePicker transparent label={viaje ? "Fecha de salida" : "Fecha de inicio"} value={inicio} onChange={(date) => {
                setInicio(date); if (fin && fin < date) setFin(date);
              }} />
            </div>
            <div className="grid min-w-0 gap-2"><Label>{viaje ? "Fecha de retorno" : "Fecha de fin"}</Label>
              <DatePicker transparent label={viaje ? "Fecha de retorno" : "Fecha de fin"} value={fin} min={inicio} onChange={setFin} />
            </div>
          </div>
          {dias > 0 && <div className="flex items-center gap-2 rounded-lg bg-accent p-2 text-sm text-primary"><Icon name="calendar" /> Duración estimada · {dias} {dias === 1 ? "día" : "días"}</div>}
          {!viaje && <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid min-w-0 gap-2"><Label htmlFor="hora-inicio">Hora de inicio · Opcional</Label><TimePicker id="hora-inicio" name="hora_inicio" label="Hora de inicio" /></div>
            <div className="grid min-w-0 gap-2"><Label htmlFor="hora-fin">Hora de fin · Opcional</Label><TimePicker id="hora-fin" name="hora_fin" label="Hora de fin" /></div>
          </div>}
          <div className="grid gap-2"><Label htmlFor="motivo">Motivo · Opcional</Label>
            <Textarea id="motivo" name="motivo" placeholder={viaje ? "Describe brevemente el motivo del viaje" : "Describe el motivo de la ausencia"} maxLength={1000} rows={3} />
          </div>
        </fieldset>
        {viaje && <FilePicker files={files} setFiles={setFiles} disabled={busy} />}
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{createdId ? "Cerrar" : "Cancelar"}</Button>
        <Button type="submit" disabled={busy}>{busy ? "Guardando…" : createdId ? "Reintentar comprobantes" : viaje ? "Registrar viaje" : "Registrar ausencia"}</Button>
      </DialogFooter>
    </form>
  </Modal>;
}
