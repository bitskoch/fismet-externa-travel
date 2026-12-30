import { supabase } from "@/lib/supabase";

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const BUCKET = "viaticos";
export type ArchivoComprobante = { file: File; descripcion: string };
const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

export async function subirComprobantes(uid: string, ausenciaId: string, files: ArchivoComprobante[]) {
  const pendientes: ArchivoComprobante[] = [];
  for (const archivo of files) {
    const { file, descripcion } = archivo;
    const extension = EXTENSIONS[file.type];
    if (!extension || file.size > MAX_FILE_SIZE) {
      pendientes.push(archivo);
      continue;
    }
    const ruta = `${uid}/${ausenciaId}/${crypto.randomUUID()}.${extension}`;
    let subido = false;
    try {
      const { error: subida } = await supabase.storage.from(BUCKET).upload(ruta, file, { contentType: file.type });
      if (subida) { pendientes.push(archivo); continue; }
      subido = true;
      const { error: registro } = await supabase.from("comprobantes").insert({ ausencia_id: ausenciaId, ruta_imagen: ruta, descripcion: descripcion.trim() || null });
      if (!registro) continue;
    } catch {
      // El archivo queda pendiente si la conexión falla.
    }
    if (subido) {
      try { await supabase.storage.from(BUCKET).remove([ruta]); } catch { /* Se puede reintentar la limpieza. */ }
    }
    pendientes.push(archivo);
  }
  return pendientes;
}

export async function borrarComprobante(id: string, ruta: string) {
  const { error: storageError } = await supabase.storage.from(BUCKET).remove([ruta]);
  if (storageError) return false;
  const { error } = await supabase.from("comprobantes").delete().eq("id", id);
  return !error;
}
