"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ClipboardCheck, ChevronRight, Folder, FolderOpen } from "lucide-react";
import { Icon } from "@/components/abroad-icons";
import { AbsenceDialog, TIPOS } from "@/components/absence-dialog";
import { DetalleAusencia, fechaLegible, type Ausencia } from "@/components/absence-details";
import { ReporteUsuario } from "@/components/user-report";
import { ReporteEquipo } from "@/components/team-report";
import { EditarAlias } from "@/components/edit-alias";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DatePicker } from "@/components/ui/date-picker";
import { ThemeToggle } from "@/components/theme-toggle";
import { supabase } from "@/lib/supabase";

type Perfil = { alias: string; rol: "admin" | "usuario" };
type Rol = Perfil["rol"];
type UsuarioGrupo = { id: string; alias: string };

function hoyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function estado(a: Ausencia, hoy: string) {
  return a.fecha_fin < hoy ? "Finalizado" : a.fecha_inicio > hoy ? "Próximo" : "En curso";
}
function Brand() {
  return <div className="flex items-center justify-center gap-2 text-center text-lg font-semibold tracking-tight">
    <ClipboardCheck className="size-7 shrink-0" aria-hidden="true" />
    Control de Asistencia externa
  </div>;
}

export default function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const validando = useRef(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (!validando.current) setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!validando.current) setSession(s);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function iniciarSesion(email: string, password: string, rol: Rol): Promise<string | null> {
    if (validando.current) return "Espera a que termine el acceso anterior.";
    validando.current = true;
    let autenticado = false;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session || !data.user) return "No se pudo entrar. Revisa tu correo y contraseña.";
      autenticado = true;
      const { data: perfil, error: perfilError } = await supabase.from("usuarios").select("rol").eq("id", data.user.id).single();
      if (perfilError || !perfil || perfil.rol !== rol) {
        await supabase.auth.signOut({ scope: "local" });
        setSession(null);
        return perfilError || !perfil ? "No se pudo verificar el perfil de la cuenta." : "Esta cuenta corresponde al otro tipo de acceso.";
      }
      setSession(data.session);
      return null;
    } catch {
      if (autenticado) { await supabase.auth.signOut({ scope: "local" }); setSession(null); }
      return "No se pudo conectar. Intenta de nuevo.";
    } finally { validando.current = false; }
  }
  if (!ready) return <p className="p-10 text-center text-muted-foreground">Cargando panel…</p>;
  return session ? <Panel key={session.user.id} uid={session.user.id} /> : <Login onLogin={iniciarSesion} />;
}

function Login({ onLogin }: { onLogin: (email: string, password: string, rol: Rol) => Promise<string | null> }) {
  const [busy, setBusy] = useState<Rol | null>(null);
  return <div className="min-h-screen bg-background">
    <header className="border-b bg-background px-4 py-4 sm:px-8"><div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
      <div className="sm:col-start-2"><Brand /></div><div className="justify-self-center sm:col-start-3 sm:justify-self-end"><ThemeToggle /></div>
    </div></header>
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-20">
      <div className="mb-8 text-center">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground">PORTAL DE AUSENCIAS</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">Iniciar sesión</h1>
        <p className="mt-2 text-muted-foreground">Selecciona el acceso correspondiente a tu cuenta.</p>
      </div>
      <Card className="gap-0 overflow-hidden py-0">
        <div className="grid md:grid-cols-2">
          {(["admin", "usuario"] as Rol[]).map((rol) => <LoginForm key={rol} rol={rol} busy={busy} onSubmit={async (email, password) => {
            setBusy(rol);
            try { return await onLogin(email, password, rol); } finally { setBusy(null); }
          }} />)}
        </div>
      </Card>
    </main>
  </div>;
}

function LoginForm({ rol, busy, onSubmit }: {
  rol: Rol; busy: Rol | null; onSubmit: (email: string, password: string) => Promise<string | null>;
}) {
  const [error, setError] = useState("");
  const admin = rol === "admin";
  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    const message = await onSubmit(String(f.get("email")), String(f.get("password")));
    if (message) setError(message);
  }
  return <form onSubmit={entrar} className={`grid content-start gap-4 p-6 sm:p-9 ${admin ? "" : "border-t md:border-t-0 md:border-l"}`} aria-labelledby={`access-${rol}`}>
    <span className="grid size-12 place-items-center rounded-xl bg-accent text-foreground">
      <Icon name={admin ? "shield" : "user"} />
    </span>
    <div className="space-y-1">
      <p className="text-xs font-semibold tracking-widest text-muted-foreground">{admin ? "ADMINISTRACIÓN" : "CUENTA PERSONAL"}</p>
      <h2 id={`access-${rol}`} className="text-2xl font-semibold tracking-tight">{admin ? "Acceso administrador" : "Acceso usuario"}</h2>
      <p className="text-sm text-muted-foreground">{admin ? "Consulta y gestiona las ausencias del equipo." : "Registra tus viajes y genera tus reportes."}</p>
    </div>
    <div className="grid gap-2"><Label htmlFor={`email-${rol}`}>Correo electrónico</Label>
      <Input id={`email-${rol}`} name="email" type="email" autoComplete="username" placeholder="tu@empresa.com" required /></div>
    <div className="grid gap-2"><Label htmlFor={`password-${rol}`}>Contraseña</Label>
      <Input id={`password-${rol}`} name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" required /></div>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <Button className="mt-1 w-full" disabled={busy !== null}>
      {busy === rol ? "Entrando…" : admin ? "Entrar como administrador" : "Entrar como usuario"}
    </Button>
  </form>;
}

function Panel({ uid }: { uid: string }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [filas, setFilas] = useState<Ausencia[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioGrupo[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [registrar, setRegistrar] = useState(false);
  const [reporte, setReporte] = useState(false);
  const [reporteEquipo, setReporteEquipo] = useState(false);
  const [editarAlias, setEditarAlias] = useState<UsuarioGrupo | null>(null);
  const [seleccion, setSeleccion] = useState("");
  const [filtro, setFiltro] = useState("Todas");
  const [dia, setDia] = useState("");
  const cargar = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([
        supabase.from("usuarios").select("alias, rol").eq("id", uid).single(),
        supabase.from("ausencias").select("*, usuarios(alias), comprobantes(id, ruta_imagen, descripcion)").order("fecha_inicio", { ascending: false }),
      ]);
      if (p.error || a.error || !p.data) { setError("No se pudieron cargar los datos del panel."); return; }
      if (p.data.rol === "admin") {
        const u = await supabase.from("usuarios").select("id, alias").eq("rol", "usuario").order("alias").order("id");
        if (u.error) { setError("No se pudieron cargar los usuarios del panel."); return; }
        setUsuarios(u.data as unknown as UsuarioGrupo[]);
      }
      setPerfil(p.data as Perfil); setFilas(a.data as unknown as Ausencia[]); setError("");
    } catch { setError("No se pudieron cargar los datos del panel."); }
  }, [uid]);
  useEffect(() => { cargar(); }, [cargar]);
  function cambiado(message: string) { setNotice(message); void cargar(); }
  const admin = perfil?.rol === "admin";
  const hoy = hoyLocal();
  const visibles = filas.filter((f) =>
    (!dia || (f.fecha_inicio <= dia && f.fecha_fin >= dia)) &&
    (filtro === "Todas" || (filtro === "Finalizadas" ? f.fecha_fin < hoy : f.fecha_fin >= hoy)));
  const detalle = filas.find((f) => f.id === seleccion);
  const grupos = usuarios
    .map((u) => ({ ...u, registros: visibles.filter((f) => f.user_id === u.id) }))
    .filter((u) => u.registros.length > 0 || (!dia && filtro === "Todas"));
  function registro(a: Ausencia) {
    return <Card key={a.id} className="@container gap-0 py-0 shadow-none">
      <CardContent className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-3 p-3 @sm:grid-cols-[auto_minmax(0,1fr)_auto] @sm:items-center @sm:p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary @sm:row-span-2">
          <Icon name={a.tipo === "viaje" ? "plane" : a.tipo === "permiso" ? "permiso" : "file"} />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{TIPOS[a.tipo]}</h3>
            <Badge variant={estado(a, hoy) === "En curso" ? "default" : "secondary"}>{estado(a, hoy)}</Badge></div>
          {a.destino && <p className="flex items-center gap-1 text-sm text-muted-foreground"><Icon name="pin" className="size-4" />{a.destino}</p>}
        </div>
        <p className="col-span-2 flex min-w-0 items-start gap-2 text-base font-medium uppercase text-muted-foreground @sm:col-span-1 @sm:col-start-2">
          <Icon name="calendar" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0">{fechaLegible(a.fecha_inicio)} — {fechaLegible(a.fecha_fin)}</span>
        </p>
        <Button variant="outline" className="col-span-2 justify-self-start @sm:col-span-1 @sm:col-start-3 @sm:row-start-1 @sm:row-span-2" onClick={() => setSeleccion(a.id)}>Ver detalle</Button>
      </CardContent>
    </Card>;
  }
  return <div className="min-h-screen print:hidden">
    <header className="border-b bg-background">
      <div className="mx-auto grid min-h-16 max-w-6xl grid-cols-1 items-center gap-2 px-4 py-2 md:grid-cols-[1fr_auto_1fr] sm:px-8">
        <div className="md:col-start-2"><Brand /></div>
        <div className="flex items-center justify-center gap-3 md:col-start-3 md:justify-self-end">
          <ThemeToggle />
          {perfil && <><Avatar><AvatarFallback>{perfil.alias.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
            <div className="hidden text-sm xl:block"><p className="font-semibold">{perfil.alias}</p><p className="text-xs text-muted-foreground">{admin ? "Administrador" : "Usuario"}</p></div></>}
          <Button variant="ghost" onClick={() => supabase.auth.signOut()} aria-label="Salir"><Icon name="logout" /><span className="hidden sm:inline">Salir</span></Button>
        </div>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-8 sm:py-8">
      {!perfil ? <Card><CardContent><p role="alert">{error || "Cargando panel…"}</p>{error && <Button onClick={cargar}>Reintentar</Button>}</CardContent></Card> : <>
        {notice && <Alert className="mb-4"><Icon name="check" /><AlertDescription className="flex items-center justify-between gap-2">{notice}
          <Button variant="ghost" size="icon-sm" aria-label="Cerrar aviso" onClick={() => setNotice("")}><Icon name="close" /></Button></AlertDescription></Alert>}
        {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        <Card className="gap-4 py-4 sm:py-6">
          <CardHeader className="px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1"><CardTitle className="text-2xl tracking-tight"><h1>{admin ? "Registro del equipo" : "Mis ausencias"}</h1></CardTitle>
                <CardDescription>{admin ? "Consulta los registros por usuario y fecha." : "Consulta y administra los registros que has creado."}</CardDescription></div>
              {!admin && <div className="flex flex-wrap gap-2">
                <Button onClick={() => setRegistrar(true)}><Icon name="plus" /> Registrar caso</Button>
                <Button variant="outline" onClick={() => setReporte(true)}><Icon name="file" /> Generar mi reporte</Button>
              </div>}
              {admin && <Button variant="outline" onClick={() => setReporteEquipo(true)}><Icon name="file" /> Generar reporte del equipo</Button>}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={filtro} onValueChange={setFiltro}><TabsList>
                {["Todas", "Próximas", "Finalizadas"].map((f) => <TabsTrigger key={f} value={f}>{f}</TabsTrigger>)}
              </TabsList></Tabs>
              <Badge variant="secondary">{visibles.length} {visibles.length === 1 ? "registro" : "registros"}</Badge>
              {admin && <div className="flex flex-wrap items-end gap-3">
                <div className="grid gap-1"><Label>Fecha</Label><DatePicker label="Filtrar por fecha" value={dia} onChange={setDia} allowClear /></div>
              </div>}
            </div>
            <Separator />
            <div className="grid gap-3">
              {admin ? grupos.map((u) => <details key={u.id} className="group rounded-lg border">
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg p-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                  <Folder className="size-5 shrink-0 group-open:hidden" />
                  <FolderOpen className="hidden size-5 shrink-0 group-open:block" />
                  <span className="min-w-0 flex-1"><span className="block font-medium">{u.alias}</span></span>
                  <Badge variant="secondary">{u.registros.length} {u.registros.length === 1 ? "registro" : "registros"}</Badge>
                </summary>
                <div className="ml-5 grid gap-3 border-l py-3 pl-4 pr-3 sm:ml-8">
                  <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => setEditarAlias(u)}>Editar alias</Button>
                  {u.registros.map(registro)}
                  {!u.registros.length && <p className="text-sm text-muted-foreground">Sin registros.</p>}
                </div>
              </details>) : visibles.map(registro)}
              {!(admin ? grupos.length : visibles.length) && <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-8 text-center">
                <Icon name="calendar" className="size-8 text-muted-foreground" /><h3 className="font-semibold">No hay registros para mostrar</h3>
                <p className="text-sm text-muted-foreground">{filas.length ? "Prueba con otro filtro." : admin ? "Las ausencias del equipo aparecerán aquí." : "Cuando registres una ausencia, aparecerá aquí."}</p>
                {!admin && !filas.length && <Button variant="outline" onClick={() => setRegistrar(true)}><Icon name="plus" /> Registrar ausencia</Button>}
              </div>}
            </div>
          </CardContent>
        </Card>
      </>}
    </main>
    {registrar && <AbsenceDialog uid={uid} onClose={() => setRegistrar(false)} onSaved={cambiado} />}
    {reporte && !admin && perfil && <ReporteUsuario uid={uid} nombre={perfil.alias} onClose={() => setReporte(false)} />}
    {reporteEquipo && admin && <ReporteEquipo onClose={() => setReporteEquipo(false)} />}
    {editarAlias && admin && <EditarAlias id={editarAlias.id} alias={editarAlias.alias} onClose={() => setEditarAlias(null)}
      onSaved={() => cambiado("Alias actualizado.")} />}
    {detalle && <DetalleAusencia key={detalle.id} ausencia={detalle} uid={uid} admin={admin} onClose={() => setSeleccion("")} onChanged={cambiado} />}
  </div>;
}
