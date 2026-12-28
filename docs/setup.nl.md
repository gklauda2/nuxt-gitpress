# Een blog opzetten, stap voor stap

Van niets naar een werkend blog met een eigen beheeromgeving. English version: [setup.md](setup.md).

Aan het eind heb je:

- een **repository** op GitHub met je teksten, afbeeldingen en instellingen,
- een **openbare site**, uitgeleverd als statische bestanden,
- een **beheeromgeving** op een tweede adres, waar je schrijft en uploadt.

De stappen gebruiken GitHub voor de repository en Vercel voor de hosting, beide in het gratis abonnement. Alleen een eigen domein kost geld, en dat is optioneel. Andere hosts werken ook: de openbare site bestaat uit gewone statische bestanden, de beheeromgeving heeft een host nodig die Node uitvoert.

Reken op ongeveer een uur. Voor deel 2 tot en met 4 moet je overweg kunnen met een terminal; alles daarna gebeurt in de browser.

De namen van knoppen en menu's staan hier zoals GitHub en Vercel ze in het Engels tonen.

## Wat je nodig hebt

| | Waarvoor |
|---|---|
| Een computer met [Node.js](https://nodejs.org) 22.5 of nieuwer en [Git](https://git-scm.com) | het blog aanmaken en lokaal uitproberen |
| Een e-mailadres | de twee accounts |
| Optioneel: de export van een WordPress-blog | een bestaand blog overnemen (deel 3) |

Controleer de twee programma's in een terminal:

```bash
node --version
git --version
```

## Deel 1: Het GitHub-account

1. Open <https://github.com/signup> en maak een account aan. De accountnaam staat in het adres van je repository, niet op het blog.
2. Bevestig het e-mailadres.
3. Schakel tweestapsverificatie in (“Settings” → “Password and authentication”). Wie in dit account komt, kan het blog wijzigen.

Schrijven meerdere mensen voor het blog, dan heeft ieder een eigen account nodig. Ze worden uitgenodigd in deel 7.

## Deel 2: Het blog op je computer aanmaken

1. Maak je blog aan. `myblog` is de naam van de map waarin het komt te staan; gebruik kleine letters, cijfers en koppeltekens:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Dit maakt de map `myblog` aan met alles wat een blog nodig heeft, gevuld met de voorbeeldinhoud.

2. Installeer de software. Je blog noemt die als afhankelijkheid in zijn `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Start het:

   ```bash
   npm run dev
   ```

   De beheeromgeving staat op <http://localhost:3200>; `npm run dev:public` toont daar in plaats daarvan het blog. Zolang er geen repository is ingesteld, toont de beheeromgeving de inhoud alleen en slaat ze niets op. Stop de server met Ctrl+C.

4. Maak het blog van jou:

   | Bestand | Wat je wijzigt |
   |---|---|
   | `content/settings.yml` | titel, ondertitel, menu, kanalen, voettekst. Laat `url` leeg tot je het adres van de site kent (deel 5). |
   | `nuxt.config.ts` | `defaultLocale`: de taal van het blog (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | kopafbeelding en pictogram; hun paden staan in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | verwijder de voorbeelden die je niet wilt |

   De README van de software beschrijft elk bestand en elk veld.

## Deel 3 (optioneel): Een WordPress-blog overnemen

1. In WordPress: “Gereedschap” → “Exporteren” → “Alle inhoud” → “Exportbestand downloaden”. Je krijgt één XML-bestand.
2. Kopieer de map `wp-content/uploads` van de server van het oude blog naar je computer (via SFTP of via het bestandsbeheer van je host). Zonder die map worden de teksten geïmporteerd, maar blijven de afbeeldingen naar het oude blog verwijzen.
3. Verwijder de voorbeeldberichten en -pagina's (`content/posts/*`, `content/pages/*`), tenzij je ze wilt houden.
4. Kijk in de map van je blog eerst wat er zou gebeuren en importeer daarna:

   ```bash
   npm run import -- pad/naar/export.xml --uploads pad/naar/uploads --dry-run
   npm run import -- pad/naar/export.xml --uploads pad/naar/uploads
   ```

Wat de import doet:

- Berichten en pagina's worden Markdown-bestanden. Een bericht houdt zijn nummer; het adres blijft zoals het was: de import leest uit de export hoe het oude blog zijn adressen opbouwde en schrijft dat in `content/settings.yml` (`permalinks`). Een adres dat niet behouden kan worden, komt in `content/redirects.yml` en wordt doorgestuurd naar het nieuwe. Stonden categorieën of tags in het oude blog onder andere woorden dan `/category/` en `/tag/`, voeg dan `--category-base <woord>` of `--tag-base <woord>` aan het commando toe. Links tussen je berichten, naar pagina's, categorieën en tags worden herschreven naar de nieuwe adressen.
- Concepten, privéberichten en ingeplande berichten worden concepten. Sticky berichten worden vastgezette berichten.
- Categorieën houden hun boomstructuur (`content/categories.yml`); tags worden overgenomen zoals ze zijn.
- Elk bestand van de mediabibliotheek wordt gekopieerd naar `public/uploads/<jaar>/<maand>/`. JPEG, PNG en WebP worden omgezet naar AVIF en krijgen smallere versies voor kleine schermen, precies zoals bij een upload in de beheeromgeving. Met `--keep-originals` blijven de bestanden in hun eigen formaat en krijgen ze alleen de smallere versies.
- De miniaturen die WordPress heeft gemaakt (`foto-300x200.jpg`) worden niet overgenomen; verwijzingen ernaar leiden naar het origineel. Is een origineel verdwenen, dan neemt de breedste miniatuur de plaats ervan in.
- Niets wat al bestaat wordt overschreven. Wordt de uitvoering onderbroken, start ze dan opnieuw: ze gaat verder waar ze gestopt is. Bij duizenden afbeeldingen duurt de omzetting een tijdje.

Wat de import niet doet:

- Reacties, gebruikers, menu's, widgets en thema-instellingen worden niet geïmporteerd. Het menu bouw je in `content/settings.yml`, de zijbalk onder `content/sidebar/`.
- Shortcodes van plugins (formulieren, sliders en dergelijke) blijven in de tekst staan zoals ze zijn. `[caption]` en `[gallery]` worden omgezet.
- Ingesloten spelers worden een gewone link naar de video.

Lees daarna `.data/import-report.txt`: daarin staan ontbrekende bestanden, teksten met overgebleven shortcodes en alles wat is overgeslagen. Start dan het blog (`npm run dev`) en loop het door.

Had het oude blog een ander adresschema dan `/<nummer>/<slug>/`, dan vinden oude links vanaf andere sites de berichten niet meer. Omleidingen daarvoor zijn een zaak van de host (bij Vercel: `redirects` in `vercel.json`).

## Deel 4: Het blog in een eigen repository zetten

De map van je blog wordt een repository. Ze bevat je inhoud en een paar kleine configuratiebestanden; de software maakt er geen deel van uit en wordt alleen genoemd in `package.json`.

1. Op GitHub: “+” → “New repository”. Geef de repository een naam, kies **Private** of Public en maak ze aan **zonder** README, `.gitignore` of licentie. Een privérepository houdt concepten en de geschiedenis van je teksten voor jezelf.
2. In een terminal, in de map van je blog:

   ```bash
   git init -b main
   git add .
   git commit -m "Begin van het blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   Bij de eerste push vraagt Git om je aanmelding. Bij GitHub is dat een browservenster of een persoonlijk toegangstoken, niet je wachtwoord.

Een repository op GitHub hoort onder ongeveer 1 GB te blijven, een enkel bestand onder 100 MB. Een blog met vele duizenden afbeeldingen kan dat bereiken; `--keep-originals` maakt het groter.

### De kortere weg voor deel 5, 7 en 9

Als de Vercel-CLI is geïnstalleerd en aangemeld (`npm i -g vercel`, daarna `vercel login`), doet één opdracht de delen 5, 7 en 9. Voer die uit in de map van het blog zodra het op GitHub staat (deel 4):

```bash
npx gitpress deploy
```

De opdracht vraagt naar de namen van de twee projecten en naar het domein, maakt beide projecten aan met hun bouwinstellingen, koppelt ze aan de repository en slaat de variabelen van het beheer op. Het sessiegeheim maakt de opdracht zelf; Client ID en Client secret van de GitHub App (deel 6) worden gevraagd. Ze worden bij het typen niet getoond en staan in geen enkele opdrachtregel. `--dry-run` toont de stappen en verandert niets; de opdracht kan veilig opnieuw worden uitgevoerd. Met de hand blijven de GitHub App zelf en het laten verwijzen van het domein naar Vercel bij je registrar.

## Deel 5: De openbare site bij Vercel

1. Open <https://vercel.com/signup>, kies het abonnement **Hobby** en “Continue with GitHub”. Geef Vercel toestemming om de repository van je blog te zien (alleen die is nodig).
2. “Add New…” → “Project” → importeer de repository van het blog.
3. Stel vóór de eerste deployment in:

   | Instelling | Waarde |
   |---|---|
   | Project Name | bijvoorbeeld `myblog`; de naam wordt deel van het adres |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |

4. “Deploy”. De build installeert de software, bouwt daarmee je blog en duurt een paar minuten; een groot geïmporteerd blog duurt langer.
5. De site staat nu op `https://<projectnaam>.vercel.app`. Vul dat adres in als `url` in `content/settings.yml`, commit en push. De pagina's hebben het nodig voor hun canonieke adres en voor de afbeeldingen die worden getoond wanneer een link wordt gedeeld.
6. “Settings” → “Git” → “Ignored Build Step” → “Custom”: `node ignore-build.mjs`. Vanaf dan wordt de site niet opnieuw gebouwd wanneer een concept wordt opgeslagen of een afbeelding wordt geüpload.

Elke push naar `main` publiceert nu. Zo publiceert ook de beheeromgeving: opslaan is daar een commit.

## Deel 6: De GitHub App voor het aanmelden

De beheeromgeving meldt mensen aan via GitHub en slaat op met hun rechten. Daarvoor heeft ze een GitHub App nodig, die één keer wordt aangemaakt in het account waarvan de repository van het blog is.

Bepaal eerst het adres van de beheeromgeving: de projectnaam die je haar in deel 7 geeft, bijvoorbeeld `myblog-admin`, levert `https://myblog-admin.vercel.app` op. Kies een naam die niet naar het blog verwijst als je niet wilt dat de twee met elkaar in verband worden gebracht.

1. Op GitHub: je afbeelding → “Settings” → “Developer settings” → “GitHub Apps” → “New GitHub App”.
2. “GitHub App name”: een willekeurige vrije naam. “Homepage URL”: het adres van je blog.
3. “Callback URL”: `https://<adres van de beheeromgeving>/auth/github`. Voeg voor ontwikkeling een tweede toe: `http://localhost:3200/auth/github`.
4. Laat “Expire user authorization tokens” ingeschakeld.
5. “Webhook”: schakel “Active” uit.
6. “Permissions” → “Repository permissions” → “Contents”: **Read and write**. Verder niets.
7. “Where can this GitHub App be installed?”: “Only on this account”. Maak de app aan.
8. Noteer op de pagina van de app de **Client ID**, kies dan “Generate a new client secret” en kopieer het secret meteen; het wordt maar één keer getoond.
9. “Install App” → installeer de app voor je account, “Only select repositories” → de repository van het blog.

## Deel 7: De beheeromgeving bij Vercel

Een tweede project bij Vercel, uit dezelfde repository.

1. “Add New…” → “Project” → importeer de repository van het blog nog een keer.
2. Stel in:

   | Instelling | Waarde |
   |---|---|
   | Project Name | de naam die je in deel 6 hebt gekozen, bijvoorbeeld `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | leeg laten |

3. Omgevingsvariabelen:

   | Variabele | Waarde |
   |---|---|
   | `NUXT_EDITOR_REPOSITORY` | `<account>/<repository>` van je blog |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | de client ID van de GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | het client secret van de GitHub App |
   | `NUXT_APP_SECRET` | een willekeurige tekenreeks van minstens 32 tekens |

   Een willekeurige tekenreeks krijg je met `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

4. “Deploy”.
5. “Settings” → “Git” → “Ignored Build Step” → “Custom”:

   ```bash
   node ignore-build.mjs --admin
   ```

   De beheeromgeving leest en schrijft de teksten rechtstreeks bij GitHub en hoeft niet opnieuw te worden gebouwd wanneer je opslaat.

6. Open `https://<adres van de beheeromgeving>` en meld je aan met GitHub. Wie naar de repository van het blog mag schrijven, komt binnen.

**Meer schrijvers:** in de repository van het blog “Settings” → “Collaborators” → “Add people”. Ze melden zich bij de beheeromgeving aan met hun eigen GitHub-account. `NUXT_EDITOR_ALLOWED_USERS` (accountnamen, gescheiden door komma's) beperkt de toegang verder.

## Deel 8: Controleren of alles werkt

| Controle | Verwacht |
|---|---|
| De openbare site openen | je berichten, kopafbeelding, menu |
| Zoeken naar een woord uit het midden van een bericht | het bericht wordt gevonden |
| Aanmelden bij de beheeromgeving | de lijst met berichten |
| Een bericht als concept aanmaken en opslaan | een commit in de repository; de openbare site verandert niet en wordt niet opnieuw gebouwd |
| Het publiceren | Vercel bouwt; een paar minuten later staat het bericht op de site |
| Een afbeelding uploaden in de mediabibliotheek | de afbeelding verschijnt daar, als AVIF |
| Zoeken in de beheeromgeving | vindt gepubliceerde berichten en concepten |

## Deel 9 (optioneel): Een eigen domein

1. Registreer een domein bij een registrar naar keuze.
2. In het Vercel-project van de openbare site: “Settings” → “Domains” → voeg het domein toe. Vercel toont de DNS-records die je bij de registrar moet invoeren.
3. Reageert het domein, wijzig dan `url` in `content/settings.yml` daarin, commit en push.
4. Verwijder het `.vercel.app`-adres onder “Domains” als je niet wilt dat het blog op twee adressen bereikbaar is.

De beheeromgeving kan haar `.vercel.app`-adres houden. Wijzig je het, wijzig dan ook de callback URL in de GitHub App.

## Up-to-date blijven

- **Updates vanzelf:** een workflow bij GitHub (`.github/workflows/update.yml`) kijkt elke dag. Een nieuwe versie van de software of een gedicht beveiligingslek neemt hij meteen over, al het andere op maandag, en alleen als het blog er nog mee gebouwd kan worden. Mislukt een update, dan meldt een issue in de repository van het blog dat. In een openbare repository schakelt GitHub de workflow na 60 dagen zonder activiteit uit; "Actions" → "Update" → "Enable workflow" zet hem weer aan.
- **Nieuwe versie van de software:** de beheeromgeving merkt die op. Wie is aangemeld, ziet een melding met een knop; de knop verhoogt de versie in de `package.json` van je blog, en die commit bouwt de openbare site en de beheeromgeving daarmee opnieuw. Met de hand is het `npm install nuxt-gitpress@latest` in de map van je blog, daarna commit en push.
- **Je schrijft niet meer:** verwijder bij Vercel het project van de beheeromgeving. De openbare site draait zonder verder, en er blijft geen server achter die kan verouderen.
- **Lokaal werken:** `git pull`, daarna `npm install`, zodat je computer de versie van de software heeft die de repository noemt. Om je lokaal aan te melden kopieer je `.env.example` naar `.env` en vul je het in.
- **Een eigen uiterlijk:** kopieer de map `node_modules/nuxt-gitpress/themes/default` als `theme/` naar je blog en noem het in `nuxt.config.ts` (de opmerking daar zegt hoe). Wijzig in `theme/app/assets/css/main.css` de regel `@source "../../../../../layers";` in `@source "../../../../node_modules/nuxt-gitpress/layers";`: die vertelt de stylesheet waar de componenten van de software staan. Het README-gedeelte “Creating a theme” somt op wat een thema levert.

## Als er iets misgaat

| Wat je ziet | Oorzaak |
|---|---|
| `npm run dev` meldt dat “gitpress” niet is gevonden | `npm install` is niet uitgevoerd in de map van het blog |
| Het aanmelden eindigt met “redirect_uri is not associated with this application” | de callback URL in de GitHub App is niet precies `https://<adres van de beheeromgeving>/auth/github` |
| Elke pagina van de beheeromgeving toont een serverfout, in het logboek staat `appSecret is not set` | `NUXT_APP_SECRET` ontbreekt |
| “Not allowed” bij het laden van de berichten | `NUXT_EDITOR_REPOSITORY` noemt een andere repository dan die waarvoor de GitHub App is geïnstalleerd, of het account mag er niet naar schrijven |
| De berichten laden niet meer in de beheeromgeving nadat `trailingSlash` aan `vercel.json` is toegevoegd | verwijder het: het leidt ook de verzoeken om die de beheeromgeving naar GitHub stuurt |
| Een pas geüploade afbeelding antwoordt op de openbare site met 404 | ze komt online met de volgende build, dus zodra iets wat gepubliceerd is haar gebruikt |
| De zoekfunctie van de beheeromgeving meldt dat de index niet beschikbaar is | `url` in `settings.yml` is leeg of fout, of de openbare site is sindsdien niet gebouwd |
