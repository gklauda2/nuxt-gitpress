# Einen Blog aufsetzen, Schritt für Schritt

Vom leeren Blatt zum laufenden Blog mit eigener Verwaltung. English version: [setup.md](setup.md).

Am Ende hast du:

- ein **Repository** bei GitHub mit deinen Texten, Bildern und Einstellungen,
- eine **öffentliche Seite**, ausgeliefert als statische Dateien,
- eine **Verwaltung** unter `/admin/` derselben Adresse, in der du schreibst und hochlädst. [Probier eine aus](https://nuxt-gitpress.vercel.app/admin/), bevor du anfängst: Dort lässt sich alles ändern, gespeichert wird nichts.

Die Schritte nutzen GitHub für das Repository und Vercel für das Hosting, beide im kostenlosen Tarif. Geld kostet nur eine eigene Domain, und die ist freiwillig. Andere Hoster gehen auch, mit mehr eigener Arbeit: Die öffentliche Seite besteht aus einfachen statischen Dateien, die Verwaltung braucht einen Hoster, der Node ausführt (siehe README).

Die Namen von Schaltflächen und Menüs stehen hier so, wie GitHub und Vercel sie auf Englisch zeigen.

## Der kurze Weg: per Knopfdruck

Ohne Terminal, und zu installieren ist nichts. Drei Schritte:

1. **GitHub-Konto:** Hast du noch keins, lege unter <https://github.com/signup> eins an. Dort liegen deine Texte und Bilder.
2. **Vercel-Konto:** Lege es unter <https://vercel.com/signup> mit „Continue with GitHub“ an; der kostenlose Tarif heißt **Hobby**. Vercel stellt deinen Blog ins Netz. Angeboten werden auch GitLab und Bitbucket, die Verwaltung arbeitet aber nur mit GitHub.
3. **Dein Blog:** [Lege ihn mit diesem Knopf an](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Trage statt `my-blog` einen eigenen Namen ein, er wird Teil der Adresse, und lass das Repository **privat**. Warte dann, bis der Blog fertig ist. Gelbe Warnungen unterwegs haben nichts zu bedeuten.

Fragt Vercel, welches Repository du importieren willst, hat es beim Anlegen deines Kontos den Knopf aus den Augen verloren: Komm hierher zurück und drück ihn noch einmal.

Öffne jetzt die Adresse deines Blogs mit `/admin/` am Ende. Die Verwaltung führt dich durch das Anlegen ihres Zugangs zu GitHub. Das geschieht einmal, danach meldest du dich nur noch an.

Gut zu wissen:

- **Die Adresse:** Ist dein Name schon vergeben, hängt Vercel ein Wort an. Ändern kannst du die Adresse im Projekt bei Vercel unter „Settings“ → „Domains“, am besten bevor du die Verwaltung zum ersten Mal öffnest. Später zeigt dir die Anmeldeseite, wo du die neue Adresse bei GitHub einträgst.
- **Privat:** Das Repository muss privat sein. Es enthält deine Entwürfe und in der Datei `github-app.json` den Schlüssel deines Zugangs. Der Blog selbst ist trotzdem für alle sichtbar.
- **Falls jemand anderes den Schlüssel gesehen hat:** Öffne deine App bei GitHub unter „Settings“ → „Developer settings“ → „GitHub Apps“, erzeuge ein neues Client Secret und lösche das alte. Trage das neue dann in `github-app.json` ein. Die Datei nur zu löschen genügt nicht: Der alte Schlüssel bleibt im Verlauf des Repositorys stehen.
- **Sicherung:** Dafür hat die Verwaltung unter „Werkzeuge“ einen Knopf. Du bekommst eine ZIP-Datei mit allen Texten, Bildern und Einstellungen, ohne den Schlüssel.
- **Blogs einer Organisation:** Die Verwaltung legt ihren Zugang nur in deinem persönlichen Konto an. Gehört das Repository einer Organisation, nimm den Weg von Hand.
- **Gemeinsam schreiben:** Lade die anderen im Repository bei GitHub unter „Settings“ → „Collaborators“ ein. Sie öffnen `/admin/` und melden sich mit ihrem eigenen GitHub-Konto an; einzurichten haben sie nichts. Hast du deinen Blog mit Version 0.9.0 angelegt, öffne vorher deine App bei GitHub und wähle „Danger zone“ → „Make public“. Das Repository bleibt privat.

## Der Weg von Hand

Für die Teile 2 bis 4 solltest du mit einem Terminal umgehen können; alles danach geschieht im Browser.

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

Schreiben mehrere Personen für den Blog, braucht jede ein eigenes Konto. Eingeladen werden sie in Teil 6.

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
   | `content/settings.yml` | Titel, Untertitel, Menü, Kanäle, Fußzeile. `url` bleibt leer, bis du die Adresse der Seite kennst (Teil 6). |
   | `nuxt.config.ts` | `defaultLocale`: die Sprache des Blogs (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | Kopfbild und Symbol; ihre Pfade stehen in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | Beispiele löschen, die du nicht willst |

   Die README der Software beschreibt jede Datei und jedes Feld.

## Teil 3 (freiwillig): Einen WordPress-Blog übernehmen

1. In WordPress: „Werkzeuge“ → „Daten exportieren“ → „Alle Inhalte“ → „Export-Datei herunterladen“. Du bekommst eine XML-Datei.
2. Öffne in der Verwaltung deines neuen Blogs „Werkzeuge“ → „Blog importieren“ und wähle die Datei aus. Du siehst, was darin steht; starte dann den Import.

Den Rest erledigt GitHub: Es holt die Bilder vom alten Blog, wandelt sie um und legt alles auf einmal in deinen neuen Blog. Bei einem kleinen Blog dauert das Minuten, bei tausenden Bildern Stunden; das Fenster kannst du solange schließen. Lass den alten Blog online, bis der Import fertig ist. Bleibt er unterwegs stehen, macht „Weitermachen“ dort weiter, wo er aufgehört hat.

### Per Befehl

Du kannst auch auf deinem eigenen Rechner importieren, zum Beispiel wenn der alte Blog schon offline ist und du eine Kopie seiner Dateien hast.

1. Hol dir die Exportdatei wie oben beschrieben.
2. Kopiere den Ordner `wp-content/uploads` vom Server des alten Blogs auf deinen Rechner (per SFTP oder über die Dateiverwaltung deines Hosters). Ist der alte Blog noch online, kannst du das weglassen und unten `--fetch` statt `--uploads pfad/zu/uploads` schreiben.
3. Entferne die Beispielbeiträge und -seiten (`content/posts/*`, `content/pages/*`), wenn du sie nicht behalten willst.
4. Sieh dir im Ordner deines Blogs zuerst an, was geschehen würde, und importiere dann:

   ```bash
   npm run import -- pfad/zur/export.xml --uploads pfad/zu/uploads --dry-run
   npm run import -- pfad/zur/export.xml --uploads pfad/zu/uploads
   ```

### Was der Import tut

- Beiträge und Seiten werden Markdown-Dateien. Ein Beitrag behält seine Nummer, außer ein anderer Beitrag hat sie hier schon; seine Adresse bleibt, wie sie war: Der Import liest aus dem Export, wie das alte Blog seine Adressen gebildet hat, und schreibt das in `content/settings.yml` (`permalinks`). Eine Adresse, die er nicht halten kann, steht in `content/redirects.yml` und wird auf die neue weitergeleitet. Standen Kategorien oder Schlagwörter im alten Blog unter anderen Wörtern als `/category/` und `/tag/`, ergänze den Befehl um `--category-base <Wort>` oder `--tag-base <Wort>`. Verweise zwischen deinen Beiträgen, auf Seiten, Kategorien und Schlagwörter werden auf die neuen Adressen umgeschrieben.
- Entwürfe, private und geplante Einträge werden Entwürfe, ebenso Beiträge mit Passwort. Oben gehaltene Beiträge werden angeheftet.
- Kategorien behalten ihren Baum (`content/categories.yml`); Schlagwörter werden übernommen, wie sie sind.
- Jede Datei der Mediathek wird nach `public/uploads/<Jahr>/<Monat>/` kopiert. JPEG, PNG und WebP werden nach AVIF umgewandelt und bekommen schmalere Fassungen für kleine Bildschirme, genau wie beim Hochladen in der Verwaltung. Mit `--keep-originals` bleiben die Dateien in ihrem Format und bekommen nur die schmaleren Fassungen.
- Die Miniaturen, die WordPress erzeugt hat (`foto-300x200.jpg`), werden nicht übernommen; Verweise darauf führen zum Original. Ist ein Original verschwunden, tritt die breiteste Miniatur an seine Stelle.
- Nichts Vorhandenes wird überschrieben. Bricht der Lauf ab, starte ihn erneut: Er macht dort weiter, wo er aufgehört hat. Bei tausenden Bildern dauert die Umwandlung eine Weile.

### Was er nicht tut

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

## Teil 5: Die GitHub App für die Anmeldung

**Ist das Repository privat und gehört es deinem persönlichen Konto? Dann überspring diesen Teil.** Die Verwaltung legt die App selbst an, wenn du sie zum ersten Mal öffnest.

Die Verwaltung meldet Personen über GitHub an und speichert mit deren Rechten. Dafür braucht sie eine GitHub App, einmal angelegt in dem Konto, dem das Repository des Blogs gehört. Ein Passwort oder Secret musst du nirgends kopieren.

1. Bei GitHub: dein Bild → „Settings“ → „Developer settings“ → „GitHub Apps“ → „New GitHub App“.
2. „GitHub App name“: ein beliebiger freier Name, zum Beispiel der deines Blogs. „Homepage URL“: eine beliebige Adresse, zum Beispiel die deines Repositorys.
3. „Callback URL“ / „Redirect URI“ bleibt leer. „Expire user authorization tokens“ bleibt eingeschaltet.
4. „Enable Device Flow“: **einschalten**. Damit meldest du dich an, indem du bei GitHub einen kurzen Code eingibst.
5. „Webhook“: „Active“ ausschalten.
6. „Permissions“ → „Repository permissions“ → „Contents“: **Read and write**, „Commit statuses“: **Read-only**. Mit dem zweiten Recht kann die Verwaltung sagen, wann eine Änderung online ist. Vergib sonst keine Rechte.
7. „Where can this GitHub App be installed?“: „Any account“. App anlegen.
8. Notiere auf der Seite der App zwei Angaben: die **Client ID** und den **Namen in ihrer Adresse**, den letzten Teil von `github.com/apps/<Name>` („Public link“). Beide sind nicht geheim.
9. „Install App“ → für dein Konto installieren, „Only select repositories“ → das Repository des Blogs.

## Teil 6: Der Blog bei Vercel

Ein Projekt enthält beides: die öffentliche Seite und unter `/admin/` die Verwaltung.

1. Öffne <https://vercel.com/signup>, wähle den Tarif **Hobby** und „Continue with GitHub“. Erlaube Vercel, das Repository deines Blogs zu sehen (nur dieses ist nötig).
2. „Add New…“ → „Project“ → das Repository des Blogs importieren.
3. „Project Name“: zum Beispiel `myblog`; er wird Teil der Adresse. Die Bau-Einstellungen bleiben, wie sie sind: Wie gebaut wird, steht in der Datei `vercel.json` deines Blogs.
4. „Environment Variables“: Trage die beiden Angaben aus Teil 5 ein. Hast du ihn übersprungen, trage nichts ein.

   | Variable | Wert |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | die Client ID der GitHub App |
   | `NUXT_EDITOR_APP_NAME` | der Name in der Adresse der GitHub App |

   In welchem Repository der Blog liegt, erfährt der Bau von Vercel.

5. „Deploy“. Der Bau installiert die Software, baut Seite und Verwaltung und dauert einige Minuten; ein großer übernommener Blog braucht länger.
6. Der Blog liegt jetzt unter `https://<Projektname>.vercel.app`. Öffne `https://<Projektname>.vercel.app/admin/` und wähle „Mit GitHub anmelden“: Die Verwaltung zeigt einen Code, du gibst ihn bei GitHub ein, und das Fenster geht von selbst weiter. GitHub nennt dabei einen Ort, von dem die Anfrage kommt, zum Beispiel Ashburn: Das ist der Server deines Blogs, nicht dein eigener Standort. Hinein kommt, wer in das Repository des Blogs schreiben darf. Gib nur einen Code ein, den du gerade selbst angefordert hast, nie einen, den dir jemand geschickt hat: Wer ihn angefordert hat, wäre sonst mit deinen Rechten angemeldet.
7. In der Verwaltung unter „Einstellungen“: Trage die Adresse des Blogs ein und speichere. Die Seiten brauchen sie für ihre kanonische Adresse und für die Bilder, die beim Teilen eines Links gezeigt werden.

Speichern ist in der Verwaltung ein Commit, und jeder Commit, der etwas Sichtbares ändert, veröffentlicht den Blog neu. Ein Entwurf oder ein hochgeladenes Bild allein tut das nicht. Die Verwaltung selbst wird nur neu gebaut, wenn sich die Software, das Theme oder die Einstellungen ändern.

**Weitere Schreibende:** im Repository des Blogs „Settings“ → „Collaborators“ → „Add people“. Sie melden sich mit ihrem eigenen GitHub-Konto an. Die Variable `NUXT_EDITOR_ALLOWED_USERS` (Kontonamen, durch Kommas getrennt) schränkt den Zugang weiter ein.

**Wer veröffentlichen darf:** Im kostenlosen Tarif baut Vercel einen Blog aus einem privaten Repository nur, wenn die Änderung vom Inhaber des Projekts kommt. Deshalb kannst zunächst nur du veröffentlichen: Die anderen speichern Entwürfe, und du stellst sie online. Unter „Einstellungen“ → „Veröffentlichen“ kannst du, und nur du, das Veröffentlichen allen erlauben, die hier schreiben. Alle Änderungen werden dann unter deinem Namen gespeichert; wer etwas wirklich geändert hat, bleibt im Repository vermerkt. Wer in das Repository schreiben darf, könnte diese Einstellung auch direkt bei GitHub ändern: Lade also nur Leute ein, denen du vertraust.

**Angemeldet bleiben:** Den Schlüssel, der die Anmeldung versiegelt, erzeugt der Bau selbst und bewahrt ihn im Zwischenspeicher von Vercel auf. Leert Vercel diesen, müssen sich alle einmal neu anmelden. Wer das ausschließen will, setzt die Variable `NUXT_APP_SECRET` auf eine zufällige Zeichenfolge von mindestens 32 Zeichen, zum Beispiel aus `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Ist das Repository des Blogs öffentlich, setze sie auf jeden Fall, und zwar nur für die Umgebung „Production“: Code, der in einem Vorschau-Bau läuft, könnte den Schlüssel sonst aus dem Zwischenspeicher lesen. Ein neuer Wert meldet alle ab.

### Die Abkürzung für Teil 6

Ist das Vercel-Programm installiert und angemeldet (`npm i -g vercel`, danach `vercel login`), richtet ein Befehl das Projekt ein. Er läuft im Ordner des Blogs, sobald dieser bei GitHub liegt (Teil 4):

```bash
npx gitpress deploy
```

Er fragt nach dem Namen des Projekts, nach einer Domain, falls du eine hast (Teil 8), und nach den beiden Angaben aus Teil 5. Er legt das Projekt an, verbindet es mit dem Repository und speichert die Variablen, darunter ein zufälliges `NUXT_APP_SECRET`. `--dry-run` zeigt die Schritte und ändert nichts; der Befehl lässt sich gefahrlos wiederholen. Der nächste Push baut den Blog.

## Teil 7: Prüfen, ob alles läuft

| Prüfung | Erwartet |
|---|---|
| Öffentliche Seite öffnen | deine Beiträge, Kopfbild, Menü |
| Nach einem Wort aus der Mitte eines Beitrags suchen | der Beitrag wird gefunden |
| Unter `/admin/` anmelden | die Liste der Beiträge |
| Einen Beitrag als Entwurf anlegen und speichern | ein Commit im Repository; die öffentliche Seite ändert sich nicht und baut nicht neu |
| Ihn veröffentlichen | Vercel baut; einige Minuten später steht der Beitrag auf der Seite |
| Ein Bild in der Mediathek hochladen | das Bild erscheint dort, als AVIF |
| In der Verwaltung suchen | findet veröffentlichte Beiträge und Entwürfe |

## Teil 8 (freiwillig): Eine eigene Domain

1. Registriere eine Domain bei einem Anbieter deiner Wahl.
2. Im Projekt bei Vercel: „Settings“ → „Domains“ → die Domain hinzufügen. Vercel zeigt die DNS-Einträge, die beim Anbieter einzutragen sind.
3. Antwortet die Domain, trage sie in den Einstellungen der Verwaltung als Adresse des Blogs ein.
4. Entferne die `.vercel.app`-Adresse unter „Domains“, wenn der Blog nicht doppelt erreichbar sein soll.

Die Verwaltung zieht mit um: Sie liegt unter `/admin/` der neuen Adresse. Hat sie ihre GitHub App selbst angelegt, zeigt dir die Anmeldeseite dort, wo du die neue Adresse bei GitHub einträgst. Sonst ändert sich an der App nichts.

## Auf dem Stand bleiben

- **Updates von selbst:** Ein Workflow bei GitHub (`.github/workflows/update.yml`) sieht jeden Tag nach. Eine neue Fassung der Software oder eine geschlossene Sicherheitslücke übernimmt er sofort, alles andere montags, und nur, wenn sich der Blog damit noch bauen lässt. Scheitert ein Update, meldet das ein Issue im Repository des Blogs. In einem öffentlichen Repository schaltet GitHub den Workflow nach 60 Tagen ohne Aktivität ab; „Actions“ → „Update“ → „Enable workflow“ schaltet ihn wieder ein.
- **Neue Fassung der Software:** Die Verwaltung bemerkt sie. Wer angemeldet ist, sieht einen Hinweis mit Knopf; der Knopf hebt die Version in der `package.json` deines Blogs an, und dieser Commit baut die öffentliche Seite und die Verwaltung damit neu. Von Hand geht es mit `npm install nuxt-gitpress@latest` im Ordner deines Blogs, danach committen und pushen.
- **Du schreibst nicht mehr:** Ändere in der `package.json` deines Blogs `"build"` auf `"gitpress generate"` und ergänze in `vercel.json` `"outputDirectory": ".output/public"`. Die öffentliche Seite läuft ohne die Verwaltung weiter, und es bleibt kein Server zurück, der veralten könnte.
- **Lokal arbeiten:** `git pull`, danach `npm install`, damit dein Rechner die Fassung der Software hat, die das Repository nennt. Für die lokale Anmeldung kopierst du `.env.example` nach `.env` und füllst sie aus.
- **Ein eigenes Aussehen:** Kopiere den Ordner `node_modules/nuxt-gitpress/themes/twenty-twenty-four` als `theme/` in deinen Blog und nenne ihn in `nuxt.config.ts` (der Kommentar dort sagt, wie). Ändere in `theme/app/assets/css/main.css` die Zeile `@source "../../../../../layers";` in `@source "../../../../node_modules/nuxt-gitpress/layers";`: Sie sagt dem Stylesheet, wo die Komponenten der Software liegen. Der README-Abschnitt „Creating a theme“ zählt auf, was ein Theme bereitstellt.

## Wenn etwas schiefgeht

| Was du siehst | Ursache |
|---|---|
| `npm run dev` meldet, „gitpress“ sei nicht zu finden | `npm install` wurde im Ordner des Blogs noch nicht ausgeführt |
| Die Verwaltung meldet, es sei kein Repository eingestellt, oder der Bau bricht mit „No repository to save to“ ab | das Projekt bei Vercel ist nicht mit dem Repository verbunden („Settings“ → „Git“) oder wurde vorher gebaut; verbinden und neu ausliefern |
| „Mit GitHub anmelden“ scheitert sofort | „Enable Device Flow“ ist in der GitHub App ausgeschaltet, oder `NUXT_OAUTH_GITHUB_CLIENT_ID` fehlt oder ist falsch. Nach dem Ändern einer Variable neu ausliefern |
| Die Anmeldung bittet darum, den Zugriff auf das Repository zu erlauben | die GitHub App ist nicht für das Repository des Blogs installiert, oder das Konto darf dort nicht schreiben |
| Nach einem Bau müssen sich alle neu anmelden | Vercel hat seinen Zwischenspeicher geleert; siehe „Angemeldet bleiben“ in Teil 6 |
| Die Beiträge laden in der Verwaltung nicht mehr, seit `trailingSlash` in `vercel.json` steht | entfernen: Die Einstellung leitet auch die Anfragen um, die die Verwaltung an GitHub schickt |
| Ein frisch hochgeladenes Bild antwortet auf der öffentlichen Seite mit 404 | es geht mit dem nächsten Bau online, also sobald etwas Veröffentlichtes es verwendet |
| Die Suche der Verwaltung meldet, der Index sei nicht verfügbar | `url` in `settings.yml` ist leer oder falsch, oder die öffentliche Seite wurde seither nicht gebaut |

## Blogs mit zwei Projekten

Bei früher aufgesetzten Blogs ist die Verwaltung ein zweites Projekt bei Vercel mit eigener Adresse, und die GitHub App hat ein Client Secret. Ein solcher Blog läuft weiter wie bisher, Updates eingeschlossen. Es muss nichts geändert werden.
