/** Darstellung: pro Gerät im Browser gespeichert (localStorage), nicht im Konto. */
export const THEME_KEY = "enduro-theme";
export type ThemeMode = "system" | "light" | "dark";
export const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: "dark", label: "Dunkel" },
  { value: "light", label: "Hell" },
  { value: "system", label: "Automatisch" },
];

export const THEME_COLORS = { dark: "#0e1310", light: "#f1f3ec" } as const;

/** Läuft vor dem ersten Zeichnen im <head>, damit die Seite nicht kurz in der falschen Farbe aufblitzt. */
export const THEME_INIT_SCRIPT = `(function(){try{
var K=${JSON.stringify(THEME_KEY)},C=${JSON.stringify(THEME_COLORS)},q=matchMedia("(prefers-color-scheme: light)");
function mode(){var m=localStorage.getItem(K);return m==="light"||m==="system"?m:"dark"}
function apply(){var m=mode(),t=m==="system"?(q.matches?"light":"dark"):m;
document.documentElement.dataset.theme=t;
var e=document.querySelector('meta[name="theme-color"]');if(e)e.setAttribute("content",C[t])}
apply();q.addEventListener("change",apply);window.addEventListener("storage",apply);
window.__applyTheme=apply}catch(e){}})();`;
