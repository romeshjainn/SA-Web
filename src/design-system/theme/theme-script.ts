/**
 * Theme bootstrap contract (no flash of wrong theme). Rendered as an inline <script nonce> in the
 * root layout before first paint. Preference ("system" | "light" | "dark") lives in localStorage
 * under THEME_STORAGE_KEY — a non-sensitive UI preference, never a secret.
 * Resolved theme → html[data-theme]; dev-only design direction → html[data-direction].
 */
export const THEME_STORAGE_KEY = "pv-theme";
export const DIRECTION_STORAGE_KEY = "pv-direction";
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const themeBootstrapScript = `(function(){try{var d=document.documentElement;var p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(p!=="light"&&p!=="dark")p="system";var t=p==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;d.setAttribute("data-theme",t);d.style.colorScheme=t;var x=localStorage.getItem(${JSON.stringify(
  DIRECTION_STORAGE_KEY,
)});if(x==="a"||x==="b"||x==="c")d.setAttribute("data-direction",x);}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;
