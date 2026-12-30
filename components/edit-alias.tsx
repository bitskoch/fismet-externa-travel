"use client";

import { useState } from "react";
import { Modal } from "@/components/absence-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";

export function EditarAlias({ id, alias, onClose, onSaved }: {
  id: string; alias: string; onClose: () => void; onSaved: () => void;
}) {
  const [valor, setValor] = useState(alias);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const limpio = valor.trim();
    if (!limpio) { setError("Escribe un alias."); return; }
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.from("usuarios").update({ alias: limpio }).eq("id", id).select("id").single();
      if (error || !data) { setError("No se pudo guardar el alias."); return; }
      onSaved();
      onClose();
    } catch { setError("No se pudo conectar para guardar el alias."); }
    finally { setBusy(false); }
  }
  return <Modal title="Editar alias" subtitle="Este nombre se mostrará en el panel y los reportes." onClose={onClose} busy={busy}>
    <form className="grid gap-3" onSubmit={guardar}>
      <Label htmlFor="alias">Alias</Label>
      <Input id="alias" value={valor} maxLength={80} required disabled={busy} onChange={(e) => setValor(e.target.value)} />
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar alias"}</Button>
    </form>
  </Modal>;
}
