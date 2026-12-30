# Sätt upp en blogg, steg för steg

Från ingenting till en fungerande blogg med egen administration. English version: [setup.md](setup.md).

När du är klar har du:

- ett **repo** på GitHub med dina texter, bilder och inställningar,
- en **publik webbplats**, levererad som statiska filer,
- en **administration** under `/admin/` på samma adress, där du skriver och laddar upp. [Prova en](https://nuxt-gitpress.vercel.app/admin/) innan du börjar: allt går att ändra där, inget sparas.

Stegen använder GitHub för repot och Vercel för webbhotellet, båda i gratisnivån. Det enda som kostar pengar är en egen domän, och den är valfri. Andra webbhotell fungerar också, med mer eget arbete: den publika webbplatsen består av vanliga statiska filer, administrationen behöver ett webbhotell som kör Node (se README).

Namnen på knappar och menyer står här så som GitHub och Vercel visar dem på engelska.

## Den korta vägen: med en knapptryckning

Ingen terminal och inget att installera. Tre steg:

1. **GitHub-konto:** har du inget, skapa ett på <https://github.com/signup>. Där sparas dina texter och bilder.
2. **Vercel-konto:** skapa det på <https://vercel.com/signup> med ”Continue with GitHub”; gratisnivån heter **Hobby**. Vercel lägger ut din blogg på nätet. Där erbjuds även GitLab och Bitbucket, men administrationen fungerar bara med GitHub.
3. **Din blogg:** [skapa den med den här knappen](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Skriv ett eget namn i stället för `my-blog`, det blir en del av adressen, och låt repot vara **privat**. Vänta sedan tills bloggen är klar. Gula varningar på vägen gör ingenting.

Om Vercel frågar vilket repo du vill importera har det tappat bort knappen medan ditt konto skapades: kom tillbaka hit och klicka på den en gång till.

Öppna nu din bloggs adress med `/admin/` på slutet. Administrationen guidar dig när dess åtkomst till GitHub ska skapas. Det gör du bara en gång; sedan behöver du bara logga in.

Bra att veta:

- **Adressen:** om namnet du har valt är upptaget lägger Vercel till ett ord. Du kan ändra adressen i projektet hos Vercel under ”Settings” → ”Domains”, helst innan du öppnar administrationen för första gången. Senare visar inloggningssidan var du anger den nya adressen hos GitHub.
- **Privat:** repot måste vara privat. Det innehåller dina utkast och, i filen `github-app.json`, nyckeln till din åtkomst. Själva bloggen syns ändå för alla.
- **Om någon annan har sett nyckeln:** öppna din app hos GitHub under ”Settings” → ”Developer settings” → ”GitHub Apps”, skapa en ny client secret och ta bort den gamla. Lägg sedan in den nya i `github-app.json`. Det räcker inte att bara ta bort filen: den gamla nyckeln finns kvar i repots historik.
- **Säkerhetskopia:** för det har administrationen en knapp under ”Verktyg”. Du får en ZIP-fil med alla texter, bilder och inställningar, utan nyckeln.
- **Bloggar som tillhör en organisation:** administrationen skapar sin åtkomst bara i ditt personliga konto. Om repot tillhör en organisation väljer du den manuella vägen.
- **Skriva tillsammans:** bjud in de andra i repot hos GitHub, under ”Settings” → ”Collaborators”. De öppnar `/admin/` och loggar in med sitt eget GitHub-konto; de behöver inte ställa in något. Om du skapade bloggen med version 0.9.0, öppna först din App hos GitHub och välj ”Danger zone” → ”Make public”. Repot förblir privat.

## Den manuella vägen

För del 2 till 4 behöver du vara van vid en terminal; allt därefter sker i webbläsaren.

## Det här behöver du

| | Till vad |
|---|---|
| En dator med [Node.js](https://nodejs.org) 22.5 eller senare och [Git](https://git-scm.com) | skapa bloggen och prova den lokalt |
| En e-postadress | de två kontona |
| Valfritt: exporten av en WordPress-blogg | ta över en befintlig blogg (del 3) |

Kontrollera de två programmen i en terminal:

```bash
node --version
git --version
```

## Del 1: GitHub-kontot

1. Öppna <https://github.com/signup> och skapa ett konto. Kontonamnet syns i adressen till ditt repo, inte på bloggen.
2. Bekräfta e-postadressen.
3. Slå på tvåfaktorsautentisering (”Settings” → ”Password and authentication”). Den som kommer in på det här kontot kan ändra bloggen.

Om flera personer skriver för bloggen behöver var och en ett eget konto. De bjuds in i del 6.

## Del 2: Skapa bloggen på din dator

1. Skapa din blogg. `myblog` är namnet på mappen den läggs i; använd små bokstäver, siffror och bindestreck:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Det skapar mappen `myblog` med allt en blogg behöver, fylld med exempelinnehållet.

2. Installera programvaran. Din blogg anger den som ett beroende i sin `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Starta den:

   ```bash
   npm run dev
   ```

   Administrationen finns på <http://localhost:3200>; `npm run dev:public` visar bloggen där i stället. Så länge inget repo är inställt visar administrationen bara innehållet och sparar inte. Stoppa servern med Ctrl+C.

4. Gör den till din:

   | Fil | Vad du ändrar |
   |---|---|
   | `content/settings.yml` | titel, underrubrik, meny, kanaler, sidfot. Lämna `url` tom tills du vet webbplatsens adress (del 6). |
   | `nuxt.config.ts` | `defaultLocale`: bloggens språk (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | sidhuvudsbild och ikon; deras sökvägar står i `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | ta bort de exempel du inte vill ha |

   Programvarans README beskriver varje fil och varje fält.

## Del 3 (valfritt): Ta över en WordPress-blogg

1. I WordPress: ”Verktyg” → ”Exportera” → ”Allt innehåll” → ”Ladda ned exportfil”. Du får en XML-fil.
2. Öppna ”Verktyg” → ”Importera en blogg” i din nya bloggs administration och välj filen. Du ser vad den innehåller; starta sedan importen.

GitHub gör resten: hämtar bilderna från den gamla bloggen, konverterar dem och lägger in allt i din nya blogg på en gång. Det tar några minuter för en liten blogg och flera timmar för en med tusentals bilder; under tiden kan du stänga fönstret. Låt den gamla bloggen vara online tills importen är klar. Om den stannar halvvägs fortsätter ”Fortsätt” där den slutade.

### Med kommando

Du kan också importera på din egen dator, till exempel om den gamla bloggen redan är offline och du har en kopia av dess filer.

1. Hämta exportfilen enligt beskrivningen ovan.
2. Kopiera mappen `wp-content/uploads` från den gamla bloggens server till din dator (via SFTP eller genom webbhotellets filhanterare). Om den gamla bloggen fortfarande är online kan du hoppa över detta och nedan skriva `--fetch` i stället för `--uploads sökväg/till/uploads`.
3. Ta bort exempelinläggen och exempelsidorna (`content/posts/*`, `content/pages/*`), om du inte vill behålla dem.
4. I din bloggs mapp tittar du först på vad som skulle hända och importerar sedan:

   ```bash
   npm run import -- sökväg/till/export.xml --uploads sökväg/till/uploads --dry-run
   npm run import -- sökväg/till/export.xml --uploads sökväg/till/uploads
   ```

### Det här gör importen

- Inlägg och sidor blir Markdown-filer. Ett inlägg behåller sitt nummer, om inte ett annat inlägg här redan har det; dess adress förblir som den var: importen läser i exporten hur den gamla bloggen byggde sina adresser och skriver det i `content/settings.yml` (`permalinks`). En adress som inte kan behållas hamnar i `content/redirects.yml` och skickas vidare till den nya. Om den gamla bloggen visade kategorier eller etiketter under andra ord än `/category/` och `/tag/`, lägg till `--category-base <ord>` eller `--tag-base <ord>` i kommandot. Länkar mellan dina inlägg, till sidor, kategorier och etiketter skrivs om till de nya adresserna.
- Utkast, privata och schemalagda poster blir utkast, liksom inlägg med lösenord. Klistrade inlägg blir fästa inlägg.
- Kategorierna behåller sitt träd (`content/categories.yml`); etiketterna tas över som de är.
- Varje fil i mediabiblioteket kopieras till `public/uploads/<år>/<månad>/`. JPEG, PNG och WebP konverteras till AVIF och får smalare versioner för små skärmar, precis som vid en uppladdning i administrationen. Med `--keep-originals` behåller filerna sitt eget format och får bara de smalare versionerna.
- Miniatyrerna som WordPress har skapat (`foto-300x200.jpg`) tas inte över; hänvisningar till dem leder till originalet. Om ett original är borta träder den bredaste miniatyren in i dess ställe.
- Inget som redan finns skrivs över. Om körningen avbryts startar du den igen: den fortsätter där den slutade. Med tusentals bilder tar konverteringen en stund.

### Det här gör den inte

- Kommentarer, användare, menyer, widgetar och temainställningar importeras inte. Menyn bygger du i `content/settings.yml` och sidopanelen under `content/sidebar/`.
- Kortkoder från tillägg (formulär, bildspel och liknande) står kvar i texten som de är. `[caption]` och `[gallery]` konverteras.
- Inbäddade spelare blir en vanlig länk till videon.

Läs sedan `.data/import-report.txt`: där listas saknade filer, texter med kvarvarande kortkoder och allt som hoppades över. Starta därefter bloggen (`npm run dev`) och gå igenom den.

Om den gamla bloggen hade ett annat adresschema än `/<nummer>/<slug>/` hittar gamla länkar från andra webbplatser inte längre inläggen. Omdirigeringar för dem är en sak för webbhotellet (hos Vercel: `redirects` i `vercel.json`).

## Del 4: Lägg bloggen i ett eget repo

Din bloggs mapp blir ett repo. Det rymmer ditt innehåll och några små konfigurationsfiler; programvaran ingår inte i det, den anges bara i `package.json`.

1. På GitHub: ”+” → ”New repository”. Ge det ett namn, välj **Private** eller Public och skapa det **utan** README, `.gitignore` eller licens. Ett privat repo håller utkast och dina texters historik för dig själv.
2. I en terminal, i din bloggs mapp:

   ```bash
   git init -b main
   git add .
   git commit -m "Bloggens början"
   git remote add origin https://github.com/<konto>/<repo>.git
   git push -u origin main
   ```

   Vid den första pushen frågar Git efter din inloggning. Hos GitHub är det ett webbläsarfönster eller en personlig åtkomsttoken, inte ditt lösenord.

Ett repo på GitHub bör hålla sig under ungefär 1 GB, och en enskild fil under 100 MB. En blogg med många tusen bilder kan nå dit; `--keep-originals` gör den större.

## Del 5: GitHub-appen för inloggning

**Är repot privat och tillhör det ditt personliga konto? Hoppa då över den här delen.** Administrationen skapar själv appen när du öppnar den för första gången.

Administrationen loggar in personer via GitHub och sparar med deras rättigheter. För det behöver den en GitHub App, som skapas en gång i det konto som äger bloggens repo. Det finns inget lösenord och ingen hemlighet att kopiera.

1. På GitHub: din bild → ”Settings” → ”Developer settings” → ”GitHub Apps” → ”New GitHub App”.
2. ”GitHub App name”: vilket ledigt namn som helst, till exempel din bloggs namn. ”Homepage URL”: vilken adress som helst, till exempel den till ditt repo.
3. ”Callback URL” / ”Redirect URI”: lämna den tom. Låt ”Expire user authorization tokens” vara påslaget.
4. ”Enable Device Flow”: slå **på** det. Då kan du logga in genom att ange en kort kod hos GitHub.
5. ”Webhook”: slå av ”Active”.
6. ”Permissions” → ”Repository permissions” → ”Contents”: **Read and write**, ”Commit statuses”: **Read-only**. Med den andra behörigheten kan administrationen säga när en ändring är publicerad. Inget annat.
7. ”Where can this GitHub App be installed?”: ”Any account”. Skapa appen.
8. Anteckna två saker på appens sida: **Client ID** och **namnet i appens adress**, den sista delen av `github.com/apps/<namn>` (”Public link”). Ingen av dem är hemlig.
9. ”Install App” → installera den för ditt konto, ”Only select repositories” → bloggens repo.

## Del 6: Bloggen hos Vercel

Ett projekt rymmer båda: den publika webbplatsen och, under `/admin/`, administrationen.

1. Öppna <https://vercel.com/signup>, välj nivån **Hobby** och ”Continue with GitHub”. Tillåt Vercel att se din bloggs repo (bara det behövs).
2. ”Add New…” → ”Project” → importera bloggens repo.
3. ”Project Name”: till exempel `myblog`; namnet blir en del av adressen. Låt bygginställningarna vara som de är: filen `vercel.json` i din blogg anger hur den ska byggas.
4. ”Environment Variables”: ange de två uppgifterna från del 5. Om du hoppade över den delen anger du ingenting.

   | Variabel | Värde |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | GitHub-appens client ID |
   | `NUXT_EDITOR_APP_NAME` | namnet i GitHub-appens adress |

   Vilket repo bloggen ligger i får bygget veta av Vercel.

5. ”Deploy”. Bygget installerar programvaran, bygger webbplatsen och administrationen och tar några minuter; en stor importerad blogg tar längre tid.
6. Bloggen finns nu på `https://<projektnamn>.vercel.app`. Öppna `https://<projektnamn>.vercel.app/admin/` och välj ”Logga in med GitHub”: administrationen visar en kod, du anger den hos GitHub och fönstret går vidare av sig självt. GitHub anger också en plats som begäran kommer från, till exempel Ashburn: det är bloggens server, inte din egen plats. Den som får skriva till bloggens repo kommer in. Ange bara en kod som du själv just har begärt, aldrig en som någon har skickat till dig: den som begärde den skulle annars bli inloggad med dina rättigheter.
7. I administrationen, ”Inställningar”: ange bloggens adress och spara. Sidorna behöver den för sin kanoniska adress och för bilderna som visas när en länk delas.

Att spara i administrationen är en commit, och varje commit som ändrar något synligt publicerar bloggen på nytt. Ett utkast eller en uppladdad bild gör det inte ensamt. Själva administrationen byggs om först när programvaran, temat eller inställningarna ändras.

**Fler skribenter:** i bloggens repo, ”Settings” → ”Collaborators” → ”Add people”. De loggar in med sitt eget GitHub-konto. Variabeln `NUXT_EDITOR_ALLOWED_USERS` (kontonamn, åtskilda med kommatecken) begränsar åtkomsten ytterligare.

**Vem som får publicera:** i gratisnivån bygger Vercel en blogg från ett privat repo bara när ändringen kommer från projektets ägare. Därför kan till en början bara du publicera: de andra sparar utkast och du lägger ut dem. Under ”Inställningar” → ”Publicering” kan du, och bara du, låta alla som skriver här publicera. Då sparas alla ändringar under ditt namn; vem som verkligen gjorde dem finns fortfarande noterat i repot. Den som får skriva till repot kan också ändra den här inställningen direkt hos GitHub, så bjud bara in personer du litar på.

**Förbli inloggad:** nyckeln som förseglar inloggningen skapas av bygget och sparas i Vercels byggcache. Om Vercel tömmer den cachen måste alla logga in en gång till. För att utesluta det sätter du variabeln `NUXT_APP_SECRET` till en slumpmässig sträng på minst 32 tecken, till exempel från `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Om bloggens repo är publikt ska du alltid ange den, och bara för miljön ”Production”: kod som körs i ett förhandsbygge skulle annars kunna läsa nyckeln ur cachen. Ett nytt värde loggar ut alla.

### Genvägen för del 6

Om Vercel CLI är installerat och inloggat (`npm i -g vercel`, sedan `vercel login`) sätter ett enda kommando upp projektet. Kör det i bloggens mapp när bloggen ligger på GitHub (del 4):

```bash
npx gitpress deploy
```

Det frågar efter projektets namn, efter en domän om du har en (del 8) och efter de två uppgifterna från del 5. Det skapar projektet, kopplar det till repot och sparar variablerna, däribland en slumpmässig `NUXT_APP_SECRET`. `--dry-run` visar stegen och ändrar ingenting; kommandot kan köras igen utan risk. Nästa push bygger bloggen.

## Del 7: Kontrollera att allt fungerar

| Kontroll | Förväntat |
|---|---|
| Öppna den publika webbplatsen | dina inlägg, sidhuvudsbild, meny |
| Sök efter ett ord mitt i ett inlägg | inlägget hittas |
| Logga in på `/admin/` | listan med inlägg |
| Skapa ett inlägg som utkast och spara | en commit i repot; den publika webbplatsen ändras inte och byggs inte om |
| Publicera det | Vercel bygger; några minuter senare finns inlägget på webbplatsen |
| Ladda upp en bild i mediabiblioteket | bilden visas där, som AVIF |
| Sök i administrationen | hittar publicerade inlägg och utkast |

## Del 8 (valfritt): En egen domän

1. Registrera en domän hos en registrar som du själv väljer.
2. I projektet hos Vercel: ”Settings” → ”Domains” → lägg till domänen. Vercel visar de DNS-poster som ska anges hos registraren.
3. När domänen svarar anger du den som bloggens adress i administrationens inställningar.
4. Ta bort `.vercel.app`-adressen under ”Domains” om du inte vill att bloggen ska kunna nås på två adresser.

Administrationen följer med: den finns under `/admin/` på den nya adressen. Om den själv skapade sin GitHub App visar inloggningssidan där var du anger den nya adressen hos GitHub. Annars ändras inget i appen.

## Hålla den uppdaterad

- **Uppdateringar av sig själva:** ett workflow hos GitHub (`.github/workflows/update.yml`) tittar varje dag. En ny version av programvaran eller ett tätat säkerhetshål tas över genast, allt annat på måndagar, och bara om bloggen fortfarande går att bygga. Misslyckas en uppdatering meddelar ett issue i bloggens repo det. I ett publikt repo stänger GitHub av workflowet efter 60 dagar utan aktivitet; ”Actions” → ”Update” → ”Enable workflow” slår på det igen.
- **Ny version av programvaran:** administrationen märker den. Den som är inloggad ser ett meddelande med en knapp; knappen höjer versionen i din bloggs `package.json`, och den commiten bygger om den publika webbplatsen och administrationen med den. För hand är det `npm install nuxt-gitpress@latest` i din bloggs mapp, sedan committa och pusha.
- **Du skriver inte längre:** ändra `"build"` till `"gitpress generate"` i din bloggs `package.json` och lägg till `"outputDirectory": ".output/public"` i `vercel.json`. Den publika webbplatsen fortsätter utan administrationen, och ingen server blir kvar som kan bli föråldrad.
- **Arbeta lokalt:** `git pull`, sedan `npm install`, så att din dator har den version av programvaran som repot anger. För att logga in lokalt kopierar du `.env.example` till `.env` och fyller i den.
- **Ett eget utseende:** kopiera mappen `node_modules/nuxt-gitpress/themes/twenty-twenty-four` till din blogg som `theme/` och ange det i `nuxt.config.ts` (kommentaren där säger hur). I `theme/app/assets/css/main.css` ändrar du raden `@source "../../../../../layers";` till `@source "../../../../node_modules/nuxt-gitpress/layers";`: den talar om för stilmallen var programvarans komponenter finns. README-avsnittet ”Creating a theme” räknar upp vad ett tema tillhandahåller.

## När något går fel

| Vad du ser | Orsak |
|---|---|
| `npm run dev` säger att ”gitpress” inte hittas | `npm install` har inte körts i bloggens mapp |
| Administrationen säger att inget repo är inställt, eller så avbryts bygget med ”No repository to save to” | projektet hos Vercel är inte kopplat till repot (”Settings” → ”Git”), eller så byggdes det innan det var det; koppla det och driftsätt igen |
| ”Logga in med GitHub” misslyckas direkt | ”Enable Device Flow” är avslaget i GitHub-appen, eller så saknas `NUXT_OAUTH_GITHUB_CLIENT_ID` eller är fel. Driftsätt igen efter att du har ändrat en variabel |
| Vid inloggningen ombeds du att tillåta åtkomst till repot | GitHub-appen är inte installerad för bloggens repo, eller så får kontot inte skriva till det |
| Alla måste logga in igen efter ett bygge | Vercel har tömt sin byggcache; se ”Förbli inloggad” i del 6 |
| Inläggen laddas inte i administrationen efter att `trailingSlash` har lagts till i `vercel.json` | ta bort det: det omdirigerar också de anrop som administrationen skickar till GitHub |
| En nyligen uppladdad bild svarar med 404 på den publika webbplatsen | den kommer ut med nästa bygge, alltså när något publicerat använder den |
| Sökningen i administrationen säger att indexet inte är tillgängligt | `url` i `settings.yml` är tom eller fel, eller så har den publika webbplatsen inte byggts sedan dess |

## Bloggar med två projekt

I bloggar som satts upp tidigare är administrationen ett andra projekt hos Vercel med en egen adress, och GitHub-appen har en client secret. En sådan blogg fortsätter att fungera som den är, uppdateringar inräknade. Inget behöver ändras.
