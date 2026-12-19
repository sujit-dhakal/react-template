"use client";

import GlobalStyles from "@mui/material/GlobalStyles";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import type { ReactNode } from "react";

import { muiTheme } from "./theme/theme";

/**
 * Cascade layer order shared with `src/app/globals.css`. MUI styles sit above
 * Tailwind's base reset and below Tailwind utilities, so utility classes can
 * always override MUI defaults. Emitted here as well because Emotion's style
 * tags can reach the document before the global stylesheet declares the order.
 */
const CSS_LAYER_ORDER = "@layer theme, base, mui, components, utilities;";

interface MuiProviderProps {
  children: ReactNode;
}

/**
 * Material UI configuration for the whole app. CssBaseline is intentionally
 * not used: Tailwind's Preflight is the only CSS reset.
 */
export function MuiProvider({ children }: MuiProviderProps) {
  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <GlobalStyles styles={CSS_LAYER_ORDER} />
      {/*
        The app, not MUI, owns the `.dark` class on <html> (shared with shadcn).
        - colorSchemeNode={null}: MUI never adds/removes color-scheme classes.
          Its dark CSS variables are scoped to `.dark`, so MUI components still
          follow whatever the app sets.
        - defaultMode/storageManager: no OS-preference detection and no
          localStorage persistence inside MUI.
      */}
      <ThemeProvider
        theme={muiTheme}
        colorSchemeNode={null}
        defaultMode="light"
        storageManager={null}
      >
        {children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
