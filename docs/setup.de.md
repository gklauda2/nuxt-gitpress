# Einen Blog aufsetzen, Schritt für Schritt

Vom leeren Blatt zum laufenden Blog mit eigener Verwaltung. English version: [setup.md](setup.md).

Am Ende hast du:

- ein **Repository** bei GitHub mit deinen Texten, Bildern und Einstellungen,
- eine **öffentliche Seite**, ausgeliefert als statische Dateien,
- eine **Verwaltung** unter einer zweiten Adresse, in der du schreibst und hochlädst.

Die Schritte nutzen GitHub für das Repository und Vercel für das Hosting, beide im kostenlosen Tarif. Geld kostet nur eine eigene Domain, und die ist freiwillig. Andere Hoster gehen auch: Die öffentliche Seite besteht aus einfachen statischen Dateien, die Verwaltung braucht einen Hoster, der Node ausführt.

Plane etwa eine Stunde ein. Für die Teile 2 bis 4 solltest du mit einem Terminal umgehen können; alles danach geschieht im Browser.

Die Namen von Schaltflächen und Menüs stehen hier so, wie GitHub und Vercel sie auf Englisch zeigen.

## Was du brauchst

| | Wofür |
|---|---|
| Einen Rechner mit [Node.js](https://nodejs.org) 22.5 oder neuer und [Git](https://git-scm.com) | den Blog anlegen und lokal ausprobieren |
| Eine E-Mail-Adresse | die beiden Konten |
| Freiwillig: den Export eines WordPress-Blogs | einen bestehenden Blog übernehmen (Teil 3) |

Prüfe die beiden Programme in einem Terminal:

```bash
node --version
git --version
```

## Teil 1: Das GitHub-Konto

1. Öffne <https://github.com/signup> und lege ein Konto an. Der Kontoname steht in der Adresse deines Repositorys, nicht auf dem Blog.
2. Bestätige die E-Mail-Adresse.
3. Schalte die Zwei-Faktor-Anmeldung ein („Settings“ → „Password and authentication“). Wer in dieses Konto kommt, kann den Blog ändern.

Schreiben mehrere Personen für den Blog, braucht jede ein eigenes Konto. Eingeladen werden sie in Teil 7.

## Teil 2: Den Blog auf deinem Rechner anlegen

1. Lege deinen Blog an. `myblog` ist der Name des Ordners, in dem er entsteht; erlaubt sind Kleinbuchstaben, Ziffern und Bindestriche:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Das erzeugt den Ordner `myblog` mit allem, was ein Blog braucht, gefüllt mit den Beispielinhalten.

2. Installiere die Software. Dein Blog nennt sie in seiner `package.json` als Abhängigkeit:

   ```bash
   cd myblog
   npm install
   ```

3. Starte ihn:

   ```bash
   npm run dev
   ```

   Die Verwaltung liegt unter <http://localhost:3200>; `npm run dev:public` zeigt dort stattdessen den Blog. Solange kein Repository eingetragen ist, zeigt die Verwaltung die Inhalte nur an und speichert nicht. Mit Strg+C hältst du den Server an.

4. Mach ihn zu deinem:

   | Datei | Was du änderst |
   |---|---|
   | `content/settings.yml` | Titel, Untertitel, Menü, Kanäle, Fußzeile. `url` bleibt leer, bis du die Adresse der Seite kennst (Teil 5). |
   | `nuxt.config.ts` | `defaultLocale`: die Sprache des Blogs (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | Kopfbild und Symbol; ihre Pfade stehen in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | Beispiele löschen, die du nicht willst |

   Die README der Software beschreibt jede Datei und jedes Feld.

## Teil 3 (freiwillig): Einen WordPress-Blog übernehmen

1. In WordPress: „Werkzeuge“ → „Daten exportieren“ → „Alle Inhalte“ → „Export-Datei herunterladen“. Du bekommst eine XML-Datei.
2. Kopiere den Ordner `wp-content/uploads` vom Server des alten Blogs auf deinen Rechner (per SFTP oder über die Dateiverwaltung deines Hosters). Ohne ihn werden die Texte übernommen, die Bilder zeigen aber weiter auf den alten Blog.
3. Entferne die Beispielbeiträge und -seiten (`content/posts/*`, `content/pages/*`), wenn du sie nicht behalten willst.
4. Sieh dir im Ordner deines Blogs zuerst an, was geschehen würde, und importiere dann:

   ```bash
   npm run import -- pfad/zur/export.xml --uploads pfad/zu/uploads --dry-run
   npm run import -- pfad/zur/export.xml --uploads pfad/zu/uploads
   ```

Was der Import tut:

- Beiträge und Seiten werden Markdown-Dateien. Ein Beitrag behält seine Nummer; seine Adresse bleibt, wie sie war: Der Import liest aus dem Export, wie das alte Blog seine Adressen gebildet hat, und schreibt das in `content/settings.yml` (`permalinks`). Eine Adresse, die er nicht halten kann, steht in `content/redirects.yml` und wird auf die neue weitergeleitet. Standen Kategorien oder Schlagwörter im alten Blog unter anderen Wörtern als `/category/` und `/tag/`, ergänze den Befehl um `--category-base <Wort>` oder `--tag-base <Wort>`. Verweise zwischen deinen Beiträgen, auf Seiten, Kategorien und Schlagwörter werden auf die neuen Adressen umgeschrieben.
- Entwürfe, private und geplante Einträge werden Entwürfe. Oben gehaltene Beiträge werden angeheftet.
- Kategorien behalten ihren Baum (`content/categories.yml`); Schlagwörter werden übernommen, wie sie sind.
- Jede Datei der Mediathek wird nach `public/uploads/<Jahr>/<Monat>/` kopiert. JPEG, PNG und WebP werden nach AVIF umgewandelt und bekommen schmalere Fassungen für kleine Bildschirme, genau wie beim Hochladen in der Verwaltung. Mit `--keep-originals` bleiben die Dateien in ihrem Format und bekommen nur die schmaleren Fassungen.
- Die Miniaturen, die WordPress erzeugt hat (`foto-300x200.jpg`), werden nicht übernommen; Verweise darauf führen zum Original. Ist ein Original verschwunden, tritt die breiteste Miniatur an seine Stelle.
- Nichts Vorhandenes wird überschrieben. Bricht der Lauf ab, starte ihn erneut: Er macht dort weiter, wo er aufgehört hat. Bei tausenden Bildern dauert die Umwandlung eine Weile.

Was er nicht tut:

- Kommentare, Benutzer, Menüs, Widgets und Theme-Einstellungen werden nicht übernommen. Das Menü baust du in `content/settings.yml`, die Seitenleiste unter `content/sidebar/`.
- Kurzbefehle von Plugins (Formulare, Slider und Ähnliches) bleiben im Text stehen. `[caption]` und `[gallery]` werden umgewandelt.
- Eingebettete Player werden zu einem einfachen Verweis auf das Video.

Lies danach `.data/import-report.txt`: Dort stehen fehlende Dateien, Texte mit übrig gebliebenen Kurzbefehlen und alles, was übersprungen wurde. Starte dann den Blog (`npm run dev`) und sieh ihn durch.

Hatte der alte Blog ein anderes Adressschema als `/<Nummer>/<Slug>/`, finden alte Verweise von fremden Seiten die Beiträge nicht mehr. Weiterleitungen dafür sind Sache des Hosters (bei Vercel: `redirects` in `vercel.json`).

## Teil 4: Den Blog in sein eigenes Repository legen

Der Ordner deines Blogs wird zum Repository. Es enthält deine Inhalte und ein paar kleine Dateien zur Einrichtung; die Software gehört nicht dazu, sie wird nur in der `package.json` genannt.

1. Bei GitHub: „+“ → „New repository“. Gib ihm einen Namen, wähle **Private** oder Public und lege es **ohne** README, `.gitignore` und Lizenz an. Ein privates Repository behält Entwürfe und den Verlauf deiner Texte für sich.
2. In einem Terminal, im Ordner deines Blogs:

   ```bash
   git init -b main
   git add .
   git commit -m "Start des Blogs"
   git remote add origin https://github.com/<Konto>/<Repository>.git
   git push -u origin main
   ```

   Beim ersten Push fragt Git nach deiner Anmeldung. Bei GitHub ist das ein Browserfenster oder ein persönliches Zugriffstoken, nicht dein Passwort.

Ein Repository bei GitHub sollte unter etwa 1 GB bleiben, eine einzelne Datei unter 100 MB. Ein Blog mit vielen tausend Bildern kann das erreichen; `--keep-originals` macht ihn größer.

### Die Abkürzung für Teil 5, 7 und 9

Ist das Vercel-Programm installiert und angemeldet (`npm i -g vercel`, danach `vercel login`), erledigt ein Befehl die Teile 5, 7 und 9. Er läuft im Ordner des Blogs, sobald dieser bei GitHub liegt (Teil 4):

```bash
npx gitpress deploy
```

Er fragt nach den Namen der beiden Projekte und nach der Domain, legt beide Projekte mit ihren Bau-Einstellungen an, verbindet sie mit dem Repository und speichert die Variablen der Verwaltung. Das Sitzungs-Secret erzeugt er selbst; Client-ID und Client-Secret der GitHub App (Teil 6) fragt er ab. Sie werden beim Tippen nicht angezeigt und stehen in keiner Befehlszeile. `--dry-run` zeigt die Schritte und ändert nichts; der Befehl lässt sich gefahrlos wiederholen. Von Hand bleiben die GitHub App selbst und das Umstellen der Domain beim Anbieter.

## Teil 5: Die öffentliche Seite bei Vercel

1. Öffne <https://vercel.com/signup>, wähle den Tarif **Hobby** und „Continue with GitHub“. Erlaube Vercel, das Repository deines Blogs zu sehen (nur dieses ist nötig).
2. „Add New…“ → „Project“ → das Repository des Blogs importieren.
3. Stelle vor der ersten Auslieferung ein:

   | Einstellung | Wert |
   |---|---|
   | Project Name | zum Beispiel `myblog`; er wird Teil der Adresse |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |

4. „Deploy“. Der Bau installiert die Software, baut deinen Blog damit und dauert einige Minuten; ein großer übernommener Blog braucht länger.
5. Die Seite liegt jetzt unter `https://<Projektname>.vercel.app`. Trage diese Adresse als `url` in `content/settings.yml` ein, committe und pushe. Die Seiten brauchen sie für ihre kanonische Adresse und für die Bilder, die beim Teilen eines Links gezeigt werden.
6. „Settings“ → „Git“ → „Ignored Build Step“ → „Custom“: `node ignore-build.mjs`. Von da an baut die Seite nicht mehr neu, wenn ein Entwurf gespeichert oder ein Bild hochgeladen wird.

Jeder Push nach `main` veröffentlicht jetzt. So veröffentlicht auch die Verwaltung: Speichern ist dort ein Commit.

## Teil 6: Die GitHub App für die Anmeldung

Die Verwaltung meldet Personen über GitHub an und speichert mit deren Rechten. Dafür braucht sie eine GitHub App, einmal angelegt in dem Konto, dem das Repository des Blogs gehört.

Lege zuerst die Adresse der Verwaltung fest: Der Projektname, den du ihr in Teil 7 gibst, zum Beispiel `myblog-admin`, ergibt `https://myblog-admin.vercel.app`. Wähle einen Namen, der nicht auf den Blog hinweist, wenn die beiden nicht in Verbindung gebracht werden sollen.

1. Bei GitHub: dein Bild → „Settings“ → „Developer settings“ → „GitHub Apps“ → „New GitHub App“.
2. „GitHub App name“: ein beliebiger freier Name. „Homepage URL“: die Adresse deines Blogs.
3. „Callback URL“: `https://<Adresse der Verwaltung>/auth/github`. Für die Entwicklung eine zweite dazu: `http://localhost:3200/auth/github`.
4. „Expire user authorization tokens“ bleibt eingeschaltet.
5. „Webhook“: „Active“ ausschalten.
6. „Permissions“ → „Repository permissions“ → „Contents“: **Read and write**. Sonst nichts.
7. „Where can this GitHub App be installed?“: „Only on this account“. App anlegen.
8. Notiere auf der Seite der App die **Client ID**, dann „Generate a new client secret“ und kopiere das Secret sofort; es wird nur einmal gezeigt.
9. „Install App“ → für dein Konto installieren, „Only select repositories“ → das Repository des Blogs.

## Teil 7: Die Verwaltung bei Vercel

Ein zweites Projekt bei Vercel, aus demselben Repository.

1. „Add New…“ → „Project“ → das Repository des Blogs noch einmal importieren.
2. Stelle ein:

   | Einstellung | Wert |
   |---|---|
   | Project Name | der Name aus Teil 6, zum Beispiel `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | leer lassen |

3. Umgebungsvariablen:

   | Variable | Wert |
   |---|---|
   | `NUXT_EDITOR_REPOSITORY` | `<Konto>/<Repository>` deines Blogs |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | die Client ID der GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | das Client Secret der GitHub App |
   | `NUXT_APP_SECRET` | eine zufällige Zeichenfolge von mindestens 32 Zeichen |

   Eine zufällige Zeichenfolge liefert `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

4. „Deploy“.
5. „Settings“ → „Git“ → „Ignored Build Step“ → „Custom“:

   ```bash
   node ignore-build.mjs --admin
   ```

   Die Verwaltung liest und schreibt die Texte direkt bei GitHub und muss beim Speichern nicht neu gebaut werden.

6. Öffne `https://<Adresse der Verwaltung>` und melde dich mit GitHub an. Hinein kommt, wer in das Repository des Blogs schreiben darf.

**Weitere Schreibende:** im Repository des Blogs „Settings“ → „Collaborators“ → „Add people“. Sie melden sich an der Verwaltung mit ihrem eigenen GitHub-Konto an. `NUXT_EDITOR_ALLOWED_USERS` (Kontonamen, durch Kommas getrennt) schränkt den Zugang weiter ein.

## Teil 8: Prüfen, ob alles läuft

| Prüfung | Erwartet |
|---|---|
| Öffentliche Seite öffnen | deine Beiträge, Kopfbild, Menü |
| Nach einem Wort aus der Mitte eines Beitrags suchen | der Beitrag wird gefunden |
| An der Verwaltung anmelden | die Liste der Beiträge |
| Einen Beitrag als Entwurf anlegen und speichern | ein Commit im Repository; die öffentliche Seite ändert sich nicht und baut nicht neu |
| Ihn veröffentlichen | Vercel baut; einige Minuten später steht der Beitrag auf der Seite |
| Ein Bild in der Mediathek hochladen | das Bild erscheint dort, als AVIF |
| In der Verwaltung suchen | findet veröffentlichte Beiträge und Entwürfe |

## Teil 9 (freiwillig): Eine eigene Domain

1. Registriere eine Domain bei einem Anbieter deiner Wahl.
2. Im Vercel-Projekt der öffentlichen Seite: „Settings“ → „Domains“ → die Domain hinzufügen. Vercel zeigt die DNS-Einträge, die beim Anbieter einzutragen sind.
3. Antwortet die Domain, ändere `url` in `content/settings.yml` auf sie, committe und pushe.
4. Entferne die `.vercel.app`-Adresse unter „Domains“, wenn der Blog nicht doppelt erreichbar sein soll.

Die Verwaltung kann ihre `.vercel.app`-Adresse behalten. Änderst du sie, ändere auch die Callback URL in der GitHub App.

## Auf dem Stand bleiben

- **Updates von selbst:** Ein Workflow bei GitHub (`.github/workflows/update.yml`) sieht jeden Tag nach. Eine neue Fassung der Software oder eine geschlossene Sicherheitslücke übernimmt er sofort, alles andere montags, und nur, wenn sich der Blog damit noch bauen lässt. Scheitert ein Update, meldet das ein Issue im Repository des Blogs. In einem öffentlichen Repository schaltet GitHub den Workflow nach 60 Tagen ohne Aktivität ab; „Actions“ → „Update“ → „Enable workflow“ schaltet ihn wieder ein.
- **Neue Fassung der Software:** Die Verwaltung bemerkt sie. Wer angemeldet ist, sieht einen Hinweis mit Knopf; der Knopf hebt die Version in der `package.json` deines Blogs an, und dieser Commit baut die öffentliche Seite und die Verwaltung damit neu. Von Hand geht es mit `npm install nuxt-gitpress@latest` im Ordner deines Blogs, danach committen und pushen.
- **Du schreibst nicht mehr:** Lösche das Projekt der Verwaltung bei Vercel. Die öffentliche Seite läuft ohne sie weiter, und es bleibt kein Server zurück, der veralten könnte.
- **Lokal arbeiten:** `git pull`, danach `npm install`, damit dein Rechner die Fassung der Software hat, die das Repository nennt. Für die lokale Anmeldung kopierst du `.env.example` nach `.env` und füllst sie aus.
- **Ein eigenes Aussehen:** Kopiere den Ordner `node_modules/nuxt-gitpress/themes/default` als `theme/` in deinen Blog und nenne ihn in `nuxt.config.ts` (der Kommentar dort sagt, wie). Ändere in `theme/app/assets/css/main.css` die Zeile `@source "../../../../../layers";` in `@source "../../../../node_modules/nuxt-gitpress/layers";`: Sie sagt dem Stylesheet, wo die Komponenten der Software liegen. Der README-Abschnitt „Creating a theme“ zählt auf, was ein Theme bereitstellt.

## Wenn etwas schiefgeht

| Was du siehst | Ursache |
|---|---|
| `npm run dev` meldet, „gitpress“ sei nicht zu finden | `npm install` wurde im Ordner des Blogs noch nicht ausgeführt |
| Die Anmeldung endet mit „redirect_uri is not associated with this application“ | die Callback URL in der GitHub App lautet nicht genau `https://<Adresse der Verwaltung>/auth/github` |
| Jede Seite der Verwaltung zeigt einen Serverfehler, im Protokoll steht `appSecret is not set` | `NUXT_APP_SECRET` fehlt |
| „Not allowed“ beim Laden der Beiträge | `NUXT_EDITOR_REPOSITORY` nennt ein anderes Repository als das, für das die GitHub App installiert ist, oder das Konto darf dort nicht schreiben |
| Die Beiträge laden in der Verwaltung nicht mehr, seit `trailingSlash` in `vercel.json` steht | entfernen: Die Einstellung leitet auch die Anfragen um, die die Verwaltung an GitHub schickt |
| Ein frisch hochgeladenes Bild antwortet auf der öffentlichen Seite mit 404 | es geht mit dem nächsten Bau online, also sobald etwas Veröffentlichtes es verwendet |
| Die Suche der Verwaltung meldet, der Index sei nicht verfügbar | `url` in `settings.yml` ist leer oder falsch, oder die öffentliche Seite wurde seither nicht gebaut |
