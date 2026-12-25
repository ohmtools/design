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
nichts: Das Repository gibt nur das Nötigste vor. Fest sind

- das Farbschema: shadcns Farben mit Weiß und OLED-Schwarz als Grund,
  neutralem `primary` und Rot `accent-red` als Markenfarbe,
- das Verhalten der Oberfläche von Web-Apps: drei Stufen von Telefon bis
  Desktop, je Aufgabe dasselbe Element (Drawer, Popup, Panel, Toast …), als
  geteilte Komponenten für React und für Solid,
- keine Großbuchstaben, keine scharfen Ecken, das Logo und die Grundregeln der
  Barrierefreiheit.

Die drei Schriftgrößen (12, 14 und 16 px), Abstände, die Radien (6, 8 und
10 px) und Bewegung der geteilten Komponenten übernehmen andere Projekte, wo es
geht. Alles Übrige gehört dem jeweiligen Entwurf und steht, wenn es
festgehalten wird, im Projekt selbst.

## Aufbau

Die Komponenten gibt es zweimal, für React und für Solid. Beide sehen gleich aus
und verhalten sich gleich. Jede Fassung hat eine eigene Demo: eine kleine App mit
allen Elementen, zum Ansehen beim Entwickeln und für die Tests im Browser. Keine
davon landet in einem anderen Projekt.

| Regeln und Werte | |
| --- | --- |
| [`DESIGN.md`](DESIGN.md) | Die Regeln und alle Farben als Tabelle |
| [`CONVENTIONS.md`](CONVENTIONS.md) | Sprache der Dokumente und des Codes, Umgang mit Kommentaren |
| [`specs/`](specs/) | Was für `DESIGN.md` zu lang ist: die App-Shell im Detail, Maße und Dateien für Icons |
| [`tokens/`](tokens/) | Quelle aller Werte ([DTCG](https://www.designtokens.org)-JSON) |

| Was andere Projekte übernehmen | |
| --- | --- |
| [`shadcn/`](shadcn/) | Die React-Fassung, auf shadcn/ui (`base-vega`): unter `src/` die Komponenten und `styles/ohmtools.css`, das ganze CSS des Designs, dazu `components.json` und die Vorlage `index.css`. Wie die Komponenten gebaut sind: [`NOTES.md`](shadcn/NOTES.md) |
| [`solid/`](solid/) | Die Solid-Fassung, auf [Solid UI](https://solid-ui.com): ebenso `src/`, `components.json` und die Vorlage `App.css`. Wie Solid-Apps aufgebaut sind: [`APPS.md`](solid/APPS.md), wie die Komponenten gebaut sind: [`NOTES.md`](solid/NOTES.md) |
| [`dist/`](dist/) | `tokens.css` (CSS-Variablen für Seiten ohne die Komponenten) und `ohmtools-colors.sty` (die Farben für LaTeX) |
| [`assets/`](assets/) | Das Logo (Icon, Favicon, Zeichen, Wortmarke, Avatar, Vorschaubild, Banner) und die Vorlage für App-Icons |
| [`cli/`](cli/) | Der Befehl `ohmtools-design` mit `list`, `add` und `check`, siehe unten. Auch `bun run build`, das die erzeugten Dateien schreibt, ist hier. |

| Zum Arbeiten am Design | |
| --- | --- |
| [`shadcn/demo/`](shadcn/demo/) | Die Demo der React-Fassung mit ihren Tests im Browser (`e2e/`). Ein eigenes Projekt, das sich die Komponenten wie jede App mit `add` holt; Git ignoriert diese Kopien. |
| [`solid/demo/`](solid/demo/) | Die Demo der Solid-Fassung. Sie nimmt die Komponenten direkt aus `solid/src/`. |
| [`solid/e2e/`](solid/e2e/) | Die Tests im Browser für die Solid-Fassung. Alle übrigen Tests stehen bei dem, was sie prüfen. |
| [`CLAUDE.md`](CLAUDE.md) | Regeln und Entscheidungen für die Arbeit an diesem Repository |

## Verwendung

### React-App (shadcn/ui, Tailwind v4)

1. Das Projekt nach shadcns [Vite-Anleitung](https://ui.shadcn.com/docs/installation/vite)
   aufsetzen, dann `components.json` durch
   [`shadcn/components.json`](shadcn/components.json) und `src/index.css`
   durch [`shadcn/index.css`](shadcn/index.css) ersetzen und das Stylesheet
   holen: `npx --yes --allow-git=root github:ohmtools/design add ohmtools`.
   App-eigenes CSS kommt unter den Import in `src/index.css`. Die Komponenten
   brauchen React 19.2 oder neuer (`useEffectEvent`).
2. Die Oberfläche aus den Elementgruppen bauen (DESIGN.md, „Which group“):
   `AppShell` außen, darin `Views`, `PageEditor`, `Panel`, `Area`, `Expand`,
   `Popup` und `toast()`; den Zustand von `Panel` und `Area` halten
   `usePanels()` und `useArea()` aus `lib/ohmtools/open-state.ts`.

   ```sh
   npx --yes --allow-git=root github:ohmtools/design list              # was es gibt
   npx --yes --allow-git=root github:ohmtools/design add app-shell views panel area open-state popup keyboard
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
       npx --yes --allow-git=root github:ohmtools/design check src/index.css src/styles/ohmtools.css components.json src/components/**/*.tsx src/lib/ohmtools/*.ts
   ```

### Solid-App (SolidJS 2, Tailwind v4)

1. Das Projekt mit der passenden von Solids
   [Vorlagen](https://github.com/solidjs/templates) (`solid-v2`) aufsetzen und
   bei deren Aufbau bleiben. Was alle Apps darüber hinaus gemeinsam haben,
   steht in [`solid/APPS.md`](solid/APPS.md) (Englisch). Tailwind und den Alias
   `~/` für `src/` ergänzen, wo sie fehlen. Dann
   [`solid/components.json`](solid/components.json) und
   [`solid/App.css`](solid/App.css) (als `src/App.css`) übernehmen und
   das Stylesheet holen: `npx --yes --allow-git=root github:ohmtools/design add ohmtools`.
   `~/lib/utils` (`cn`) bringt die App mit.
2. Die Oberfläche aus denselben Elementgruppen bauen, ein Beispiel mit allen
   ist [`solid/demo/scenes/demo.tsx`](solid/demo/scenes/demo.tsx): `AppShell`,
   darin `Views`, `PageEditor`, `Panel`, `Area`, `Expand`, `toast()` und je
   Popup eine Komponente (`PopupMenu`, `PopupSelect`, `PopupPopover`,
   `PopupDialog`, `PopupQuestion`), für Knöpfe nur mit Symbol `IconButton`.
   Den Zustand halten `createPanels()` und `createArea()` aus
   `~/lib/ohmtools/open-state`. Was das Design selbst sagt
   („Schließen“, „Zurück“), sagt es in der Sprache, die `AppShell` als `locale`
   bekommt.

   ```sh
   bunx github:ohmtools/design list   # was es gibt; erkennt die App an solid-js in package.json
   bunx github:ohmtools/design add app-shell shell-picture views panel area open-state popup-menu icon-button toasts
   ```

   Die npm-Pakete, die `add` am Ende nennt, mit genau den genannten Versionen
   installieren: UI SDK ist noch eine Beta.
3. Dunkelmodus: ein Skript setzt ihn im `<head>`, bevor etwas gezeichnet wird,
   wie in [`solid/demo/Document.tsx`](solid/demo/Document.tsx), und
   `followColorScheme()` aus `~/lib/ohmtools/color-scheme` wird einmal beim
   Start aufgerufen. Aus `Document.tsx` auch die `<meta>`-Angaben übernehmen.
   Damit schon vor dem Code der App etwas zu sehen ist, zeichnet `ShellPicture`
   ihren Rahmen in die `index.html`:
   [`solid/APPS.md`](solid/APPS.md#the-first-picture).
4. In der CI prüfen:

   ```yaml
   - run: |
       shopt -s globstar
       bunx github:ohmtools/design check src/App.css src/styles/*.css components.json src/components/**/*.ts* src/lib/ohmtools/*.ts
   ```

### Webseite ohne die Komponenten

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

What all projects share comes from [ohmtools/design](https://github.com/ohmtools/design): colours only
through its tokens (red `accent-red` as the brand colour), in web apps its components for everything that
opens, closes and navigates, spacing, three type sizes (12, 14 and 16px), no uppercase text, no sharp
corners, the logo. The rest is decided here, in `DESIGN.md`. Do not adopt the look of other OhmTools
projects without being asked.

## Language and comments

Rules for every OhmTools repo: `CONVENTIONS.md` in ohmtools/design. In short:

- Documents for users are German first with an English version (`README.md`, `README.en.md`), changed
  in the same commit.
- Code, comments, tests and script output are English. Interface texts and names already in use outside
  the repo (storage keys, link parameters, file formats) are not affected.
- A remark about a piece of code is a comment at that code, not a line in `NOTES.md` or `CLAUDE.md`. Only
  what neither the code nor a test can say, in one or two lines.

## Working with agents

User decisions, in Ultracode, too:

- An agent solves its task, checks it itself and is done. No second agent checks it. One check of the
  whole comes at the end; what it finds becomes new tasks.
- Never give out the same work twice: sort the tasks by cause and file first.
- Look at the machine first (`nproc`, `free -g`): with a browser or a build, about one agent per core.
- Fix findings, small ones too, one commit each. "Braucht eine Entscheidung" is only for large things,
  real doubt and what breaks a rule of the user.
```

## Die Prüfung

`npx --yes --allow-git=root github:ohmtools/design check <datei>…`,
im Wurzelverzeichnis des Projekts aufgerufen, endet mit 1, wenn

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

Solid-Apps rufen sie mit `bunx github:ohmtools/design` auf, sonst ist alles gleich.
Weitere Stilregeln prüft sie nicht. Für reproduzierbare CI einen Commit festlegen
(`github:ohmtools/design#<ref>`). `--allow-git=root` braucht npm 12, das Pakete
aus Git sonst ablehnt; ältere Versionen stört es nicht.

## Das Design ändern

Hierher gehört nur, was alle Projekte teilen; was ein Projekt betrifft, gehört
in das Projekt. Eine Änderung an Tokens, Regeln oder geteilten Komponenten ist
eine Änderung für alle Apps, eine an den Komponenten gehört in beide Fassungen.
`tokens/`, `DESIGN.md` oder eine Komponente in `shadcn/src/` und `solid/src/`
bearbeiten, dann im Wurzelverzeichnis:

```sh
bun run build   # erzeugte Dateien und die Tabelle in DESIGN.md neu schreiben
bun fmt         # formatieren, auch in solid/ und shadcn/
bun run test    # der Befehl und die Logik der React-Fassung
bun run check   # schlägt fehl, wenn eine erzeugte Datei veraltet ist (läuft in der CI)
```

Erzeugt sind `dist/`, `shadcn/index.css`, `solid/App.css` und `ohmtools.css` in
beiden Fassungen. Sie werden nie von Hand geändert, aber mit der Änderung
committet.

Die React-Fassung ansehen und prüfen:

```sh
cd shadcn/demo && bun install
bunx playwright install --only-shell chromium
bun dev
bun run build && bun run test:e2e
```

Die Solid-Fassung:

```sh
cd solid && bun install
bunx playwright install --only-shell chromium && bunx playwright install webkit
bun dev
bun lint && bun run build
bun run test --run       # Logik und einzelne Komponenten (Vitest)
bun run test:e2e         # die ganze Demo (Playwright)
```

Gebraucht wird nur [Bun](https://bun.com) ab 1.5: Es installiert, prüft Typen, lintet und
formatiert. `bun run test` statt `bun test` schreiben, denn das zweite startet Buns eigene Tests
statt Vitest. `list`, `add` und `check` laufen auch mit Node ab 22. Abhängigkeiten gibt es nur in
`shadcn/demo/` und `solid/`.

## Lizenz

BSD-3-Clause, siehe [LICENSE](LICENSE).
