// The fonts of the pages people build. Next.js fetches them when the site is
// built and serves them from here, so no visitor's browser asks Google for one.
// They load only when a page on screen uses them.
import {
  Archivo,
  Bebas_Neue,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  IBM_Plex_Sans,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Libre_Baskerville,
  Lora,
  Manrope,
  Montserrat,
  Outfit,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Poppins,
  Raleway,
  Rubik,
  Sora,
  Space_Grotesk,
  Space_Mono,
  Syne,
  Unbounded,
} from "next/font/google";

const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap", preload: false, adjustFontFallback: false });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const sora = Sora({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const outfit = Outfit({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const ibmPlexSans = IBM_Plex_Sans({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const rubik = Rubik({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const raleway = Raleway({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const archivo = Archivo({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const syne = Syne({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const unbounded = Unbounded({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const bebasNeue = Bebas_Neue({ subsets: ["latin"], weight: "400", display: "swap", preload: false, adjustFontFallback: false });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const lora = Lora({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const libreBaskerville = Libre_Baskerville({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap", preload: false, adjustFontFallback: false });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false, adjustFontFallback: false });

/** Naming every font here keeps its rules in the stylesheet of the pages that import this file. */
export const pageFonts: Record<string, string> = {
  inter: inter.style.fontFamily,
  "dm-sans": dmSans.style.fontFamily,
  manrope: manrope.style.fontFamily,
  "plus-jakarta": plusJakarta.style.fontFamily,
  poppins: poppins.style.fontFamily,
  montserrat: montserrat.style.fontFamily,
  "space-grotesk": spaceGrotesk.style.fontFamily,
  sora: sora.style.fontFamily,
  outfit: outfit.style.fontFamily,
  "ibm-plex-sans": ibmPlexSans.style.fontFamily,
  rubik: rubik.style.fontFamily,
  raleway: raleway.style.fontFamily,
  archivo: archivo.style.fontFamily,
  syne: syne.style.fontFamily,
  unbounded: unbounded.style.fontFamily,
  "bebas-neue": bebasNeue.style.fontFamily,
  playfair: playfair.style.fontFamily,
  cormorant: cormorant.style.fontFamily,
  fraunces: fraunces.style.fontFamily,
  lora: lora.style.fontFamily,
  "libre-baskerville": libreBaskerville.style.fontFamily,
  "instrument-serif": instrumentSerif.style.fontFamily,
  "jetbrains-mono": jetbrainsMono.style.fontFamily,
  "space-mono": spaceMono.style.fontFamily,
};
