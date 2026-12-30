# Založení blogu krok za krokem

Od nuly k běžícímu blogu s vlastní administrací. English version: [setup.md](setup.md).

Na konci máš:

- **repozitář** na GitHubu, ve kterém jsou tvoje texty, obrázky a nastavení,
- **veřejný web**, doručovaný jako statické soubory,
- **administraci** pod `/admin/` na stejné adrese, kde píšeš a nahráváš soubory. Než začneš, [jednu si vyzkoušej](https://nuxt-gitpress.vercel.app/admin/): dá se v ní měnit všechno, nic se neuloží.

Kroky používají GitHub pro repozitář a Vercel pro hosting, obojí v bezplatném tarifu. Peníze stojí jen vlastní doména, a ta je volitelná. Jiné hostingy fungují také, jen s větším množstvím vlastní práce: veřejný web jsou obyčejné statické soubory, administrace potřebuje hosting, který spouští Node (viz README).

Názvy tlačítek a nabídek jsou tu uvedeny tak, jak je GitHub a Vercel zobrazují v angličtině.

## Krátká cesta: jedním tlačítkem

Bez terminálu a bez instalace. Tři kroky:

1. **Účet na GitHubu:** pokud žádný nemáš, vytvoř si ho na <https://github.com/signup>. Tam budou uložené tvoje texty a obrázky.
2. **Účet na Vercelu:** vytvoř si ho na <https://vercel.com/signup> přes „Continue with GitHub“; bezplatný tarif se jmenuje **Hobby**. Vercel dá tvůj blog na internet. Nabízí také GitLab a Bitbucket, ale administrace funguje jen s GitHubem.
3. **Tvůj blog:** [vytvoř ho tímto tlačítkem](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Místo `my-blog` zadej vlastní název, stane se součástí adresy, a repozitář nech **soukromý**. Pak počkej, až bude blog hotový. Žlutá varování po cestě nic neznamenají.

Když se Vercel ptá, který repozitář chceš importovat, při zakládání účtu na tlačítko zapomněl: vrať se sem a klikni na něj ještě jednou.

Teď otevři adresu svého blogu s `/admin/` na konci. Administrace tě provede vytvořením svého přístupu ke GitHubu. To se dělá jen jednou, potom se už jen přihlašuješ.

Dobré vědět:

- **Adresa:** je-li tvůj název obsazený, Vercel k němu přidá slovo. Adresu můžeš změnit v projektu na Vercelu v „Settings“ → „Domains“, nejlépe dřív, než poprvé otevřeš administraci. Později ti přihlašovací stránka ukáže, kde na GitHubu zadat novou adresu.
- **Soukromí:** repozitář musí být soukromý. Jsou v něm tvoje koncepty a v souboru `github-app.json` klíč tvého přístupu. Samotný blog je přesto viditelný pro všechny.
- **Když klíč viděl někdo jiný:** otevři svou aplikaci na GitHubu v „Settings“ → „Developer settings“ → „GitHub Apps“, vygeneruj nový client secret a starý smaž. Potom nový zapiš do `github-app.json`. Jen smazat soubor nestačí: starý klíč zůstane v historii repozitáře.
- **Záloha:** administrace na ni má tlačítko v nabídce „Nástroje“. Dostaneš soubor ZIP se všemi texty, obrázky a nastavením, bez klíče.
- **Blogy organizace:** administrace vytváří svůj přístup jen ve tvém osobním účtu. Patří-li repozitář organizaci, zvol ruční cestu.
- **Psát společně:** pozvi ostatní v repozitáři na GitHubu, v „Settings“ → „Collaborators“. Otevřou `/admin/` a přihlásí se vlastním účtem GitHubu; nic nastavovat nemusí. Pokud tvůj blog vznikl ve verzi 0.9.0, otevři nejdřív svou aplikaci na GitHubu a zvol „Danger zone“ → „Make public“. Repozitář zůstává soukromý.

## Ruční cesta

V částech 2 až 4 bys měl umět pracovat s terminálem; všechno další se odehrává v prohlížeči.

## Co potřebuješ

| | K čemu |
|---|---|
| Počítač s [Node.js](https://nodejs.org) 22.5 nebo novějším a s [Gitem](https://git-scm.com) | vytvoření blogu a jeho vyzkoušení na vlastním počítači |
| E-mailovou adresu | dva účty |
| Volitelně: export blogu z WordPressu | převzetí existujícího blogu (část 3) |

Ověř oba programy v terminálu:

```bash
node --version
git --version
```

## Část 1: Účet na GitHubu

1. Otevři <https://github.com/signup> a vytvoř si účet. Název účtu se objeví v adrese tvého repozitáře, ne na blogu.
2. Potvrď e-mailovou adresu.
3. Zapni dvoufázové ověření („Settings“ → „Password and authentication“). Kdo se dostane do tohoto účtu, může blog měnit.

Pokud pro blog píše víc lidí, každý z nich potřebuje vlastní účet. Pozveš je v části 6.

## Část 2: Vytvoř blog na svém počítači

1. Vytvoř svůj blog. `myblog` je název složky, do které se uloží; použij malá písmena, číslice a spojovníky:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Vznikne složka `myblog` se vším, co blog potřebuje, naplněná ukázkovým obsahem.

2. Nainstaluj software. Tvůj blog ho uvádí jako závislost ve svém `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Spusť ho:

   ```bash
   npm run dev
   ```

   Administrace je na adrese <http://localhost:3200>; `npm run dev:public` tam místo ní ukáže blog. Dokud není nastavený repozitář, administrace obsah jen zobrazuje a neukládá. Server zastavíš klávesami Ctrl+C.

4. Přizpůsob si ho:

   | Soubor | Co změnit |
   |---|---|
   | `content/settings.yml` | název, podtitul, nabídka, kanály, patička. Pole `url` nech prázdné, dokud neznáš adresu webu (část 6). |
   | `nuxt.config.ts` | `defaultLocale`: jazyk blogu (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | obrázek v záhlaví a ikona; jejich cesty jsou v `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | smaž ukázky, které nechceš |

   README softwaru popisuje každý soubor a každé pole.

## Část 3 (volitelně): Převezmi blog z WordPressu

1. Ve WordPressu: „Nástroje“ → „Export“ → „Kompletní obsah“ → „Stáhnout soubor s exportem“. Dostaneš jeden soubor XML.
2. V administraci svého nového blogu otevři „Nástroje“ → „Import blogu“ a vyber soubor. Uvidíš, co v něm je; potom spusť import.

Zbytek udělá GitHub: stáhne obrázky ze starého blogu, převede je a všechno najednou vloží do tvého nového blogu. U malého blogu to trvá minuty, u blogu s tisíci obrázků hodiny; okno můžeš mezitím zavřít. Nech starý blog online, dokud import neskončí. Pokud se zastaví v polovině, „Pokračovat“ naváže tam, kde skončil.

### Příkazem

Importovat můžeš i na svém počítači, například když už je starý blog offline a máš kopii jeho souborů.

1. Získej soubor s exportem, jak je popsáno výše.
2. Zkopíruj složku `wp-content/uploads` ze serveru starého blogu na svůj počítač (přes SFTP nebo přes správce souborů svého hostingu). Pokud je starý blog ještě online, můžeš tento krok vynechat a níže místo `--uploads cesta/k/uploads` napsat `--fetch`.
3. Odstraň ukázkové příspěvky a stránky (`content/posts/*`, `content/pages/*`), pokud si je nechceš nechat.
4. Ve složce svého blogu se nejdřív podívej, co by se stalo, a pak importuj:

   ```bash
   npm run import -- cesta/k/export.xml --uploads cesta/k/uploads --dry-run
   npm run import -- cesta/k/export.xml --uploads cesta/k/uploads
   ```

### Co import dělá

- Z příspěvků a stránek se stanou soubory Markdown. Příspěvek si ponechá své číslo, ledaže ho tu už má jiný příspěvek; jeho adresa zůstane, jaká byla: import z exportu vyčte, jak starý blog skládal adresy, a zapíše to do `content/settings.yml` (`permalinks`). Adresu, kterou zachovat nelze, uvede v `content/redirects.yml` a přesměruje na novou. Pokud starý blog vedl rubriky nebo štítky pod jinými slovy než `/category/` a `/tag/`, přidej k příkazu `--category-base <slovo>` nebo `--tag-base <slovo>`. Odkazy mezi tvými příspěvky, na stránky, rubriky a štítky se přepíšou na nové adresy.
- Koncepty, soukromé a naplánované položky se stanou koncepty, stejně jako příspěvky s heslem. Z přilepených příspěvků se stanou připnuté příspěvky.
- Rubriky si ponechají svůj strom (`content/categories.yml`); štítky se převezmou tak, jak jsou.
- Každý soubor z knihovny médií se zkopíruje do `public/uploads/<rok>/<měsíc>/`. Soubory JPEG, PNG a WebP se převedou do AVIF a dostanou užší verze pro malé obrazovky, přesně jako při nahrání v administraci. S volbou `--keep-originals` zůstanou soubory ve svém formátu a dostanou jen užší verze.
- Náhledy, které vytvořil WordPress (`fotka-300x200.jpg`), se nepřebírají; odkazy na ně vedou na originál. Pokud originál chybí, zastoupí ho nejširší náhled.
- Nic existujícího se nepřepisuje. Pokud se běh přeruší, spusť ho znovu: pokračuje tam, kde skončil. U tisíců obrázků převod chvíli trvá.

### Co nedělá

- Komentáře, uživatelé, nabídky, widgety a nastavení šablony se neimportují. Nabídku sestav v `content/settings.yml` a postranní panel v `content/sidebar/`.
- Zkrácené zápisy pluginů (formuláře, slidery a podobně) zůstanou v textu tak, jak jsou. `[caption]` a `[gallery]` se převedou.
- Z vložených přehrávačů se stane obyčejný odkaz na video.

Potom si přečti `.data/import-report.txt`: jsou tam uvedeny chybějící soubory, texty se zbylými zkrácenými zápisy a všechno, co bylo přeskočeno. Pak blog spusť (`npm run dev`) a projdi si ho.

Pokud měl starý blog jiné schéma adres než `/<číslo>/<slug>/`, staré odkazy z cizích webů už příspěvky nenajdou. Přesměrování pro ně je věcí hostingu (na Vercelu: `redirects` ve `vercel.json`).

## Část 4: Ulož blog do vlastního repozitáře

Ze složky tvého blogu se stane repozitář. Obsahuje tvůj obsah a několik malých konfiguračních souborů; software jeho součástí není, je jen uveden v `package.json`.

1. Na GitHubu: „+“ → „New repository“. Pojmenuj ho, zvol **Private** nebo Public a vytvoř ho **bez** README, `.gitignore` a licence. Soukromý repozitář si koncepty a historii tvých textů nechá pro sebe.
2. V terminálu, ve složce svého blogu:

   ```bash
   git init -b main
   git add .
   git commit -m "Začátek blogu"
   git remote add origin https://github.com/<účet>/<repozitář>.git
   git push -u origin main
   ```

   Při prvním odeslání se Git zeptá na přihlášení. Na straně GitHubu je to okno prohlížeče nebo osobní přístupový token, ne tvoje heslo.

Repozitář na GitHubu by měl zůstat zhruba pod 1 GB a jednotlivý soubor pod 100 MB. Blog s mnoha tisíci obrázků toho může dosáhnout; `--keep-originals` ho zvětšuje.

## Část 5: Aplikace GitHub App pro přihlašování

**Je repozitář soukromý a patří tvému osobnímu účtu? Pak tuto část přeskoč.** Administrace si aplikaci vytvoří sama, když ji poprvé otevřeš.

Administrace přihlašuje lidi přes GitHub a ukládá s jejich právy. K tomu potřebuje aplikaci GitHub App, vytvořenou jednou v účtu, kterému patří repozitář blogu. Žádné heslo ani tajný klíč se nekopíruje.

1. Na GitHubu: tvůj obrázek → „Settings“ → „Developer settings“ → „GitHub Apps“ → „New GitHub App“.
2. „GitHub App name“: libovolný volný název, například název tvého blogu. „Homepage URL“: libovolná adresa, například adresa tvého repozitáře.
3. „Callback URL“ / „Redirect URI“: nech prázdné. „Expire user authorization tokens“ nech zapnuté.
4. „Enable Device Flow“: **zapni**. Díky tomu se přihlásíš zadáním krátkého kódu na GitHubu.
5. „Webhook“: vypni „Active“.
6. „Permissions“ → „Repository permissions“ → „Contents“: **Read and write**, „Commit statuses“: **Read-only**. Díky druhému oprávnění může administrace říct, kdy je změna online. Nic dalšího.
7. „Where can this GitHub App be installed?“: „Any account“. Vytvoř aplikaci.
8. Na stránce aplikace si poznamenej dvě věci: **Client ID** a **název v její adrese**, tedy poslední část `github.com/apps/<název>` („Public link“). Ani jedno není tajné.
9. „Install App“ → nainstaluj ji pro svůj účet, „Only select repositories“ → repozitář blogu.

## Část 6: Blog na Vercelu

Jeden projekt obsahuje obojí: veřejný web a pod `/admin/` administraci.

1. Otevři <https://vercel.com/signup>, zvol tarif **Hobby** a „Continue with GitHub“. Povol Vercelu vidět repozitář svého blogu (stačí jen ten).
2. „Add New…“ → „Project“ → importuj repozitář blogu.
3. „Project Name“: například `myblog`; stane se součástí adresy. Nastavení sestavení nech, jak jsou: jak se má sestavovat, říká soubor `vercel.json` v tvém blogu.
4. „Environment Variables“: zadej dvě hodnoty z části 5. Pokud je tahle část přeskočená, nezadávej nic.

   | Proměnná | Hodnota |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID aplikace GitHub App |
   | `NUXT_EDITOR_APP_NAME` | název v adrese aplikace GitHub App |

   Ve kterém repozitáři blog je, se sestavení dozví od Vercelu.

5. „Deploy“. Sestavení nainstaluje software, sestaví web i administraci a trvá několik minut; velký importovaný blog potřebuje víc času.
6. Blog je teď na adrese `https://<název projektu>.vercel.app`. Otevři `https://<název projektu>.vercel.app/admin/` a zvol „Přihlásit se přes GitHub“: administrace ukáže kód, ty ho zadáš na GitHubu a okno pokračuje samo. GitHub uvádí také místo, odkud žádost přichází, například Ashburn: je to server blogu, ne tvoje vlastní poloha. Dovnitř se dostane každý, kdo může zapisovat do repozitáře blogu. Zadávej jen kód, který ti právě ukázala tvoje vlastní administrace, nikdy ne takový, který ti někdo poslal: ten, kdo o něj požádal, by byl přihlášený s tvými právy.
7. V administraci otevři „Nastavení“, zadej adresu blogu a ulož. Stránky ji potřebují pro svou kanonickou adresu a pro obrázky zobrazované při sdílení odkazu.

Uložení v administraci je commit a každý commit, který mění něco viditelného, publikuje blog znovu. Samotný koncept nebo nahraný obrázek to nedělá. Samotná administrace se znovu sestavuje jen tehdy, když se změní software, šablona nebo nastavení.

**Další pisatelé:** v repozitáři blogu „Settings“ → „Collaborators“ → „Add people“. Přihlašují se vlastním účtem GitHubu. Proměnná `NUXT_EDITOR_ALLOWED_USERS` (názvy účtů oddělené čárkami) přístup dále zužuje.

**Kdo smí zveřejňovat:** v bezplatném tarifu Vercel sestaví blog ze soukromého repozitáře jen tehdy, když změna pochází od vlastníka projektu. Proto můžeš zpočátku zveřejňovat jen ty: ostatní ukládají koncepty a ty je dáváš online. V „Nastavení“ → „Zveřejňování“ můžeš ty, a jen ty, povolit zveřejňování všem, kdo sem píší. Všechny změny se pak ukládají pod tvým jménem; kdo je skutečně udělal, zůstává zaznamenáno v repozitáři. Kdo smí do repozitáře zapisovat, mohl by toto nastavení změnit i přímo na GitHubu, proto zvi jen lidi, kterým důvěřuješ.

**Trvalé přihlášení:** klíč, který pečetí přihlášení, vytvoří sestavení a uchovává se v mezipaměti sestavení Vercelu. Pokud Vercel tuto mezipaměť vyprázdní, všichni se musí přihlásit ještě jednou. Chceš-li to vyloučit, nastav proměnnou `NUXT_APP_SECRET` na náhodný řetězec o nejméně 32 znacích, například z příkazu `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Je-li repozitář blogu veřejný, nastav ji v každém případě, a to jen pro prostředí „Production“: kód spuštěný v náhledovém sestavení by jinak mohl klíč z mezipaměti přečíst. Nová hodnota všechny odhlásí.

### Zkratka pro část 6

Je-li nainstalován a přihlášen program Vercel CLI (`npm i -g vercel`, poté `vercel login`), projekt nastaví jediný příkaz. Spusť ho ve složce blogu, jakmile je blog na GitHubu (část 4):

```bash
npx gitpress deploy
```

Zeptá se na název projektu, na doménu, pokud nějakou máš (část 8), a na dvě věci z části 5. Vytvoří projekt, propojí ho s repozitářem a uloží proměnné, mezi nimi náhodný `NUXT_APP_SECRET`. `--dry-run` ukáže kroky a nic nezmění; příkaz lze bezpečně spustit znovu. Blog se sestaví při dalším odeslání změn.

## Část 7: Ověř, že všechno funguje

| Kontrola | Očekávaný výsledek |
|---|---|
| Otevři veřejný web | tvoje příspěvky, obrázek v záhlaví, nabídka |
| Vyhledej slovo z prostředku příspěvku | příspěvek se najde |
| Přihlas se na `/admin/` | seznam příspěvků |
| Vytvoř příspěvek jako koncept a ulož ho | commit v repozitáři; veřejný web se nemění a znovu se nesestavuje |
| Publikuj ho | Vercel sestavuje; o několik minut později je příspěvek na webu |
| Nahraj obrázek do knihovny médií | obrázek se tam objeví jako AVIF |
| Hledej v administraci | najde publikované příspěvky i koncepty |

## Část 8 (volitelně): Vlastní doména

1. Zaregistruj doménu u registrátora podle svého výběru.
2. V projektu na Vercelu: „Settings“ → „Domains“ → přidej doménu. Vercel ukáže záznamy DNS, které je třeba zadat u registrátora.
3. Až doména odpovídá, zadej ji jako adresu blogu v nastavení administrace.
4. Odeber adresu `.vercel.app` z „Domains“, pokud nechceš, aby byl blog dostupný dvakrát.

Administrace se přesune s blogem: najdeš ji na `/admin/` nové adresy. Pokud si svou GitHub App vytvořila sama, přihlašovací stránka tam ukáže, kde na GitHubu zadat novou adresu. V opačném případě se v aplikaci nic nemění.

## Udržování v aktuálním stavu

- **Aktualizace samy od sebe:** workflow na GitHubu (`.github/workflows/update.yml`) se dívá každý den. Novou verzi softwaru nebo opravenou bezpečnostní díru převezme hned, všechno ostatní v pondělí, a jen pokud se s tím blog dá stále sestavit. Když se aktualizace nepodaří, oznámí to issue v repozitáři blogu. Ve veřejném repozitáři GitHub workflow po 60 dnech bez aktivity vypne; znovu ho zapneš přes „Actions“ → „Update“ → „Enable workflow“.
- **Nová verze softwaru:** administrace si jí všimne. Kdo je přihlášen, uvidí upozornění s tlačítkem; tlačítko zvýší verzi v souboru `package.json` tvého blogu a tento commit s ní znovu sestaví veřejný web i administraci. Ručně to jde příkazem `npm install nuxt-gitpress@latest` ve složce svého blogu, potom vytvoř commit a odešli ho.
- **Už nepíšeš:** v souboru `package.json` svého blogu změň `"build"` na `"gitpress generate"` a do `vercel.json` přidej `"outputDirectory": ".output/public"`. Veřejný web běží dál i bez administrace a nezůstane žádný server, který by mohl zastarat.
- **Práce na vlastním počítači:** `git pull`, potom `npm install`, aby tvůj počítač měl tu verzi softwaru, kterou uvádí repozitář. Pro místní přihlašování zkopíruj `.env.example` do `.env` a vyplň ho.
- **Vlastní vzhled:** zkopíruj složku `node_modules/nuxt-gitpress/themes/twenty-twenty-four` do svého blogu jako `theme/` a uveď ho v `nuxt.config.ts` (komentář tam říká jak). V souboru `theme/app/assets/css/main.css` změň řádek `@source "../../../../../layers";` na `@source "../../../../node_modules/nuxt-gitpress/layers";`: říká stylopisu, kde jsou komponenty softwaru. Oddíl README „Creating a theme“ vyjmenovává, co šablona poskytuje.

## Když se něco pokazí

| Co vidíš | Příčina |
|---|---|
| `npm run dev` hlásí, že „gitpress“ nebylo nalezeno | ve složce blogu nebyl spuštěn `npm install` |
| Administrace hlásí, že není nastavený žádný repozitář, nebo se sestavení zastaví s hlášením „No repository to save to“ | projekt na Vercelu není propojený s repozitářem („Settings“ → „Git“), nebo byl sestaven dřív, než propojený byl; propoj ho a nasaď znovu |
| „Přihlásit se přes GitHub“ hned selže | v aplikaci GitHub App je vypnuté „Enable Device Flow“, nebo `NUXT_OAUTH_GITHUB_CLIENT_ID` chybí či je chybné. Po změně proměnné nasaď znovu |
| Přihlášení po tobě chce povolit přístup k repozitáři | aplikace GitHub App není nainstalována pro repozitář blogu, nebo do něj účet nemůže zapisovat |
| Po sestavení se všichni musí přihlásit znovu | Vercel vyprázdnil mezipaměť sestavení; viz „Trvalé přihlášení“ v části 6 |
| Příspěvky se v administraci nenačítají po přidání `trailingSlash` do `vercel.json` | odeber ho: přesměrovává i požadavky, které administrace posílá na GitHub |
| Čerstvě nahraný obrázek odpovídá na veřejném webu kódem 404 | dostane se online s příštím sestavením, tedy až ho použije něco publikovaného |
| Vyhledávání v administraci hlásí, že index není dostupný | `url` v `settings.yml` je prázdné nebo chybné, nebo veřejný web od té doby nebyl sestaven |

## Blogy se dvěma projekty

U dříve založených blogů je administrace druhým projektem na Vercelu s vlastní adresou a aplikace GitHub App má Client secret. Takový blog funguje dál tak, jak je, včetně aktualizací. Nic se měnit nemusí.
