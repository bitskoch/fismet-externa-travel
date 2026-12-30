import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
export const metadata = { title: "Control de Asistencia externa" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es" suppressHydrationWarning><body className="min-h-screen bg-background text-foreground antialiased">
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>{children}</ThemeProvider>
  </body></html>;
}
