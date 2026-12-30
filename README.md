<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo/banner-dark.png">
  <img src="assets/logo/banner-light.png" alt="OhmTools: das gemeinsame Design aller Werkzeuge">
</picture>

English version: [README.en.md](README.en.md)

# OhmTools Design

> **Hinweis:** Dieses Projekt wurde größtenteils mit KI generiert: Code,
> Konfiguration und Dokumentation sind mit
> [Claude Code](https://claude.com/claude-code) entstanden.

Was Apps, Webseiten und Dokumente von OhmTools gemeinsam haben, und sonst
nichts: die Farben, das Verhalten der Oberfläche, keine Großbuchstaben, keine
scharfen Ecken, das Logo und die Grundregeln der Barrierefreiheit. Alles Übrige
gehört dem jeweiligen Projekt.

|                            |                                                                              |
| -------------------------- | ---------------------------------------------------------------------------- |
| [`DESIGN.md`](DESIGN.md)   | die Regeln (Englisch)                                                        |
| [`colors.css`](colors.css) | die Farben, hell und dunkel: Die Themes für Solid und React bauen darauf auf |
| [`solid/`](solid/)         | die Komponenten für Solid mit Theme, Demo und Tests                          |
| [`shadcn/`](shadcn/)       | die Komponenten für React, ebenso                                            |
| [`assets/`](assets/)       | das Logo und die Vorlage für App-Icons                                       |
| [`cli/`](cli/)             | der Befehl `ohmtools-design`, der die Komponenten in eine App kopiert        |

## Verwendung

Wie bei shadcn/ui liegen die Komponenten als Kopie in der App. Der Befehl
erkennt an `solid-js` in der `package.json`, welche Fassung sie braucht:

```sh
bunx github:ohmtools/design list            # was es gibt
bunx github:ohmtools/design add app-shell   # kopiert, mit allem, was dazugehört
bunx github:ohmtools/design check           # für die CI: Sind die Kopien unverändert?
```

`bunx` behält das Design bis zu einen Tag lang im Zwischenspeicher:
Nach `bun pm cache rm` holt es eine neuere Fassung sofort.

React-Apps mit npm schreiben stattdessen
`npx --yes --allow-git=root github:ohmtools/design`.

1. Eine App mit einer von
   [Solids Vorlagen](https://github.com/solidjs/templates) (`solid-v2`) oder für
   React nach [shadcns Anleitung](https://ui.shadcn.com/docs/installation/vite)
   aufsetzen, mit Tailwind v4 und `cn` in `src/lib/utils.ts`. Welche
   Einstellungen eine Solid-App dazu braucht, steht in
   [`solid/README.md`](solid/README.md#in-an-app).
2. `add ohmtools app-shell views panel` und was sie sonst braucht aufrufen und
   die Pakete installieren, die der Befehl am Ende nennt.
3. Beides oben in das CSS der App einbinden, anstelle von
   `@import "tailwindcss"`:

   ```css
   @import "./styles/colors.css";
   @import "./styles/ohmtools.css";
   ```

   In einer React-App ersetzen die beiden Zeilen alles, was `shadcn init` in das
   CSS geschrieben hat.

4. Weiter geht es in [`solid/README.md`](solid/README.md) oder
   [`shadcn/README.md`](shadcn/README.md) (Englisch).

Kopien werden in der App nie bearbeitet. Eine Änderung kommt zuerst hierher,
dann holt `add` sie in jede App. Eine Seite ohne die Komponenten nimmt nur
`colors.css`.

## Das Design ändern

Gebraucht wird nur [Bun](https://bun.com) ab 1.5. Farben stehen in `colors.css`,
Komponenten in `solid/src/` und `shadcn/src/`.

```sh
bun fmt && bun run test      # im Wurzelverzeichnis

cd solid                     # oder shadcn/demo
bun install
bunx playwright install chromium webkit firefox
bun dev                      # die Demo ansehen
bun run build
bun run test --run           # nur in solid/
bun run test:e2e
```

## Lizenz

BSD-3-Clause, siehe [LICENSE](LICENSE).
