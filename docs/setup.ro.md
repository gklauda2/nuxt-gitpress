# Instalarea unui blog, pas cu pas

De la zero la un blog funcțional, cu propria administrare.

În alte limbi: [English](setup.md) · [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Português (Brasil)](setup.pt-br.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Türkçe](setup.tr.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [简体中文](setup.zh.md) · [繁體中文](setup.zh-hant.md) · [한국어](setup.ko.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md). Versiunile în engleză și germană sunt întreținute de autor; celelalte sunt traduceri automate, pe care încă nu le-a verificat niciun vorbitor nativ. Acolo unde diferă, contează versiunea în engleză.

La final vei avea:

- un **repository** pe GitHub, care păstrează textele, imaginile și setările tale,
- un **site public**, servit ca fișiere statice,
- o **administrare** la `/admin/`, la aceeași adresă, unde scrii și încarci fișiere. [Încearcă una](https://nuxt-gitpress.vercel.app/admin/) înainte să începi: acolo poți modifica orice, nu se salvează nimic.

Pașii folosesc GitHub pentru repository și Vercel pentru găzduire, ambele în planurile gratuite. Costă bani doar un domeniu propriu, iar acesta este opțional. Merg și alte servicii de găzduire, cu mai multă muncă din partea ta: site-ul public este format din simple fișiere statice, iar administrarea are nevoie de un serviciu de găzduire care rulează Node (vezi README).

Numele butoanelor și ale meniurilor de la GitHub și Vercel apar aici în engleză, așa cum le vezi pe acele site-uri.

## Calea scurtă: dintr-un singur buton

Fără terminal și fără nimic de instalat. Trei pași:

1. **Cont GitHub:** dacă nu ai unul, creează-l la <https://github.com/signup>. Acolo se păstrează textele și imaginile tale.
2. **Cont Vercel:** creează-l la <https://vercel.com/signup> cu „Continue with GitHub”; planul gratuit se numește **Hobby**. Vercel îți pune blogul online. Oferă și GitLab și Bitbucket, dar administrarea funcționează doar cu GitHub.
3. **Blogul tău:** [creează-l cu acest buton](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). În loc de `my-blog`, scrie un nume ales de tine, care devine parte din adresă, și lasă repository-ul **privat**. Apoi așteaptă până când blogul este gata. Avertismentele galbene care apar pe parcurs nu contează.

Dacă Vercel te întreabă ce repository vrei să imporți, înseamnă că a pierdut urma butonului cât timp ți-ai creat contul: întoarce-te aici și apasă-l încă o dată.

Acum deschide adresa blogului tău cu `/admin/` la final. Administrarea te conduce prin crearea accesului ei la GitHub. Asta se întâmplă o singură dată; după aceea doar te autentifici.

Bine de știut:

- **Adresa:** dacă numele ales este deja ocupat, Vercel îi adaugă un cuvânt. Poți schimba adresa în proiectul de pe Vercel, la „Settings” → „Domains”, cel mai bine înainte de a deschide administrarea prima dată. Mai târziu, pagina de autentificare îți arată unde să introduci adresa nouă pe GitHub.
- **Privat:** repository-ul trebuie să fie privat. Conține ciornele tale și, în fișierul `github-app.json`, cheia accesului tău. Blogul în sine este oricum vizibil pentru toată lumea.
- **Dacă altcineva a văzut cheia:** deschide aplicația ta pe GitHub, la „Settings” → „Developer settings” → „GitHub Apps”, generează un client secret nou și șterge-l pe cel vechi. Apoi pune-l pe cel nou în `github-app.json`. Nu ajunge doar să ștergi fișierul: cheia veche rămâne în istoricul repository-ului.
- **Copie de siguranță:** administrarea are un buton pentru asta, la „Unelte”. Primești un fișier ZIP cu toate textele, imaginile și setările, fără cheie.
- **Bloguri ale unei organizații:** administrarea își creează accesul doar în contul tău personal. Dacă repository-ul aparține unei organizații, alege calea manuală.
- **Scris în echipă:** invită-i pe ceilalți în repository, pe GitHub, din „Settings” → „Collaborators”. Ei deschid `/admin/` și se autentifică cu propriul cont GitHub; nu au nimic de configurat. Dacă ți-ai creat blogul cu versiunea 0.9.0, deschide mai întâi aplicația ta pe GitHub și alege „Danger zone” → „Make public”. Repository-ul rămâne privat.

## Calea manuală

Pentru părțile 2–4 trebuie să te descurci cu un terminal; tot ce urmează după aceea se face în browser.

## De ce ai nevoie

| | La ce folosește |
|---|---|
| Un calculator cu [Node.js](https://nodejs.org) 22.5 sau mai nou și [Git](https://git-scm.com) | crearea blogului și testarea lui pe calculator |
| O adresă de e-mail | cele două conturi |
| Opțional: exportul unui blog WordPress | preluarea unui blog existent (partea 3) |

Verifică cele două programe într-un terminal:

```bash
node --version
git --version
```

## Partea 1: Contul GitHub

1. Deschide <https://github.com/signup> și creează un cont. Numele contului apare în adresa repository-ului, nu pe blog.
2. Confirmă adresa de e-mail.
3. Activează autentificarea în doi pași („Settings” → „Password and authentication”). Cine intră în acest cont poate modifica blogul.

Dacă mai multe persoane scriu pe blog, fiecare are nevoie de un cont propriu. Le inviți în partea 6.

## Partea 2: Creează blogul pe calculatorul tău

1. Creează blogul. `myblog` este numele dosarului în care va fi pus; folosește litere mici, cifre și cratime:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Comanda creează dosarul `myblog` cu tot ce îi trebuie unui blog, umplut cu conținut de exemplu.

2. Instalează software-ul. Blogul tău îl trece ca dependență în fișierul său `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Pornește-l:

   ```bash
   npm run dev
   ```

   Administrarea se găsește la <http://localhost:3200>; `npm run dev:public` arată în schimb blogul la aceeași adresă. Cât timp nu este configurat niciun repository, administrarea doar afișează conținutul și nu salvează. Oprești serverul cu Ctrl+C.

4. Personalizează-l:

   | Fișier | Ce schimbi |
   |---|---|
   | `content/settings.yml` | titlul, sloganul, meniul, canalele, subsolul. Lasă `url` gol până afli adresa site-ului (partea 6). |
   | `nuxt.config.ts` | `defaultLocale`: limba blogului (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | imaginea de antet și iconul; căile lor sunt în `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | șterge exemplele pe care nu le vrei |

   Fișierul README al software-ului descrie fiecare fișier și câmp.

## Partea 3 (opțional): Preia un blog WordPress

1. În WordPress: „Unelte” → „Exportă” → „Tot conținutul” → „Descarcă fișierul de export”. Primești un fișier XML.
2. În administrarea noului tău blog, deschide „Unelte” → „Importă un blog” și alege fișierul. Vezi ce conține; apoi pornește importul.

De restul se ocupă GitHub: preia imaginile de pe vechiul blog, le convertește și pune totul deodată în blogul tău nou. Durează câteva minute pentru un blog mic și ore pentru unul cu mii de imagini; între timp poți închide fereastra. Lasă vechiul blog online până se termină importul. Dacă se oprește la jumătate, „Continuă” reia de unde a rămas.

### Din linia de comandă

Poți importa și pe calculatorul tău, de exemplu dacă vechiul blog este deja offline și ai o copie a fișierelor lui.

1. Obține fișierul de export ca mai sus.
2. Copiază dosarul `wp-content/uploads` de pe serverul vechiului blog pe calculatorul tău (prin SFTP sau cu managerul de fișiere al furnizorului de găzduire). Dacă vechiul blog este încă online, poți sări peste acest pas și scrie mai jos `--fetch` în loc de `--uploads path/to/uploads`.
3. Elimină articolele și paginile de exemplu (`content/posts/*`, `content/pages/*`), dacă nu vrei să le păstrezi.
4. În dosarul blogului tău, vezi mai întâi ce s-ar întâmpla, apoi importă:

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

### Ce face importul

- Articolele și paginile devin fișiere Markdown. Un articol își păstrează numărul, dacă nu îl are deja alt articol de aici; adresa îi rămâne cum era: importul citește din export cum își construia vechiul blog adresele și scrie asta în `content/settings.yml` (`permalinks`). O adresă pe care nu o poate păstra este trecută în `content/redirects.yml` și redirecționată către cea nouă. Dacă vechiul blog afișa categoriile sau etichetele sub alte cuvinte decât `/category/` și `/tag/`, adaugă la comandă `--category-base <word>` sau `--tag-base <word>`. Legăturile dintre articole, către pagini, categorii și etichete sunt rescrise cu noile adrese.
- Ciornele și intrările private sau programate devin ciorne, la fel și articolele protejate cu parolă. Articolele reprezentative (sticky) devin articole fixate.
- Categoriile își păstrează arborele (`content/categories.yml`); etichetele sunt preluate așa cum sunt.
- Fiecare fișier din biblioteca media este copiat în `public/uploads/<year>/<month>/`. Fișierele JPEG, PNG și WebP sunt convertite în AVIF și primesc versiuni mai înguste pentru ecrane mici, exact ca la o încărcare din administrare. Cu `--keep-originals`, fișierele rămân în formatul lor și primesc doar versiunile mai înguste.
- Miniaturile create de WordPress (`photo-300x200.jpg`) nu sunt preluate; trimiterile către ele duc la original. Dacă un original lipsește, îi ia locul cea mai lată miniatură.
- Nimic din ce există nu este suprascris. Dacă rularea este întreruptă, pornește-o din nou: continuă de unde s-a oprit. La mii de imagini, conversia durează ceva timp.

### Ce nu face

- Comentariile, utilizatorii, meniurile, piesele și setările temei nu sunt importate. Construiește meniul în `content/settings.yml` și bara laterală în `content/sidebar/`.
- Scurtcodurile modulelor (formulare, carusele și altele asemenea) rămân în text așa cum sunt. `[caption]` și `[gallery]` sunt convertite.
- Playerele încorporate devin simple legături către videoclip.

După aceea, citește `.data/import-report.txt`: acolo sunt trecute fișierele lipsă, textele în care au rămas scurtcoduri și tot ce a fost omis. Apoi pornește blogul (`npm run dev`) și răsfoiește-l.

Dacă vechiul blog avea altă schemă de adrese decât `/<number>/<slug>/`, legăturile vechi de pe alte site-uri nu vor mai găsi articolele. Redirecționările pentru ele se fac la furnizorul de găzduire (pe Vercel: `redirects` în `vercel.json`).

## Partea 4: Pune blogul în propriul repository

Dosarul blogului tău devine un repository. Acesta conține conținutul tău și câteva fișiere mici de configurare; software-ul nu face parte din el, ci este doar menționat în `package.json`.

1. Pe GitHub: „+” → „New repository”. Dă-i un nume, alege **Private** sau Public și creează-l **fără** README, `.gitignore` sau licență. Într-un repository privat, ciornele și istoricul textelor tale rămân doar la tine.
2. Într-un terminal, în dosarul blogului:

   ```bash
   git init -b main
   git add .
   git commit -m "Începutul blogului"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   La primul push, Git îți cere să te autentifici. Pe GitHub, asta înseamnă o fereastră de browser sau un token de acces personal, nu parola ta.

Un repository GitHub ar trebui să rămână sub aproximativ 1 GB, iar un singur fișier sub 100 MB. Un blog cu multe mii de imagini poate ajunge acolo; `--keep-originals` îl face și mai mare.

## Partea 5: Aplicația GitHub App pentru autentificare

**Repository-ul este privat și aparține contului tău personal? Atunci sari peste această parte.** Administrarea creează singură aplicația când o deschizi prima dată.

Administrarea autentifică persoanele prin GitHub și salvează cu drepturile lor. Pentru asta are nevoie de o aplicație GitHub App, creată o singură dată în contul care deține repository-ul blogului. Nu ai de copiat nicio parolă și niciun secret.

1. Pe GitHub: poza ta → „Settings” → „Developer settings” → „GitHub Apps” → „New GitHub App”.
2. „GitHub App name”: orice nume liber, de exemplu numele blogului. „Homepage URL”: orice adresă, de exemplu cea a repository-ului.
3. „Callback URL” / „Redirect URI”: lasă câmpul gol. Lasă „Expire user authorization tokens” activat.
4. „Enable Device Flow”: **activează**. Astfel te autentifici introducând un cod scurt pe GitHub.
5. „Webhook”: dezactivează „Active”.
6. „Permissions” → „Repository permissions” → „Contents”: **Read and write**, „Commit statuses”: **Read-only**. Cu a doua permisiune, administrarea poate spune când o modificare este online. Nu acorda nimic altceva.
7. „Where can this GitHub App be installed?”: „Any account”. Creează aplicația.
8. Pe pagina aplicației, notează două lucruri: **Client ID** și **numele din adresa ei**, adică ultima parte din `github.com/apps/<name>` („Public link”). Niciunul nu este secret.
9. „Install App” → instaleaz-o pentru contul tău, „Only select repositories” → repository-ul blogului.

## Partea 6: Blogul pe Vercel

Un singur proiect le conține pe amândouă: site-ul public și, la `/admin/`, administrarea.

1. Deschide <https://vercel.com/signup>, alege planul **Hobby** și „Continue with GitHub”. Permite-i lui Vercel să vadă repository-ul blogului (doar de acesta este nevoie).
2. „Add New…” → „Project” → importă repository-ul blogului.
3. „Project Name”: de exemplu `myblog`; devine parte din adresă. Lasă setările de build cum sunt: fișierul `vercel.json` din blog spune cum se construiește.
4. „Environment Variables”: introdu cele două valori din partea 5. Dacă ai sărit peste ea, nu introduce nimic.

   | Variabilă | Valoare |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID-ul aplicației GitHub App |
   | `NUXT_EDITOR_APP_NAME` | numele din adresa aplicației GitHub App |

   În ce repository se află blogul, procesul de build află de la Vercel.

5. „Deploy”. Se instalează software-ul, se construiesc site-ul și administrarea, ceea ce durează câteva minute; un blog mare importat durează mai mult.
6. Blogul se află acum la `https://<project name>.vercel.app`. Deschide `https://<project name>.vercel.app/admin/` și alege „Autentifică-te cu GitHub”: administrarea arată un cod, îl introduci pe GitHub, iar fereastra continuă singură. GitHub arată un loc din care vine cererea, de exemplu Ashburn: este serverul blogului tău, nu locul în care te afli. Intră oricine poate scrie în repository-ul blogului. Introdu doar un cod pe care tocmai l-ai cerut tu, niciodată unul trimis de altcineva: cel care l-a cerut ar ajunge autentificat cu drepturile tale.
7. În administrare, la „Setări”: introdu adresa blogului și salvează. Paginile au nevoie de ea pentru adresa canonică și pentru imaginile afișate când cineva distribuie o legătură.

Fiecare salvare în administrare este un commit, iar fiecare commit care schimbă ceva vizibil publică blogul din nou. Doar o ciornă sau o imagine încărcată nu face asta. Administrarea în sine se reconstruiește numai când se schimbă software-ul, tema sau setările.

**Mai mulți autori:** în repository-ul blogului, „Settings” → „Collaborators” → „Add people”. Se autentifică cu propriul cont GitHub. Variabila `NUXT_EDITOR_ALLOWED_USERS` (nume de conturi, separate prin virgule) restrânge și mai mult accesul.

**Cine poate publica:** în planul gratuit, Vercel construiește un blog dintr-un repository privat doar când modificarea vine de la proprietarul proiectului. De aceea, la început poți publica doar tu: ceilalți salvează ciorne, iar tu le pui online. La „Setări” → „Publicare” tu, și numai tu, poți permite publicarea tuturor celor care scriu aici. Toate modificările sunt atunci salvate pe numele tău; în repository rămâne consemnat cine le-a făcut de fapt. Cine poate scrie în repository ar putea schimba această setare și direct pe GitHub, așa că invită doar persoane în care ai încredere.

**Rămâi autentificat:** cheia care sigilează autentificarea este generată la build și păstrată în cache-ul de build de la Vercel. Dacă Vercel golește acest cache, toată lumea trebuie să se autentifice din nou. Ca să eviți asta, setează variabila `NUXT_APP_SECRET` la un șir aleatoriu de cel puțin 32 de caractere, obținut de exemplu cu `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Dacă repository-ul blogului este public, seteaz-o neapărat, doar pentru mediul „Production”: altfel, codul care rulează într-un build de previzualizare ar putea citi cheia din cache. O valoare nouă deconectează pe toată lumea.

### Scurtătura pentru partea 6

Dacă ai Vercel CLI instalat și ești autentificat (`npm i -g vercel`, apoi `vercel login`), o singură comandă configurează proiectul. Rulează-o în dosarul blogului, după ce l-ai trimis pe GitHub (partea 4):

```bash
npx gitpress deploy
```

Comanda întreabă numele proiectului, un domeniu dacă ai unul (partea 8) și cele două lucruri din partea 5. Creează proiectul, îl conectează la repository și salvează variabilele, inclusiv un `NUXT_APP_SECRET` aleatoriu. `--dry-run` arată pașii și nu schimbă nimic; poți rula comanda din nou fără grijă. Următorul push construiește blogul.

## Partea 7: Verifică dacă totul funcționează

| Verificare | Rezultat așteptat |
|---|---|
| Deschide site-ul public | articolele tale, imaginea de antet, meniul |
| Caută un cuvânt din mijlocul unui articol | articolul este găsit |
| Autentifică-te la `/admin/` | lista articolelor |
| Creează un articol ca ciornă și salvează | un commit în repository; site-ul public nu se schimbă și nu se reconstruiește |
| Publică-l | Vercel construiește; după câteva minute, articolul apare pe site |
| Încarcă o imagine în biblioteca media | imaginea apare acolo, în format AVIF |
| Caută în administrare | găsește articolele publicate și ciornele |

## Partea 8 (opțional): Un domeniu propriu

1. Înregistrează un domeniu la un registrator ales de tine.
2. În proiectul de pe Vercel: „Settings” → „Domains” → adaugă domeniul. Vercel arată înregistrările DNS pe care trebuie să le introduci la registrator.
3. Când domeniul răspunde, introdu-l ca adresă a blogului în setările din administrare.
4. Elimină adresa `.vercel.app` din „Domains” dacă nu vrei ca blogul să fie accesibil la două adrese.

Administrarea se mută și ea: o găsești la `/admin/` pe adresa nouă. Dacă și-a creat singură aplicația GitHub App, pagina de autentificare de acolo îți arată unde să introduci adresa nouă pe GitHub. Altfel, la aplicație nu se schimbă nimic.

## Păstrează totul la zi

- **Actualizări automate:** un workflow de pe GitHub (`.github/workflows/update.yml`) verifică în fiecare zi. Preia imediat o versiune nouă a software-ului sau o remediere de securitate, iar restul lunea, și numai dacă blogul mai poate fi construit cu ele. Dacă o actualizare eșuează, te anunță un issue din repository-ul blogului. Într-un repository public, GitHub dezactivează workflow-ul după 60 de zile fără nicio activitate; „Actions” → „Update” → „Enable workflow” îl activează din nou.
- **Versiune nouă a software-ului:** administrarea o observă. Cine este autentificat vede o notificare cu un buton; butonul actualizează versiunea în `package.json` din blogul tău, iar acel commit reconstruiește site-ul public și administrarea cu ea. Manual, rulezi `npm install nuxt-gitpress@latest` în dosarul blogului, apoi faci commit și push.
- **Dacă nu mai scrii:** în `package.json` din blog, schimbă `"build"` în `"gitpress generate"`, iar în `vercel.json` adaugă `"outputDirectory": ".output/public"`. Site-ul public funcționează mai departe fără administrare și nu rămâne niciun server care să se învechească.
- **Lucrul pe calculator:** `git pull`, apoi `npm install`, ca să ai pe calculator versiunea software-ului indicată de repository. Pentru autentificarea locală, copiază `.env.example` în `.env` și completează-l.
- **Un aspect propriu:** copiază dosarul `node_modules/nuxt-gitpress/themes/twenty-twenty-four` în blogul tău ca `theme/` și indică-l în `nuxt.config.ts` (comentariul de acolo spune cum). În `theme/app/assets/css/main.css`, schimbă linia `@source "../../../../../layers";` în `@source "../../../../node_modules/nuxt-gitpress/layers";`: ea îi spune foii de stil unde se află componentele software-ului. Secțiunea „Creating a theme” din README enumeră ce oferă o temă.

## Când ceva nu merge

| Ce vezi | Cauza |
|---|---|
| `npm run dev` spune că „gitpress” nu este găsit | `npm install` nu a fost rulat în dosarul blogului |
| Administrarea spune că nu este configurat niciun repository sau build-ul se oprește cu „No repository to save to” | proiectul de pe Vercel nu este conectat la repository („Settings” → „Git”) sau a fost construit înainte de conectare; conectează-l și publică din nou |
| „Autentifică-te cu GitHub” eșuează imediat | „Enable Device Flow” este dezactivat în aplicația GitHub App sau `NUXT_OAUTH_GITHUB_CLIENT_ID` lipsește ori este greșit. După modificarea unei variabile, publică din nou |
| Autentificarea îți cere să permiți accesul la repository | aplicația GitHub App nu este instalată pentru repository-ul blogului sau contul nu poate scrie în el |
| După un build, toată lumea trebuie să se autentifice din nou | Vercel și-a golit cache-ul de build; vezi „Rămâi autentificat” în partea 6 |
| Articolele nu se mai încarcă în administrare după ce ai adăugat `trailingSlash` în `vercel.json` | elimină-l: redirecționează și cererile pe care administrarea le trimite la GitHub |
| O imagine abia încărcată răspunde cu 404 pe site-ul public | ajunge online la următorul build, adică atunci când o folosește ceva publicat |
| Căutarea din administrare spune că indexul nu este disponibil | `url` din `settings.yml` este gol sau greșit, ori site-ul public nu a mai fost construit de atunci |

## Bloguri cu două proiecte

La blogurile instalate mai demult, administrarea este un al doilea proiect pe Vercel, cu adresă proprie, iar aplicația GitHub App are un client secret. Un astfel de blog funcționează mai departe așa cum este, inclusiv actualizările. Nu trebuie schimbat nimic.
