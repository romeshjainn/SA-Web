/**
 * Self-hosted variable fonts (SIL OFL 1.1; licences in ./files). Loaded with next/font/local,
 * so no runtime or build-time requests to third-party font CDNs. Each font exposes a CSS
 * variable consumed by the direction tokens in ../tokens/tokens.css.
 */
import localFont from "next/font/local";

export const instrumentSans = localFont({
  src: "./files/instrument-sans-wght.woff2",
  variable: "--pv-font-instrument",
  display: "swap",
  weight: "400 700",
});

export const fraunces = localFont({
  src: "./files/fraunces-full.woff2",
  variable: "--pv-font-fraunces",
  display: "swap",
  weight: "300 700",
});

export const jetbrainsMono = localFont({
  src: "./files/jetbrains-mono-wght.woff2",
  variable: "--pv-font-jetbrains",
  display: "swap",
  weight: "400 700",
});

export const geistSans = localFont({
  src: "./files/geist-sans-wght.woff2",
  variable: "--pv-font-geist",
  display: "swap",
  weight: "100 900",
});

export const geistMono = localFont({
  src: "./files/geist-mono-wght.woff2",
  variable: "--pv-font-geist-mono",
  display: "swap",
  weight: "100 900",
});

export const bricolage = localFont({
  src: "./files/bricolage-grotesque-wght.woff2",
  variable: "--pv-font-bricolage",
  display: "swap",
  weight: "200 800",
});

/** Class string that registers every font variable on <html>. */
export const fontVariables = [instrumentSans, fraunces, jetbrainsMono, geistSans, geistMono, bricolage]
  .map((f) => f.variable)
  .join(" ");
