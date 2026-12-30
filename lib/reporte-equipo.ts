import { supabase } from "@/lib/supabase";
import type { Tipo } from "@/components/absence-dialog";

type Usuario = { id: string; alias: string };
type Registro = {
  id: string; user_id: string; tipo: Tipo; fecha_inicio: string; fecha_fin: string;
  hora_inicio: string | null; hora_fin: string | null; destino: string | null; motivo: string | null;
};
export type PeriodoEquipo = { desde: string; hasta: string; tipo: "todos" | Tipo };

function nombreHoja(nombre: string, usados: Set<string>) {
  const base = Array.from(nombre, (c) => c.charCodeAt(0) < 32 || "\\/*?:[]".includes(c) ? " " : c)
    .join("").trim().replace(/^'+|'+$/g, "").trim() || "Usuario";
  let nombreFinal = base.slice(0, 31);
  let numero = 2;
  while (usados.has(nombreFinal.toLocaleLowerCase()) || nombreFinal.toLowerCase() === "history") {
    const sufijo = ` (${numero++})`;
    nombreFinal = base.slice(0, 31 - sufijo.length) + sufijo;
  }
  usados.add(nombreFinal.toLocaleLowerCase());
  return nombreFinal;
}

export async function descargarReporteEquipo(periodo: PeriodoEquipo) {
  const usuarios: Usuario[] = [];
  const registros: Registro[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabase.from("usuarios").select("id, alias")
      .eq("rol", "usuario").order("alias").order("id").range(offset, offset + size - 1);
    if (error || !data) throw new Error("No se pudieron consultar los usuarios.");
    usuarios.push(...data as unknown as Usuario[]);
    if (data.length < size) break;
  }
  for (let offset = 0; ; offset += size) {
    let query = supabase.from("ausencias")
      .select("id, user_id, tipo, fecha_inicio, fecha_fin, hora_inicio, hora_fin, destino, motivo")
      .lte("fecha_inicio", periodo.hasta).gte("fecha_fin", periodo.desde)
      .order("fecha_inicio").order("id").range(offset, offset + size - 1);
    if (periodo.tipo !== "todos") query = query.eq("tipo", periodo.tipo);
    const { data, error } = await query;
    if (error || !data) throw new Error("No se pudieron consultar los registros.");
    registros.push(...data as Registro[]);
    if (data.length < size) break;
  }
  if (!usuarios.length) throw new Error("No hay usuarios para exportar.");

  const { Workbook } = await import("exceljs");
  const libro = new Workbook();
  const usados = new Set<string>();
  const porUsuario = new Map<string, Registro[]>();
  for (const registro of registros) {
    const lista = porUsuario.get(registro.user_id) || [];
    lista.push(registro);
    porUsuario.set(registro.user_id, lista);
  }
  const tipos: Record<Tipo, string> = { viaje: "Viaje", permiso: "Permiso", otro: "Otro motivo" };
  for (const usuario of usuarios) {
    const hoja = libro.addWorksheet(nombreHoja(usuario.alias, usados), { views: [{ state: "frozen", ySplit: 4 }] });
    hoja.addRow([usuario.alias]);
    hoja.addRow([]);
    hoja.addRow(["Período", `${periodo.desde} a ${periodo.hasta}`]);
    hoja.addRow(["Tipo", "Fecha de inicio", "Hora de inicio", "Fecha de fin", "Hora de fin", "Destino", "Motivo"]);
    hoja.getRow(1).font = { bold: true, size: 14 };
    hoja.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
    hoja.getRow(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF333333" } };
    hoja.columns = [18, 18, 17, 18, 17, 28, 55].map((width) => ({ width }));
    for (const f of porUsuario.get(usuario.id) || []) {
      hoja.addRow([tipos[f.tipo], f.fecha_inicio, f.hora_inicio?.slice(0, 5) || "", f.fecha_fin,
        f.hora_fin?.slice(0, 5) || "", f.destino || "", f.motivo || ""]);
    }
    hoja.autoFilter = { from: "A4", to: "G4" };
  }
  const buffer = await libro.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer);
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `reporte-equipo-${periodo.desde}-${periodo.hasta}.xlsx`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
