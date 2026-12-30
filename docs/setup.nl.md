# Een blog opzetten, stap voor stap

Van niets naar een werkend blog met een eigen beheeromgeving. English version: [setup.md](setup.md).

Aan het eind heb je:

- een **repository** op GitHub met je teksten, afbeeldingen en instellingen,
- een **openbare site**, uitgeleverd als statische bestanden,
- een **beheeromgeving** onder `/admin/` van hetzelfde adres, waar je schrijft en uploadt. [Probeer er een uit](https://nuxt-gitpress.vercel.app/admin/) voordat je begint: daar kun je alles wijzigen, er wordt niets opgeslagen.

De stappen gebruiken GitHub voor de repository en Vercel voor de hosting, beide in het gratis abonnement. Alleen een eigen domein kost geld, en dat is optioneel. Andere hosts werken ook, met meer eigen werk: de openbare site bestaat uit gewone statische bestanden, de beheeromgeving heeft een host nodig die Node uitvoert (zie de README).

De namen van knoppen en menu's staan hier zoals GitHub en Vercel ze in het Engels tonen.

## De korte weg: met één druk op de knop

Zonder terminal, en je hoeft niets te installeren. Drie stappen:

1. **GitHub-account:** heb je er nog geen, maak er dan een aan op <https://github.com/signup>. Daar worden je teksten en afbeeldingen bewaard.
2. **Vercel-account:** maak het aan op <https://vercel.com/signup> met “Continue with GitHub”; het gratis abonnement heet **Hobby**. Vercel zet je blog online. Het biedt ook GitLab en Bitbucket aan, maar de beheeromgeving werkt alleen met GitHub.
3. **Je blog:** [maak het aan met deze knop](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Vul in plaats van `my-blog` een eigen naam in, die wordt deel van het adres, en laat de repository **privé**. Wacht dan tot het blog klaar is. Gele waarschuwingen onderweg maken niet uit.

Vraagt Vercel welke repository je wilt importeren, dan is het de knop uit het oog verloren terwijl je account werd aangemaakt: kom hier terug en klik er nog een keer op.

Open nu het adres van je blog met `/admin/` erachter. De beheeromgeving leidt je door het aanmaken van haar toegang tot GitHub. Dat gebeurt één keer; daarna hoef je je alleen nog aan te melden.

Goed om te weten:

- **Het adres:** is de gekozen naam al bezet, dan plakt Vercel er een woord aan. Je kunt het adres in het project bij Vercel wijzigen onder “Settings” → “Domains”, het liefst voordat je de beheeromgeving voor het eerst opent. Later laat de aanmeldpagina zien waar je het nieuwe adres bij GitHub invult.
- **Privé:** de repository moet privé zijn. Er staan je concepten in en, in het bestand `github-app.json`, de sleutel van je toegang. Het blog zelf is wel gewoon voor iedereen zichtbaar.
- **Als iemand anders de sleutel heeft gezien:** open je App bij GitHub onder “Settings” → “Developer settings” → “GitHub Apps”, maak een nieuw client secret aan en verwijder het oude. Zet daarna het nieuwe in `github-app.json`. Alleen het bestand verwijderen is niet genoeg: de oude sleutel blijft in de geschiedenis van de repository staan.
- **Back-up:** de beheeromgeving heeft daarvoor een knop onder “Gereedschap”. Je krijgt een ZIP-bestand met alle teksten, afbeeldingen en instellingen, zonder de sleutel.
- **Blogs van een organisatie:** de beheeromgeving maakt haar toegang alleen in je persoonlijke account aan. Hoort de repository bij een organisatie, volg dan de handmatige weg.
- **Samen schrijven:** nodig de anderen uit in de repository bij GitHub, onder “Settings” → “Collaborators”. Ze openen `/admin/` en melden zich aan met hun eigen GitHub-account; ze hoeven niets in te richten. Heb je je blog met versie 0.9.0 gemaakt, open dan eerst je App bij GitHub en kies “Danger zone” → “Make public”. De repository blijft privé.

## De handmatige weg

Voor deel 2 tot en met 4 moet je overweg kunnen met een terminal; alles daarna gebeurt in de browser.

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

Schrijven meerdere mensen voor het blog, dan heeft ieder een eigen account nodig. Ze worden uitgenodigd in deel 6.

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
   | `content/settings.yml` | titel, ondertitel, menu, kanalen, voettekst. Laat `url` leeg tot je het adres van de site kent (deel 6). |
   | `nuxt.config.ts` | `defaultLocale`: de taal van het blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | kopafbeelding en pictogram; hun paden staan in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | verwijder de voorbeelden die je niet wilt |

   De README van de software beschrijft elk bestand en elk veld.

## Deel 3 (optioneel): Een WordPress-blog overnemen

1. In WordPress: “Gereedschap” → “Exporteren” → “Gehele content” → “Exportbestand downloaden”. Je krijgt één XML-bestand.
2. Open in de beheeromgeving van je nieuwe blog “Gereedschap” → “Een blog importeren” en kies het bestand. Je ziet wat erin staat; start daarna de import.

De rest doet GitHub: het haalt de afbeeldingen van het oude blog, zet ze om en plaatst alles in één keer in je nieuwe blog. Bij een klein blog duurt dat minuten, bij een blog met duizenden afbeeldingen uren; het venster kun je intussen sluiten. Laat het oude blog online tot de import klaar is. Blijft de import halverwege steken, dan gaat “Verdergaan” verder waar hij gestopt is.

### Met een commando

Je kunt ook op je eigen computer importeren, bijvoorbeeld als het oude blog al offline is en je een kopie van de bestanden hebt.

1. Haal het exportbestand op zoals hierboven beschreven.
2. Kopieer de map `wp-content/uploads` van de server van het oude blog naar je computer (via SFTP of via het bestandsbeheer van je host). Staat het oude blog nog online, dan kun je dit overslaan en hieronder `--fetch` schrijven in plaats van `--uploads pad/naar/uploads`.
3. Verwijder de voorbeeldberichten en -pagina's (`content/posts/*`, `content/pages/*`), tenzij je ze wilt houden.
4. Kijk in de map van je blog eerst wat er zou gebeuren en importeer daarna:

   ```bash
   npm run import -- pad/naar/export.xml --uploads pad/naar/uploads --dry-run
   npm run import -- pad/naar/export.xml --uploads pad/naar/uploads
   ```

### Wat de import doet

- Berichten en pagina's worden Markdown-bestanden. Een bericht houdt zijn nummer, tenzij een ander bericht hier dat al heeft; het adres blijft zoals het was: de import leest uit de export hoe het oude blog zijn adressen opbouwde en schrijft dat in `content/settings.yml` (`permalinks`). Een adres dat niet behouden kan worden, komt in `content/redirects.yml` en wordt doorgestuurd naar het nieuwe. Stonden categorieën of tags in het oude blog onder andere woorden dan `/category/` en `/tag/`, voeg dan `--category-base <woord>` of `--tag-base <woord>` aan het commando toe. Links tussen je berichten, naar pagina's, categorieën en tags worden herschreven naar de nieuwe adressen.
- Concepten, privéberichten en ingeplande berichten worden concepten, net als berichten met een wachtwoord. Sticky berichten worden vastgezette berichten.
- Categorieën houden hun boomstructuur (`content/categories.yml`); tags worden overgenomen zoals ze zijn.
- Elk bestand van de mediabibliotheek wordt gekopieerd naar `public/uploads/<jaar>/<maand>/`. JPEG, PNG en WebP worden omgezet naar AVIF en krijgen smallere versies voor kleine schermen, precies zoals bij een upload in de beheeromgeving. Met `--keep-originals` blijven de bestanden in hun eigen formaat en krijgen ze alleen de smallere versies.
- De miniaturen die WordPress heeft gemaakt (`foto-300x200.jpg`) worden niet overgenomen; verwijzingen ernaar leiden naar het origineel. Is een origineel verdwenen, dan neemt de breedste miniatuur de plaats ervan in.
- Niets wat al bestaat wordt overschreven. Wordt de uitvoering onderbroken, start ze dan opnieuw: ze gaat verder waar ze gestopt is. Bij duizenden afbeeldingen duurt de omzetting een tijdje.

### Wat de import niet doet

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

## Deel 5: De GitHub App voor het aanmelden

**Is de repository privé en hoort ze bij je persoonlijke account? Sla dit deel dan over.** De beheeromgeving maakt de App zelf aan wanneer je haar voor het eerst opent.

De beheeromgeving meldt mensen aan via GitHub en slaat op met hun rechten. Daarvoor heeft ze een GitHub App nodig, die één keer wordt aangemaakt in het account waarvan de repository van het blog is. Er hoeft geen wachtwoord of secret te worden gekopieerd.

1. Op GitHub: je afbeelding → “Settings” → “Developer settings” → “GitHub Apps” → “New GitHub App”.
2. “GitHub App name”: een willekeurige vrije naam, bijvoorbeeld de naam van je blog. “Homepage URL”: een willekeurig adres, bijvoorbeeld dat van je repository.
3. “Callback URL” / “Redirect URI”: leeg laten. Laat “Expire user authorization tokens” ingeschakeld.
4. “Enable Device Flow”: schakel dit **in**. Daarmee meld je je aan door een korte code bij GitHub in te voeren.
5. “Webhook”: schakel “Active” uit.
6. “Permissions” → “Repository permissions” → “Contents”: **Read and write**, “Commit statuses”: **Read-only**. Met het tweede recht kan de beheeromgeving zeggen wanneer een wijziging online staat. Verder niets.
7. “Where can this GitHub App be installed?”: “Any account”. Maak de app aan.
8. Noteer op de pagina van de app twee dingen: de **Client ID** en de **naam in het adres van de app**, het laatste deel van `github.com/apps/<naam>` (“Public link”). Geen van beide is geheim.
9. “Install App” → installeer de app voor je account, “Only select repositories” → de repository van het blog.

## Deel 6: Het blog bij Vercel

Eén project bevat beide: de openbare site en, onder `/admin/`, de beheeromgeving.

1. Open <https://vercel.com/signup>, kies het abonnement **Hobby** en “Continue with GitHub”. Geef Vercel toestemming om de repository van je blog te zien (alleen die is nodig).
2. “Add New…” → “Project” → importeer de repository van het blog.
3. “Project Name”: bijvoorbeeld `myblog`; de naam wordt deel van het adres. Laat de bouwinstellingen zoals ze zijn: het bestand `vercel.json` in je blog zegt hoe er gebouwd wordt.
4. “Environment Variables”: voer de twee gegevens uit deel 5 in. Heb je dat deel overgeslagen, vul dan niets in.

   | Variabele | Waarde |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | de client ID van de GitHub App |
   | `NUXT_EDITOR_APP_NAME` | de naam in het adres van de GitHub App |

   In welke repository het blog staat, verneemt de build van Vercel.

5. “Deploy”. De build installeert de software, bouwt de site en de beheeromgeving en duurt een paar minuten; een groot geïmporteerd blog duurt langer.
6. Het blog staat nu op `https://<projectnaam>.vercel.app`. Open `https://<projectnaam>.vercel.app/admin/` en kies “Inloggen met GitHub”: de beheeromgeving toont een code, je voert die bij GitHub in en het venster gaat vanzelf verder. GitHub noemt ook een plaats waar het verzoek vandaan komt, bijvoorbeeld Ashburn: dat is de server van je blog, niet je eigen locatie. Wie naar de repository van het blog mag schrijven, komt binnen. Voer alleen een code in die je net zelf hebt aangevraagd, nooit een die iemand je heeft gestuurd: wie hem heeft aangevraagd, zou anders met jouw rechten zijn aangemeld.
7. In de beheeromgeving, “Instellingen”: vul het adres van het blog in en sla op. De pagina's hebben het nodig voor hun canonieke adres en voor de afbeeldingen die worden getoond wanneer een link wordt gedeeld.

Opslaan in de beheeromgeving is een commit, en elke commit die iets zichtbaars verandert, publiceert het blog opnieuw. Een concept of een geüploade afbeelding alleen doet dat niet. De beheeromgeving zelf wordt alleen opnieuw gebouwd wanneer de software, het thema of de instellingen veranderen.

**Meer schrijvers:** in de repository van het blog “Settings” → “Collaborators” → “Add people”. Ze melden zich aan met hun eigen GitHub-account. De variabele `NUXT_EDITOR_ALLOWED_USERS` (accountnamen, gescheiden door komma's) beperkt de toegang verder.

**Wie mag publiceren:** in het gratis abonnement bouwt Vercel een blog uit een privérepository alleen als de wijziging van de eigenaar van het project komt. Daarom kun jij in het begin als enige publiceren: de anderen slaan concepten op en jij zet ze online. Onder “Instellingen” → “Publiceren” kun jij, en alleen jij, iedereen die hier schrijft laten publiceren. Alle wijzigingen worden dan onder jouw naam opgeslagen; wie ze echt heeft gemaakt, blijft in de repository vastgelegd. Wie naar de repository mag schrijven, kan deze instelling ook rechtstreeks bij GitHub wijzigen, dus nodig alleen mensen uit die je vertrouwt.

**Aangemeld blijven:** de sleutel die de aanmelding verzegelt, wordt door de build zelf gemaakt en in de buildcache van Vercel bewaard. Maakt Vercel die cache leeg, dan moet iedereen zich nog een keer aanmelden. Wil je dat uitsluiten, geef dan de variabele `NUXT_APP_SECRET` een willekeurige tekenreeks van minstens 32 tekens, bijvoorbeeld uit `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Is de repository van het blog openbaar, stel de variabele dan in elk geval in, alleen voor de omgeving “Production”: code die in een voorbeeldbuild draait, zou de sleutel anders uit de cache kunnen lezen. Een nieuwe waarde meldt iedereen af.

### De kortere weg voor deel 6

Als de Vercel-CLI is geïnstalleerd en aangemeld (`npm i -g vercel`, daarna `vercel login`), richt één opdracht het project in. Voer die uit in de map van het blog zodra het op GitHub staat (deel 4):

```bash
npx gitpress deploy
```

De opdracht vraagt naar de naam van het project, naar een domein als je er een hebt (deel 8) en naar de twee gegevens uit deel 5. Ze maakt het project aan, koppelt het aan de repository en slaat de variabelen op, waaronder een willekeurige `NUXT_APP_SECRET`. `--dry-run` toont de stappen en verandert niets; de opdracht kan veilig opnieuw worden uitgevoerd. De volgende push bouwt het blog.

## Deel 7: Controleren of alles werkt

| Controle | Verwacht |
|---|---|
| De openbare site openen | je berichten, kopafbeelding, menu |
| Zoeken naar een woord uit het midden van een bericht | het bericht wordt gevonden |
| Aanmelden bij `/admin/` | de lijst met berichten |
| Een bericht als concept aanmaken en opslaan | een commit in de repository; de openbare site verandert niet en wordt niet opnieuw gebouwd |
| Het publiceren | Vercel bouwt; een paar minuten later staat het bericht op de site |
| Een afbeelding uploaden in de mediabibliotheek | de afbeelding verschijnt daar, als AVIF |
| Zoeken in de beheeromgeving | vindt gepubliceerde berichten en concepten |

## Deel 8 (optioneel): Een eigen domein

1. Registreer een domein bij een registrar naar keuze.
2. In het project bij Vercel: “Settings” → “Domains” → voeg het domein toe. Vercel toont de DNS-records die je bij de registrar moet invoeren.
3. Reageert het domein, vul het dan in de instellingen van de beheeromgeving in als adres van het blog.
4. Verwijder het `.vercel.app`-adres onder “Domains” als je niet wilt dat het blog op twee adressen bereikbaar is.

De beheeromgeving verhuist mee: ze staat onder `/admin/` van het nieuwe adres. Heeft ze haar GitHub App zelf aangemaakt, dan laat de aanmeldpagina daar zien waar je het nieuwe adres bij GitHub invult. Anders verandert er niets aan de App.

## Up-to-date blijven

- **Updates vanzelf:** een workflow bij GitHub (`.github/workflows/update.yml`) kijkt elke dag. Een nieuwe versie van de software of een gedicht beveiligingslek neemt hij meteen over, al het andere op maandag, en alleen als het blog er nog mee gebouwd kan worden. Mislukt een update, dan meldt een issue in de repository van het blog dat. In een openbare repository schakelt GitHub de workflow na 60 dagen zonder activiteit uit; "Actions" → "Update" → "Enable workflow" zet hem weer aan.
- **Nieuwe versie van de software:** de beheeromgeving merkt die op. Wie is aangemeld, ziet een melding met een knop; de knop verhoogt de versie in de `package.json` van je blog, en die commit bouwt de openbare site en de beheeromgeving daarmee opnieuw. Met de hand is het `npm install nuxt-gitpress@latest` in de map van je blog, daarna commit en push.
- **Je schrijft niet meer:** wijzig in de `package.json` van je blog `"build"` in `"gitpress generate"` en voeg in `vercel.json` `"outputDirectory": ".output/public"` toe. De openbare site draait zonder de beheeromgeving verder, en er blijft geen server achter die kan verouderen.
- **Lokaal werken:** `git pull`, daarna `npm install`, zodat je computer de versie van de software heeft die de repository noemt. Om je lokaal aan te melden kopieer je `.env.example` naar `.env` en vul je het in.
- **Een eigen uiterlijk:** kopieer de map `node_modules/nuxt-gitpress/themes/twenty-twenty-four` als `theme/` naar je blog en noem het in `nuxt.config.ts` (de opmerking daar zegt hoe). Wijzig in `theme/app/assets/css/main.css` de regel `@source "../../../../../layers";` in `@source "../../../../node_modules/nuxt-gitpress/layers";`: die vertelt de stylesheet waar de componenten van de software staan. Het README-gedeelte “Creating a theme” somt op wat een thema levert.

## Als er iets misgaat

| Wat je ziet | Oorzaak |
|---|---|
| `npm run dev` meldt dat “gitpress” niet is gevonden | `npm install` is niet uitgevoerd in de map van het blog |
| De beheeromgeving meldt dat er geen repository is ingesteld, of de build stopt met “No repository to save to” | het project bij Vercel is niet aan de repository gekoppeld (“Settings” → “Git”), of het is gebouwd voordat dat zo was; koppel het en deploy opnieuw |
| “Inloggen met GitHub” mislukt meteen | “Enable Device Flow” staat uit in de GitHub App, of `NUXT_OAUTH_GITHUB_CLIENT_ID` ontbreekt of is fout. Deploy na het wijzigen van een variabele opnieuw |
| Bij het aanmelden word je gevraagd toegang tot de repository te geven | de GitHub App is niet geïnstalleerd voor de repository van het blog, of het account mag er niet naar schrijven |
| Na een build moet iedereen zich opnieuw aanmelden | Vercel heeft zijn buildcache leeggemaakt; zie “Aangemeld blijven” in deel 6 |
| De berichten laden niet meer in de beheeromgeving nadat `trailingSlash` aan `vercel.json` is toegevoegd | verwijder het: het leidt ook de verzoeken om die de beheeromgeving naar GitHub stuurt |
| Een pas geüploade afbeelding antwoordt op de openbare site met 404 | ze komt online met de volgende build, dus zodra iets wat gepubliceerd is haar gebruikt |
| De zoekfunctie van de beheeromgeving meldt dat de index niet beschikbaar is | `url` in `settings.yml` is leeg of fout, of de openbare site is sindsdien niet gebouwd |

## Blogs met twee projecten

In eerder opgezette blogs is de beheeromgeving een tweede project bij Vercel met een eigen adres, en heeft de GitHub App een client secret. Zo'n blog blijft werken zoals het is, inclusief updates. Er hoeft niets te worden gewijzigd.
