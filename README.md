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
nichts: Das Repository gibt nur das Nötigste vor. Fest sind das Farbschema (shadcns Farben mit Weiß und OLED-Schwarz als Grund, neutralem
`primary` und Rot `accent-red` als Markenfarbe), das Verhalten der Oberfläche
von Web-Apps (drei Stufen von Telefon bis Desktop, je Aufgabe dasselbe
Element: Drawer, Popup, Panel, Toast …, als geteilte Komponenten auf shadcn/ui
`base-vega`), keine Großbuchstaben, keine scharfen Ecken und das Logo, dazu
die Grundregeln der Barrierefreiheit. Die drei Schriftgrößen (12, 14 und
16 px), Abstände, die Radien (6, 8 und 10 px) und Bewegung der geteilten Komponenten übernehmen andere Projekte, wo es geht. Alles Übrige gehört dem jeweiligen Entwurf und steht, wenn es
festgehalten wird, im Projekt selbst.

| Pfad | Inhalt |
| --- | --- |
| [`DESIGN.md`](DESIGN.md) | Die Regeln und alle Farben als Tabelle |
| [`CONVENTIONS.md`](CONVENTIONS.md) | Sprache der Dokumente und des Codes, Umgang mit Kommentaren |
| [`tokens/`](tokens/) | Quelle aller Werte ([DTCG](https://www.designtokens.org)-JSON) |
| [`shadcn/`](shadcn/) | Für shadcn-Apps: `components.json`, die Vorlage `index.css` und unter `src/` die geteilten Komponenten samt `styles/ohmtools.css`, dem ganzen CSS des Designs (erzeugt). Handanpassungen an shadcns Komponenten: [`NOTES.md`](shadcn/NOTES.md) |
| [`dist/`](dist/) | Erzeugt: `tokens.css` (CSS-Variablen für Seiten ohne shadcn) und `ohmtools-colors.sty` (die Farben für LaTeX) |
| [`specs/`](specs/) | Was für DESIGN.md zu lang ist: die App-Shell im Detail, Maße und Dateien für Icons |
| [`assets/`](assets/) | Das Logo (Icon, Favicon, Zeichen, Wortmarke, Avatar, Vorschaubild, Banner) und die Vorlage für App-Icons |

## Verwendung

### shadcn-App (React, Tailwind v4)

1. Das Projekt nach shadcns [Vite-Anleitung](https://ui.shadcn.com/docs/installation/vite)
   aufsetzen, dann `components.json` durch
   [`shadcn/components.json`](shadcn/components.json) und `src/index.css`
   durch [`shadcn/index.css`](shadcn/index.css) ersetzen und das Stylesheet
   holen: `npx --yes github:ohmtools/design add ohmtools`. App-eigenes CSS
   kommt unter den Import in `src/index.css`. Die Komponenten brauchen React
   19.2 oder neuer (`useEffectEvent`).
2. Die Oberfläche aus den Elementgruppen bauen (DESIGN.md, „Which group“):
   `AppShell` außen, darin `Views`, `PageEditor`, `Panel`, `Area`, `Expand`,
   `Popup` und `toast()`; den Zustand von `Panel` und `Area` halten
   `usePanels()` und `useArea()` aus `lib/ohmtools/open-state.ts`.

   ```sh
   npx --yes github:ohmtools/design list              # was es gibt
   npx --yes github:ohmtools/design add app-shell views panel area open-state popup keyboard
   ```

   `keepFieldsAboveKeyboard()` aus `lib/ohmtools/keyboard.ts` einmal beim Start
   aufrufen (`main.tsx`): Es hebt die Seite an, solange die Bildschirmtastatur
   das Feld verdeckt, in das getippt wird.

   `add` kopiert die Komponenten samt allem, was sie importieren, nach `src/`
   und nennt die npm-Pakete, die noch fehlen. Eine eigene Datei der App
   bleibt, außer mit `--force`. Die Kopien tragen in der ersten Zeile ihre
   Quelle und werden in der App nie bearbeitet, auch nicht vom Formatierer;
   eine Änderung kommt zuerst hierher, für alle Apps, dann `add` erneut. Was
   es hier nicht gibt: [`shadcn/NOTES.md`](shadcn/NOTES.md).
3. Dunkelmodus: `public/dark.js` und der `ThemeProvider`, siehe
   [`specs/app-shell.md`](specs/app-shell.md), „Light and dark“.
4. In der CI prüfen, dass Theme und Kopien unverändert sind und die eigene
   `src/index.css` keinen Wert des Themes ändert:

   ```yaml
   - run: |
       shopt -s globstar
       npx --yes github:ohmtools/design check src/index.css src/styles/ohmtools.css components.json src/components/**/*.tsx src/lib/ohmtools/*.ts
   ```

### Webseite ohne shadcn

[`dist/tokens.css`](dist/tokens.css) ins Projekt kopieren und nur die
CSS-Variablen verwenden (`var(--primary)`).

### LaTeX

[`dist/ohmtools-colors.sty`](dist/ohmtools-colors.sty) neben die `.tex`-Datei
kopieren, `\usepackage{ohmtools-colors}`, dann die Namen verwenden: `ohm` plus
der Token in PascalCase (`accent-red` → `ohmAccentRed`). Papier ist hell,
deshalb sind das die Werte des hellen Modus.

### Claude Code

In die `CLAUDE.md` des Projekts aufnehmen:

```md
## Design

Gehört zur OhmTools-Familie: https://github.com/ohmtools/design, Regeln in
dessen DESIGN.md. Von dort kommt nur, was alle Projekte teilen: das Farbschema
(Farben über dessen Tokens, Rot `accent-red` als Markenfarbe), in Web-Apps die
geteilten Komponenten für alles, was sich öffnet, schließt und navigiert, das
Abstandsraster, die drei Schriftgrößen (12, 14 und 16 px), keine
Großbuchstaben, keine scharfen Ecken und das Logo. Alles andere ist offen und wird hier entschieden;
was festgehalten werden soll, steht in `DESIGN.md` hier. Das Aussehen anderer
OhmTools-Projekte nicht ungefragt übernehmen.

## Sprache und Kommentare

Regeln für alle OhmTools-Repos: https://github.com/ohmtools/design, `CONVENTIONS.md`. Kurz:

- Dokumente für Nutzer (README und Ähnliches) zuerst auf Deutsch, dazu eine englische Zweitversion:
  `README.md` und `README.en.md`, gleicher Inhalt, immer im selben Commit geändert.
- Code komplett auf Englisch: Bezeichner, Kommentare, Testnamen, Skriptausgaben, Konfiguration,
  Workflows. Ausgenommen sind Texte der Oberfläche und Namen, die außerhalb des Repos schon benutzt
  werden (Speicherschlüssel, Parameter im Link).
- Kommentare minimal: Der Code erklärt sich selbst (Namen, Typen, kleine Funktionen). Dass etwas auf
  eine bestimmte Weise gebaut ist, hält ein Test fest, dessen Name den Grund nennt. Ein Kommentar
  bleibt nur, wo beides nicht geht (Umweg um einen Browserfehler, Quelle einer Formel, Direktive),
  in ein bis zwei Zeilen.
```

## Die Prüfung

`npx --yes github:ohmtools/design check <datei>…`, im Wurzelverzeichnis des
Projekts aufgerufen, endet mit 1, wenn

- eine CSS-Datei, die `--primary` in `:root` oder `.dark` deklariert, nicht
  alle Theme-Farben, den Radius und beide Schriften unverändert enthält, hell
  und dunkel
  (app-eigene Variablen sind erlaubt; importiert sie `tailwindcss`, auch die
  Varianten `compact`, `wide` und `short` und `popup-glass`),
- eine andere CSS-Datei, etwa die `src/index.css` mit dem Import, in `:root`
  oder `.dark` eine Theme-Farbe, den Radius oder eine Schrift (auch in
  `@theme`) auf einen anderen Wert setzt; frei sind Werte unter einer
  Bedingung (`@media print`) und in anderen Selektoren,
- `components.json` einen anderen Stil, eine andere Grundfarbe, andere Icons
  oder Menü-Einstellungen verwendet,
- eine von `add` kopierte Datei von ihrer Quelle hier abweicht,
- eine Datei fehlt oder nicht lesbar ist (die übrigen werden trotzdem geprüft),
- eine Datei Text in Großbuchstaben setzt (`uppercase`, `text-transform`,
  `\MakeUppercase`); welche Dateiarten das betrifft, nennt `--help`.

Weitere Stilregeln prüft sie nicht. Für reproduzierbare CI einen Commit festlegen
(`github:ohmtools/design#<ref>`).

## Das Design ändern

Hierher gehört nur, was alle Projekte teilen; was ein Projekt betrifft, gehört
in das Projekt. Eine Änderung an Tokens, Regeln oder geteilten Komponenten ist
eine Änderung für alle Apps. `tokens/`, `DESIGN.md` oder eine Komponente in
`shadcn/src/` bearbeiten (im Stil von zeiteisen: `oxfmt` mit
Standardeinstellungen), dann:

```sh
npm run build   # erzeugte Dateien und die Tabelle in DESIGN.md neu schreiben
npm test        # node:test
npm run check   # schlägt fehl, wenn eine erzeugte Datei veraltet ist (läuft in der CI)
```

Node 22 oder neuer, für `npm test` 22.18 oder neuer (ab da führt Node `.ts`
ohne Schalter aus), keine Abhängigkeiten. Die erzeugten Dateien mit der
Änderung committen.

## Lizenz

BSD-3-Clause, siehe [LICENSE](LICENSE).
