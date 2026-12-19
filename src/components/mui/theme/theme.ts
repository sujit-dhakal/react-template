// Types the theme with CSS variables (`theme.vars`, CSS-variable provider props).
import type {} from "@mui/material/themeCssVarsAugmentation";

import { createTheme, type PaletteOptions } from "@mui/material/styles";

/**
 * Material UI theme derived from the shadcn/Tailwind design tokens.
 *
 * The CSS variables in `src/app/globals.css` are the single source of truth.
 * The palette references them directly, and `nativeColor` makes MUI derive
 * hover/light/dark variants with `color-mix()` / relative colors in the
 * browser instead of parsing color values in JavaScript. Changing a token in
 * globals.css therefore restyles shadcn and MUI components together.
 *
 * Status colors without a shadcn token (info, success, warning) keep MUI's
 * defaults until the design system defines them.
 */
function createPalette(mode: "light" | "dark"): PaletteOptions {
  return {
    mode,
    primary: {
      main: "var(--primary)",
      contrastText: "var(--primary-foreground)",
    },
    secondary: {
      main: "var(--secondary)",
      contrastText: "var(--secondary-foreground)",
    },
    error: {
      main: "var(--destructive)",
    },
    background: {
      default: "var(--background)",
      paper: "var(--popover)",
    },
    text: {
      primary: "var(--foreground)",
      secondary: "var(--muted-foreground)",
    },
    divider: "var(--border)",
  };
}

export const muiTheme = createTheme({
  cssVariables: {
    nativeColor: true,
    // Matches shadcn: dark mode is enabled by a `.dark` class on <html>.
    colorSchemeSelector: "class",
  },
  colorSchemes: {
    light: { palette: createPalette("light") },
    dark: { palette: createPalette("dark") },
  },
  shape: {
    borderRadius: "var(--radius)",
  },
  typography: {
    // Inherit the font configured by next/font and Tailwind on <html>.
    fontFamily: "inherit",
    button: {
      textTransform: "none",
    },
  },
});
