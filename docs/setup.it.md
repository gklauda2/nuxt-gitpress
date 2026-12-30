# Mettere in piedi un blog, passo dopo passo

Da zero a un blog funzionante con una propria amministrazione. English version: [setup.md](setup.md).

Alla fine hai:

- un **repository** su GitHub che contiene i tuoi testi, le immagini e le impostazioni,
- un **sito pubblico**, servito come file statici,
- un’**amministrazione** sotto `/admin/` dello stesso indirizzo, dove scrivi e carichi i file. [Provane una](https://nuxt-gitpress.vercel.app/admin/) prima di cominciare: lì si può modificare tutto, non viene salvato nulla.

I passaggi usano GitHub per il repository e Vercel per l’hosting, entrambi nel piano gratuito. A costare è soltanto un dominio tuo, ed è facoltativo. Vanno bene anche altri host, con più lavoro da parte tua: il sito pubblico è fatto di semplici file statici, l’amministrazione ha bisogno di un host che esegua Node (vedi il README).

I nomi di pulsanti e menu sono riportati qui così come GitHub e Vercel li mostrano, in inglese.

## La via breve: con un clic

Senza terminale, e non c’è nulla da installare. Tre passaggi:

1. **Account GitHub:** se non ne hai ancora uno, creane uno su <https://github.com/signup>. Lì stanno i tuoi testi e le tue immagini.
2. **Account Vercel:** crealo su <https://vercel.com/signup> con «Continue with GitHub»; il piano gratuito si chiama **Hobby**. Vercel mette online il tuo blog. Propone anche GitLab e Bitbucket, ma l’amministrazione funziona solo con GitHub.
3. **Il tuo blog:** [crealo con questo pulsante](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Al posto di `my-blog` inserisci un nome tuo, che diventa parte dell’indirizzo, e lascia il repository **privato**. Poi aspetta che il blog sia pronto. Gli avvisi gialli lungo il percorso non hanno importanza.

Se Vercel chiede quale repository vuoi importare, significa che ha perso di vista il pulsante mentre creavi l’account: torna qui e premilo ancora una volta.

Ora apri l’indirizzo del tuo blog con `/admin/` in fondo. L’amministrazione ti guida nella creazione del suo accesso a GitHub. Succede una volta sola; dopo ti basta accedere.

Buono a sapersi:

- **L’indirizzo:** se il nome è già preso, Vercel aggiunge una parola. Puoi cambiare l’indirizzo nel progetto su Vercel in «Settings» → «Domains», meglio se prima di aprire l’amministrazione per la prima volta. Più tardi la pagina di accesso ti mostra dove inserire il nuovo indirizzo su GitHub.
- **Privato:** il repository deve essere privato. Contiene le tue bozze e, nel file `github-app.json`, la chiave del tuo accesso. Il blog, invece, è comunque visibile a tutti.
- **Se qualcun altro ha visto la chiave:** apri la tua App su GitHub in «Settings» → «Developer settings» → «GitHub Apps», genera un nuovo client secret ed elimina quello vecchio. Poi inserisci quello nuovo in `github-app.json`. Eliminare solo il file non basta: la vecchia chiave resta nella cronologia del repository.
- **Backup:** l’amministrazione ha un pulsante apposito in «Strumenti». Ottieni un file ZIP con tutti i testi, le immagini e le impostazioni, senza la chiave.
- **Blog di un’organizzazione:** l’amministrazione crea il suo accesso solo nel tuo account personale. Se il repository appartiene a un’organizzazione, segui la via manuale.
- **Scrivere in più persone:** invita gli altri nel repository su GitHub, in «Settings» → «Collaborators». Aprono `/admin/` e accedono con il proprio account GitHub; non devono configurare nulla. Se hai creato il blog con la versione 0.9.0, apri prima la tua App su GitHub e scegli «Danger zone» → «Make public». Il repository resta privato.

## La via manuale

Per le parti da 2 a 4 devi avere dimestichezza con un terminale; tutto il resto avviene nel browser.

## Che cosa ti serve

| | Per che cosa |
|---|---|
| Un computer con [Node.js](https://nodejs.org) 22.5 o successivo e [Git](https://git-scm.com) | creare il blog e provarlo in locale |
| Un indirizzo e-mail | i due account |
| Facoltativo: l’esportazione di un blog WordPress | riprendere un blog esistente (parte 3) |

Controlla i due programmi in un terminale:

```bash
node --version
git --version
```

## Parte 1: L’account GitHub

1. Apri <https://github.com/signup> e crea un account. Il nome dell’account compare nell’indirizzo del tuo repository, non sul blog.
2. Conferma l’indirizzo e-mail.
3. Attiva l’autenticazione a due fattori («Settings» → «Password and authentication»). Chi entra in questo account può modificare il blog.

Se più persone scrivono per il blog, ognuna ha bisogno di un account proprio. Vengono invitate nella parte 6.

## Parte 2: Creare il blog sul tuo computer

1. Crea il tuo blog. `myblog` è il nome della cartella in cui viene messo; usa lettere minuscole, cifre e trattini:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Questo crea la cartella `myblog` con tutto ciò che serve a un blog, riempita con i contenuti di esempio.

2. Installa il software. Il tuo blog lo indica come dipendenza nel suo `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Avvialo:

   ```bash
   npm run dev
   ```

   L’amministrazione si trova all’indirizzo <http://localhost:3200>; `npm run dev:public` mostra invece il blog allo stesso indirizzo. Finché non è configurato un repository, l’amministrazione mostra soltanto i contenuti e non salva. Ferma il server con Ctrl+C.

4. Adattalo alle tue esigenze:

   | File | Che cosa modificare |
   |---|---|
   | `content/settings.yml` | titolo, sottotitolo, menu, canali, piè di pagina. Lascia `url` vuoto finché non conosci l’indirizzo del sito (parte 6). |
   | `nuxt.config.ts` | `defaultLocale`: la lingua del blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | immagine di testata e icona; i loro percorsi sono in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | elimina gli esempi che non vuoi |

   Il README del software descrive ogni file e ogni campo.

## Parte 3 (facoltativa): Riprendere un blog WordPress

1. In WordPress: «Strumenti» → «Esporta» → «Tutti i contenuti» → «Scarica il file di esportazione». Ottieni un file XML.
2. Nell’amministrazione del tuo nuovo blog apri «Strumenti» → «Importa un blog» e scegli il file. Vedi che cosa contiene; poi avvia l’importazione.

Al resto pensa GitHub: recupera le immagini dal vecchio blog, le converte e mette tutto in una volta nel tuo nuovo blog. Per un blog piccolo ci vogliono minuti, per uno con migliaia di immagini ore; nel frattempo puoi chiudere la finestra. Lascia online il vecchio blog finché l’importazione non è terminata. Se si ferma a metà, «Continua» riprende da dove si era fermata.

### Con un comando

Puoi anche importare sul tuo computer, per esempio se il vecchio blog è già offline e hai una copia dei suoi file.

1. Procurati il file di esportazione come descritto sopra.
2. Copia la cartella `wp-content/uploads` dal server del vecchio blog sul tuo computer (via SFTP, oppure con il file manager del tuo host). Se il vecchio blog è ancora online, puoi farne a meno e scrivere qui sotto `--fetch` al posto di `--uploads percorso/di/uploads`.
3. Rimuovi gli articoli e le pagine di esempio (`content/posts/*`, `content/pages/*`), a meno che tu non voglia tenerli.
4. Nella cartella del tuo blog, guarda prima che cosa succederebbe, poi importa:

   ```bash
   npm run import -- percorso/di/export.xml --uploads percorso/di/uploads --dry-run
   npm run import -- percorso/di/export.xml --uploads percorso/di/uploads
   ```

### Che cosa fa l’importazione

- Articoli e pagine diventano file Markdown. Un articolo conserva il suo numero, a meno che qui non lo abbia già un altro articolo; il suo indirizzo resta quello di prima: l’importazione legge dall’esportazione come il vecchio blog costruiva gli indirizzi e lo scrive in `content/settings.yml` (`permalinks`). Un indirizzo che non può mantenere viene elencato in `content/redirects.yml` e reindirizzato a quello nuovo. Se il vecchio blog elencava categorie o tag sotto parole diverse da `/category/` e `/tag/`, aggiungi al comando `--category-base <parola>` o `--tag-base <parola>`. I link tra i tuoi articoli, verso pagine, categorie e tag vengono riscritti sui nuovi indirizzi.
- Le bozze, le voci private e quelle programmate diventano bozze, così come gli articoli protetti da password. Gli articoli in evidenza diventano articoli fissati in alto.
- Le categorie conservano il loro albero (`content/categories.yml`); i tag vengono ripresi così come sono.
- Ogni file della libreria media viene copiato in `public/uploads/<anno>/<mese>/`. JPEG, PNG e WebP vengono convertiti in AVIF e ricevono versioni più strette per gli schermi piccoli, esattamente come avviene con un caricamento nell’amministrazione. Con `--keep-originals` i file restano nel loro formato e ricevono soltanto le versioni più strette.
- Le miniature create da WordPress (`foto-300x200.jpg`) non vengono riprese; i riferimenti a esse portano all’originale. Se un originale non c’è più, lo sostituisce la miniatura più larga.
- Nulla di ciò che esiste viene sovrascritto. Se l’esecuzione si interrompe, avviala di nuovo: riprende da dove si era fermata. Con migliaia di immagini la conversione richiede un po’ di tempo.

### Che cosa non fa

- Commenti, utenti, menu, widget e impostazioni del tema non vengono importati. Costruisci il menu in `content/settings.yml` e la barra laterale sotto `content/sidebar/`.
- Gli shortcode dei plugin (moduli, slider e simili) restano nel testo così come sono. `[caption]` e `[gallery]` vengono convertiti.
- I player incorporati diventano un semplice link al video.

Dopo, leggi `.data/import-report.txt`: elenca i file mancanti, i testi con shortcode rimasti e tutto ciò che è stato saltato. Poi avvia il blog (`npm run dev`) e scorrilo.

Se il vecchio blog aveva uno schema di indirizzi diverso da `/<numero>/<slug>/`, i vecchi link da altri siti non troveranno più gli articoli. I reindirizzamenti per questi link sono compito dell’host (su Vercel: `redirects` in `vercel.json`).

## Parte 4: Mettere il blog in un repository proprio

La cartella del tuo blog diventa un repository. Contiene i tuoi contenuti e alcuni piccoli file di configurazione; il software non ne fa parte, è soltanto indicato in `package.json`.

1. Su GitHub: «+» → «New repository». Dagli un nome, scegli **Private** o Public e crealo **senza** README, `.gitignore` e licenza. Un repository privato tiene per te le bozze e la cronologia dei tuoi testi.
2. In un terminale, nella cartella del tuo blog:

   ```bash
   git init -b main
   git add .
   git commit -m "Inizio del blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   Al primo push Git ti chiede di accedere. Dal lato di GitHub si tratta di una finestra del browser o di un token di accesso personale, non della tua password.

Un repository su GitHub dovrebbe restare sotto circa 1 GB, e un singolo file sotto 100 MB. Un blog con molte migliaia di immagini può arrivarci; `--keep-originals` lo rende più grande.

## Parte 5: La GitHub App per l’accesso

**Il repository è privato e appartiene al tuo account personale? Allora salta questa parte.** L’amministrazione crea l’App da sola quando la apri per la prima volta.

L’amministrazione fa accedere le persone tramite GitHub e salva con i loro permessi. Per questo le serve una GitHub App, creata una sola volta nell’account che possiede il repository del blog. Non ci sono password né secret da copiare.

1. Su GitHub: la tua immagine → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: un qualsiasi nome libero, per esempio il nome del tuo blog. «Homepage URL»: un indirizzo qualsiasi, per esempio quello del tuo repository.
3. «Callback URL» / «Redirect URI»: lascia il campo vuoto. Lascia attivato «Expire user authorization tokens».
4. «Enable Device Flow»: **attivalo**. Ti permette di accedere inserendo un breve codice su GitHub.
5. «Webhook»: disattiva «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**, «Commit statuses»: **Read-only**. Con il secondo permesso l’amministrazione può dire quando una modifica è online. Non concedere altri permessi.
7. «Where can this GitHub App be installed?»: «Any account». Crea l’app.
8. Nella pagina dell’app annota due cose: il **Client ID** e il **nome nel suo indirizzo**, l’ultima parte di `github.com/apps/<nome>` («Public link»). Nessuno dei due è segreto.
9. «Install App» → installala per il tuo account, «Only select repositories» → il repository del blog.

## Parte 6: Il blog su Vercel

Un solo progetto contiene entrambi: il sito pubblico e, sotto `/admin/`, l’amministrazione.

1. Apri <https://vercel.com/signup>, scegli il piano **Hobby** e «Continue with GitHub». Consenti a Vercel di vedere il repository del tuo blog (serve soltanto quello).
2. «Add New…» → «Project» → importa il repository del blog.
3. «Project Name»: per esempio `myblog`; diventa parte dell’indirizzo. Lascia le impostazioni di build così come sono: il file `vercel.json` nel tuo blog dice come costruire.
4. «Environment Variables»: inserisci i due dati della parte 5. Se l’hai saltata, non inserire nulla.

   | Variabile | Valore |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | il Client ID della GitHub App |
   | `NUXT_EDITOR_APP_NAME` | il nome nell’indirizzo della GitHub App |

   In quale repository si trovi il blog, la build lo viene a sapere da Vercel.

5. «Deploy». La build installa il software, costruisce sito e amministrazione e richiede qualche minuto; un grande blog importato richiede più tempo.
6. Il blog ora si trova all’indirizzo `https://<nome del progetto>.vercel.app`. Apri `https://<nome del progetto>.vercel.app/admin/` e scegli «Accedi con GitHub»: l’amministrazione mostra un codice, tu lo inserisci su GitHub e la finestra prosegue da sola. GitHub indica anche un luogo da cui proviene la richiesta, per esempio Ashburn: è quello del server del tuo blog, non il tuo. Entra chiunque possa scrivere nel repository del blog. Inserisci solo un codice che hai appena richiesto tu, mai uno che qualcuno ti ha inviato: chi lo ha richiesto accederebbe con i tuoi permessi.
7. Nell’amministrazione, «Impostazioni»: inserisci l’indirizzo del blog e salva. Le pagine ne hanno bisogno per il loro indirizzo canonico e per le immagini mostrate quando un link viene condiviso.

Salvare nell’amministrazione è un commit, e ogni commit che cambia qualcosa di visibile pubblica di nuovo il blog. Una bozza o un’immagine caricata, da sole, no. L’amministrazione stessa viene ricostruita soltanto quando cambiano il software, il tema o le impostazioni.

**Altri autori:** nel repository del blog, «Settings» → «Collaborators» → «Add people». Accedono con il proprio account GitHub. La variabile `NUXT_EDITOR_ALLOWED_USERS` (nomi degli account, separati da virgole) restringe ulteriormente l’accesso.

**Chi può pubblicare:** nel piano gratuito, Vercel compila un blog da un repository privato solo se la modifica arriva dal proprietario del progetto. Per questo all’inizio puoi pubblicare solo tu: gli altri salvano bozze e sei tu a metterle online. In «Impostazioni» → «Pubblicazione» tu, e solo tu, puoi permettere di pubblicare a tutti quelli che scrivono qui. Tutte le modifiche vengono allora salvate a tuo nome; nel repository resta comunque registrato chi le ha fatte davvero. Chi può scrivere nel repository potrebbe cambiare questa impostazione anche direttamente su GitHub: invita quindi solo persone di cui ti fidi.

**Restare connessi:** la chiave che sigilla l’accesso viene generata dalla build e conservata nella cache di build di Vercel. Se Vercel svuota quella cache, tutti devono accedere di nuovo una volta. Per escluderlo, imposta la variabile `NUXT_APP_SECRET` su una stringa casuale di almeno 32 caratteri, ottenuta per esempio con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Se il repository del blog è pubblico, impostala in ogni caso, solo per l’ambiente «Production»: altrimenti il codice eseguito in una build di anteprima potrebbe leggere la chiave dalla cache. Un nuovo valore disconnette tutti.

### La scorciatoia per la parte 6

Se la CLI di Vercel è installata e con l’accesso effettuato (`npm i -g vercel`, poi `vercel login`), un solo comando configura il progetto. Eseguilo nella cartella del blog dopo averlo caricato su GitHub (parte 4):

```bash
npx gitpress deploy
```

Chiede il nome del progetto, un dominio se ne hai uno (parte 8) e i due dati della parte 5. Crea il progetto, lo collega al repository e salva le variabili, tra cui un `NUXT_APP_SECRET` casuale. `--dry-run` mostra i passaggi senza cambiare nulla; il comando si può ripetere senza rischi. Il push successivo costruisce il blog.

## Parte 7: Verificare che tutto funzioni

| Verifica | Risultato atteso |
|---|---|
| Aprire il sito pubblico | i tuoi articoli, l’immagine di testata, il menu |
| Cercare una parola a metà di un articolo | l’articolo viene trovato |
| Accedere sotto `/admin/` | l’elenco degli articoli |
| Creare un articolo come bozza e salvare | un commit nel repository; il sito pubblico non cambia e non viene ricostruito |
| Pubblicarlo | Vercel costruisce; qualche minuto dopo l’articolo è sul sito |
| Caricare un’immagine nella libreria media | l’immagine compare lì, in AVIF |
| Cercare nell’amministrazione | trova articoli pubblicati e bozze |

## Parte 8 (facoltativa): Un dominio tuo

1. Registra un dominio presso un registrar a tua scelta.
2. Nel progetto su Vercel: «Settings» → «Domains» → aggiungi il dominio. Vercel mostra i record DNS da inserire presso il registrar.
3. Quando il dominio risponde, inseriscilo come indirizzo del blog nelle impostazioni dell’amministrazione.
4. Rimuovi l’indirizzo `.vercel.app` da «Domains» se non vuoi che il blog sia raggiungibile due volte.

L’amministrazione si sposta insieme: si trova sotto `/admin/` del nuovo indirizzo. Se ha creato da sola la sua GitHub App, la pagina di accesso lì ti mostra dove inserire il nuovo indirizzo su GitHub. Altrimenti per l’App non cambia nulla.

## Tenerlo aggiornato

- **Aggiornamenti automatici:** un workflow su GitHub (`.github/workflows/update.yml`) controlla ogni giorno. Una nuova versione del software o una falla di sicurezza corretta vengono riprese subito, tutto il resto il lunedì, e solo se il blog si può ancora costruire. Se un aggiornamento non riesce, lo segnala una issue nel repository del blog. In un repository pubblico GitHub disattiva il workflow dopo 60 giorni senza attività; «Actions» → «Update» → «Enable workflow» lo riattiva.
- **Nuova versione del software:** l’amministrazione se ne accorge. Chi ha effettuato l’accesso vede un avviso con un pulsante; il pulsante alza la versione nel `package.json` del tuo blog, e quel commit ricostruisce il sito pubblico e con esso l’amministrazione. A mano si fa con `npm install nuxt-gitpress@latest` nella cartella del tuo blog, poi un commit e un push.
- **Non scrivi più:** nel `package.json` del tuo blog, cambia `"build"` in `"gitpress generate"`, e in `vercel.json` aggiungi `"outputDirectory": ".output/public"`. Il sito pubblico continua senza l’amministrazione e non resta nessun server che possa invecchiare.
- **Lavorare in locale:** `git pull`, poi `npm install`, in modo che il tuo computer abbia la versione del software indicata dal repository. Per accedere in locale, copia `.env.example` in `.env` e compilalo.
- **Un aspetto tuo:** copia la cartella `node_modules/nuxt-gitpress/themes/twenty-twenty-four` nel tuo blog come `theme/` e indicala in `nuxt.config.ts` (il commento lì spiega come). In `theme/app/assets/css/main.css`, cambia la riga `@source "../../../../../layers";` in `@source "../../../../node_modules/nuxt-gitpress/layers";`: dice al foglio di stile dove si trovano i componenti del software. La sezione «Creating a theme» del README elenca ciò che un tema fornisce.

## Quando qualcosa va storto

| Che cosa vedi | Causa |
|---|---|
| `npm run dev` dice che «gitpress» non è stato trovato | `npm install` non è stato eseguito nella cartella del blog |
| L’amministrazione dice che non è configurato nessun repository, oppure la build si interrompe con «No repository to save to» | il progetto su Vercel non è collegato al repository («Settings» → «Git»), oppure è stato costruito prima di esserlo; collegalo e fai di nuovo il deployment |
| «Accedi con GitHub» fallisce subito | «Enable Device Flow» è disattivato nella GitHub App, oppure `NUXT_OAUTH_GITHUB_CLIENT_ID` manca o è errato. Dopo aver modificato una variabile, fai di nuovo il deployment |
| L’accesso ti chiede di consentire l’accesso al repository | la GitHub App non è installata per il repository del blog, oppure l’account non può scrivervi |
| Dopo una build tutti devono accedere di nuovo | Vercel ha svuotato la sua cache di build; vedi «Restare connessi» nella parte 6 |
| Gli articoli non si caricano nell’amministrazione dopo aver aggiunto `trailingSlash` a `vercel.json` | rimuovilo: reindirizza anche le richieste che l’amministrazione invia a GitHub |
| Un’immagine appena caricata risponde con 404 sul sito pubblico | va online con la prossima build, cioè quando qualcosa di pubblicato la usa |
| La ricerca dell’amministrazione dice che l’indice non è disponibile | `url` in `settings.yml` è vuoto o errato, oppure il sito pubblico non è stato costruito da allora |

## Blog con due progetti

Nei blog configurati in precedenza l’amministrazione è un secondo progetto su Vercel con un indirizzo proprio, e la GitHub App ha un client secret. Un blog così continua a funzionare com’è, aggiornamenti compresi. Non c’è nulla da cambiare.
