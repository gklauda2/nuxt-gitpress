# Zakładanie bloga krok po kroku

Od zera do działającego bloga z własnym panelem administracyjnym. English version: [setup.md](setup.md).

Na końcu masz:

- **repozytorium** na GitHubie, w którym leżą twoje teksty, obrazy i ustawienia,
- **publiczną witrynę**, serwowaną jako pliki statyczne,
- **panel administracyjny** pod `/admin/` tego samego adresu, w którym piszesz i przesyłasz pliki. Zanim zaczniesz, [wypróbuj taki panel](https://nuxt-gitpress.vercel.app/admin/): można w nim zmienić wszystko, nic nie zostaje zapisane.

Kroki korzystają z GitHuba jako miejsca na repozytorium i z Vercela jako hostingu, w obu przypadkach w planie bezpłatnym. Płatna jest tylko własna domena, a ta jest opcjonalna. Inne hostingi też się nadają, ale wymagają więcej własnej pracy: publiczna witryna to zwykłe pliki statyczne, a panel administracyjny wymaga hostingu, który uruchamia Node (zob. README).

Nazwy przycisków i menu podane są tutaj tak, jak GitHub i Vercel pokazują je po angielsku.

## Krótka droga: jednym przyciskiem

Bez terminala i bez instalowania czegokolwiek. Trzy kroki:

1. **Konto na GitHubie:** jeśli go nie masz, załóż je na stronie <https://github.com/signup>. Tam będą przechowywane twoje teksty i obrazy.
2. **Konto na Vercelu:** załóż je na stronie <https://vercel.com/signup> przez „Continue with GitHub”; bezpłatny plan nazywa się **Hobby**. Vercel udostępnia twój blog w internecie. Oferuje też GitLab i Bitbucket, ale panel administracyjny działa tylko z GitHubem.
3. **Twój blog:** [utwórz go tym przyciskiem](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Zamiast `my-blog` wpisz własną nazwę, stanie się częścią adresu, a repozytorium zostaw **prywatne**. Potem poczekaj, aż blog będzie gotowy. Żółte ostrzeżenia po drodze nie mają znaczenia.

Jeśli Vercel pyta, które repozytorium chcesz zaimportować, to przy zakładaniu konta zgubił przycisk: wróć tutaj i kliknij go jeszcze raz.

Teraz otwórz adres swojego bloga z `/admin/` na końcu. Panel administracyjny przeprowadzi cię przez utworzenie dostępu do GitHuba. Robi się to raz, potem już tylko się logujesz.

Warto wiedzieć:

- **Adres:** jeśli twoja nazwa jest zajęta, Vercel dodaje do niej słowo. Adres możesz zmienić w projekcie na Vercelu w „Settings” → „Domains”, najlepiej zanim pierwszy raz otworzysz panel administracyjny. Później strona logowania pokaże, gdzie wpisać nowy adres na GitHubie.
- **Prywatność:** repozytorium musi być prywatne. Zawiera twoje szkice i, w pliku `github-app.json`, klucz twojego dostępu. Sam blog i tak jest widoczny dla wszystkich.
- **Jeśli ktoś inny widział klucz:** otwórz swoją aplikację na GitHubie w „Settings” → „Developer settings” → „GitHub Apps”, wygeneruj nowy client secret i usuń stary. Potem wpisz nowy w `github-app.json`. Samo usunięcie pliku nie wystarczy: stary klucz zostaje w historii repozytorium.
- **Kopia zapasowa:** panel administracyjny ma do tego przycisk w menu „Narzędzia”. Dostajesz plik ZIP ze wszystkimi tekstami, obrazami i ustawieniami, bez klucza.
- **Blogi organizacji:** panel administracyjny tworzy swój dostęp tylko na twoim osobistym koncie. Jeśli repozytorium należy do organizacji, wybierz drogę ręczną.
- **Wspólne pisanie:** zaproś inne osoby w repozytorium na GitHubie, w „Settings” → „Collaborators”. Otwierają `/admin/` i logują się własnym kontem GitHuba; nie muszą niczego konfigurować. Jeśli twój blog powstał w wersji 0.9.0, otwórz najpierw swoją aplikację na GitHubie i wybierz „Danger zone” → „Make public”. Repozytorium pozostaje prywatne.

## Droga ręczna

W częściach od 2 do 4 musisz swobodnie posługiwać się terminalem; wszystko, co potem, dzieje się w przeglądarce.

## Czego potrzebujesz

| | Do czego |
|---|---|
| Komputer z [Node.js](https://nodejs.org) w wersji 22.5 lub nowszej i z [Gitem](https://git-scm.com) | utworzenie bloga i wypróbowanie go lokalnie |
| Adres e-mail | dwa konta |
| Opcjonalnie: eksport bloga z WordPressa | przeniesienie istniejącego bloga (część 3) |

Sprawdź oba programy w terminalu:

```bash
node --version
git --version
```

## Część 1: Konto na GitHubie

1. Otwórz <https://github.com/signup> i załóż konto. Nazwa konta pojawia się w adresie twojego repozytorium, nie na blogu.
2. Potwierdź adres e-mail.
3. Włącz uwierzytelnianie dwuskładnikowe („Settings” → „Password and authentication”). Kto dostanie się na to konto, może zmieniać bloga.

Jeśli na blogu pisze kilka osób, każda z nich potrzebuje własnego konta. Zaprasza się je w części 6.

## Część 2: Utwórz bloga na swoim komputerze

1. Utwórz swojego bloga. `myblog` to nazwa folderu, w którym zostanie umieszczony; używaj małych liter, cyfr i łączników:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Powstaje folder `myblog` ze wszystkim, czego blog potrzebuje, wypełniony przykładową treścią.

2. Zainstaluj oprogramowanie. Twój blog wymienia je jako zależność w swoim `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Uruchom go:

   ```bash
   npm run dev
   ```

   Panel administracyjny jest pod adresem <http://localhost:3200>; `npm run dev:public` pokazuje tam zamiast niego blog. Dopóki nie skonfigurujesz repozytorium, panel tylko pokazuje treść i niczego nie zapisuje. Serwer zatrzymasz kombinacją Ctrl+C.

4. Dostosuj go do siebie:

   | Plik | Co zmienić |
   |---|---|
   | `content/settings.yml` | tytuł, podtytuł, menu, kanały, stopka. Pole `url` zostaw puste, dopóki nie znasz adresu witryny (część 6). |
   | `nuxt.config.ts` | `defaultLocale`: język bloga (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | obraz nagłówka i ikona; ich ścieżki są w `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | usuń przykłady, których nie chcesz |

   README oprogramowania opisuje każdy plik i każde pole.

## Część 3 (opcjonalnie): Przenieś bloga z WordPressa

1. W WordPressie: „Narzędzia” → „Eksport” → „Wszystkie treści” → „Pobierz plik eksportu”. Dostajesz jeden plik XML.
2. W panelu administracyjnym nowego bloga otwórz „Narzędzia” → „Import bloga” i wybierz plik. Widzisz, co w nim jest; potem rozpocznij import.

Resztę robi GitHub: pobiera obrazy ze starego bloga, konwertuje je i umieszcza wszystko naraz w twoim nowym blogu. Przy małym blogu trwa to minuty, przy blogu z tysiącami obrazów godziny; w tym czasie możesz zamknąć okno. Zostaw starego bloga w sieci do końca importu. Jeśli import zatrzyma się w połowie, „Kontynuuj” wznowi go od miejsca, w którym się zatrzymał.

### Poleceniem

Możesz też importować na własnym komputerze, na przykład gdy starego bloga nie ma już w sieci, a masz kopię jego plików.

1. Pobierz plik eksportu tak jak opisano wyżej.
2. Skopiuj folder `wp-content/uploads` z serwera starego bloga na swój komputer (przez SFTP albo przez menedżer plików twojego hostingu). Jeśli stary blog jest jeszcze w sieci, możesz to pominąć i napisać poniżej `--fetch` zamiast `--uploads ścieżka/do/uploads`.
3. Usuń przykładowe wpisy i strony (`content/posts/*`, `content/pages/*`), chyba że chcesz je zachować.
4. W folderze swojego bloga najpierw zobacz, co by się stało, a potem importuj:

   ```bash
   npm run import -- ścieżka/do/export.xml --uploads ścieżka/do/uploads --dry-run
   npm run import -- ścieżka/do/export.xml --uploads ścieżka/do/uploads
   ```

### Co robi import

- Wpisy i strony stają się plikami Markdown. Wpis zachowuje swój numer, chyba że ma go tu już inny wpis; jego adres pozostaje taki, jaki był: import odczytuje z eksportu, jak stary blog budował adresy, i zapisuje to w `content/settings.yml` (`permalinks`). Adres, którego nie da się zachować, trafia do `content/redirects.yml` i jest przekierowywany na nowy. Jeśli stary blog pokazywał kategorie lub tagi pod innymi słowami niż `/category/` i `/tag/`, dodaj do polecenia `--category-base <słowo>` lub `--tag-base <słowo>`. Odnośniki między twoimi wpisami, do stron, kategorii i tagów są przepisywane na nowe adresy.
- Szkice, wpisy prywatne i zaplanowane stają się szkicami, tak samo wpisy z hasłem. Wpisy przyklejone stają się wpisami przypiętymi.
- Kategorie zachowują swoje drzewo (`content/categories.yml`); tagi są przejmowane bez zmian.
- Każdy plik z biblioteki mediów jest kopiowany do `public/uploads/<rok>/<miesiąc>/`. Pliki JPEG, PNG i WebP są konwertowane do AVIF i dostają węższe wersje dla małych ekranów, dokładnie tak jak przy przesyłaniu w panelu administracyjnym. Z opcją `--keep-originals` pliki zostają w swoim formacie i dostają tylko węższe wersje.
- Miniatury utworzone przez WordPressa (`zdjecie-300x200.jpg`) nie są przejmowane; odwołania do nich prowadzą do oryginału. Jeśli oryginału już nie ma, zastępuje go najszersza miniatura.
- Nic, co już istnieje, nie jest nadpisywane. Jeśli przebieg zostanie przerwany, uruchom go ponownie: będzie kontynuowany od miejsca, w którym się zatrzymał. Przy tysiącach obrazów konwersja trochę trwa.

### Czego nie robi

- Komentarze, użytkownicy, menu, widżety i ustawienia motywu nie są importowane. Menu zbuduj w `content/settings.yml`, a panel boczny w `content/sidebar/`.
- Shortcode'y wtyczek (formularze, slidery i tym podobne) zostają w tekście bez zmian. `[caption]` i `[gallery]` są konwertowane.
- Osadzone odtwarzacze stają się zwykłym odnośnikiem do filmu.

Potem przeczytaj `.data/import-report.txt`: znajdziesz tam brakujące pliki, teksty z pozostałymi shortcode'ami i wszystko, co zostało pominięte. Następnie uruchom bloga (`npm run dev`) i przejrzyj go.

Jeśli stary blog miał inny schemat adresów niż `/<numer>/<slug>/`, stare odnośniki z innych witryn nie znajdą już wpisów. Przekierowania dla nich to sprawa hostingu (na Vercelu: `redirects` w `vercel.json`).

## Część 4: Umieść bloga we własnym repozytorium

Folder twojego bloga staje się repozytorium. Zawiera twoją treść i kilka małych plików konfiguracyjnych; oprogramowanie nie jest jego częścią, jest tylko wymienione w `package.json`.

1. Na GitHubie: „+” → „New repository”. Nadaj mu nazwę, wybierz **Private** albo Public i utwórz je **bez** README, `.gitignore` i licencji. Prywatne repozytorium zachowuje szkice i historię twoich tekstów tylko dla ciebie.
2. W terminalu, w folderze swojego bloga:

   ```bash
   git init -b main
   git add .
   git commit -m "Początek bloga"
   git remote add origin https://github.com/<konto>/<repozytorium>.git
   git push -u origin main
   ```

   Przy pierwszym wypchnięciu Git pyta o logowanie. Po stronie GitHuba jest to okno przeglądarki albo osobisty token dostępu, nie twoje hasło.

Repozytorium na GitHubie powinno mieć mniej niż około 1 GB, a pojedynczy plik mniej niż 100 MB. Blog z wieloma tysiącami obrazów może do tego dojść; `--keep-originals` go powiększa.

## Część 5: Aplikacja GitHub App do logowania

**Czy repozytorium jest prywatne i należy do twojego osobistego konta? Wtedy pomiń tę część.** Panel administracyjny sam utworzy aplikację, gdy otworzysz go pierwszy raz.

Panel administracyjny loguje osoby przez GitHuba i zapisuje z ich uprawnieniami. Potrzebuje do tego aplikacji GitHub App, tworzonej raz na koncie, do którego należy repozytorium bloga. Nie trzeba kopiować żadnego hasła ani sekretu.

1. Na GitHubie: twoje zdjęcie → „Settings” → „Developer settings” → „GitHub Apps” → „New GitHub App”.
2. „GitHub App name”: dowolna wolna nazwa, na przykład nazwa twojego bloga. „Homepage URL”: dowolny adres, na przykład adres twojego repozytorium.
3. „Callback URL” / „Redirect URI”: zostaw puste. „Expire user authorization tokens” zostaw włączone.
4. „Enable Device Flow”: **włącz**. Dzięki temu logujesz się, wpisując na GitHubie krótki kod.
5. „Webhook”: wyłącz „Active”.
6. „Permissions” → „Repository permissions” → „Contents”: **Read and write**, „Commit statuses”: **Read-only**. Dzięki temu drugiemu uprawnieniu panel administracyjny może powiedzieć, kiedy zmiana jest online. Nic więcej.
7. „Where can this GitHub App be installed?”: „Any account”. Utwórz aplikację.
8. Na stronie aplikacji zanotuj dwie rzeczy: **Client ID** oraz **nazwę w jej adresie**, czyli ostatnią część `github.com/apps/<nazwa>` („Public link”). Żadna z nich nie jest tajna.
9. „Install App” → zainstaluj ją dla swojego konta, „Only select repositories” → repozytorium bloga.

## Część 6: Blog na Vercelu

Jeden projekt mieści jedno i drugie: publiczną witrynę oraz, pod `/admin/`, panel administracyjny.

1. Otwórz <https://vercel.com/signup>, wybierz plan **Hobby** i „Continue with GitHub”. Pozwól Vercelowi widzieć repozytorium twojego bloga (potrzebne jest tylko ono).
2. „Add New…” → „Project” → zaimportuj repozytorium bloga.
3. „Project Name”: na przykład `myblog`; staje się częścią adresu. Ustawień budowania nie zmieniaj: o sposobie budowania mówi plik `vercel.json` w twoim blogu.
4. „Environment Variables”: wpisz dwie wartości z części 5. Jeśli ta część została pominięta, nie wpisuj nic.

   | Zmienna | Wartość |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID aplikacji GitHub App |
   | `NUXT_EDITOR_APP_NAME` | nazwa w adresie aplikacji GitHub App |

   W którym repozytorium leży blog, budowanie dowiaduje się od Vercela.

5. „Deploy”. Budowanie instaluje oprogramowanie, buduje witrynę i panel administracyjny i trwa kilka minut; duży zaimportowany blog potrzebuje więcej czasu.
6. Blog jest teraz pod adresem `https://<nazwa projektu>.vercel.app`. Otwórz `https://<nazwa projektu>.vercel.app/admin/` i wybierz „Zaloguj się przez GitHub”: panel administracyjny pokazuje kod, wpisujesz go na GitHubie, a okno samo przechodzi dalej. GitHub podaje też miejsce, z którego pochodzi żądanie, na przykład Ashburn: to serwer bloga, a nie twoja lokalizacja. Wejdzie każdy, kto może zapisywać w repozytorium bloga. Wpisuj tylko kod wyświetlony przed chwilą w twojej własnej administracji, nigdy taki, który ktoś ci przysłał: osoba, która o niego poprosiła, zalogowałaby się z twoimi uprawnieniami.
7. W panelu administracyjnym otwórz „Ustawienia”, wpisz adres bloga i zapisz. Strony potrzebują go do swojego adresu kanonicznego i do obrazów pokazywanych przy udostępnianiu odnośnika.

Zapisanie w panelu administracyjnym jest commitem, a każdy commit, który zmienia coś widocznego, publikuje blog na nowo. Sam szkic albo sam przesłany obraz tego nie robi. Sam panel administracyjny jest budowany ponownie tylko wtedy, gdy zmieniają się oprogramowanie, motyw lub ustawienia.

**Więcej piszących:** w repozytorium bloga „Settings” → „Collaborators” → „Add people”. Logują się własnym kontem GitHuba. Zmienna `NUXT_EDITOR_ALLOWED_USERS` (nazwy kont oddzielone przecinkami) dodatkowo zawęża dostęp.

**Kto może publikować:** w bezpłatnym planie Vercel buduje blog z prywatnego repozytorium tylko wtedy, gdy zmiana pochodzi od właściciela projektu. Dlatego na początku publikować możesz tylko ty: pozostałe osoby zapisują szkice, a ty umieszczasz je w sieci. W „Ustawienia” → „Publikowanie” ty, i tylko ty, możesz pozwolić publikować wszystkim, którzy tu piszą. Wszystkie zmiany są wtedy zapisywane pod twoją nazwą; w repozytorium nadal zapisane jest, kto naprawdę je wprowadził. Kto ma prawo zapisu w repozytorium, może zmienić to ustawienie także bezpośrednio na GitHubie, zapraszaj więc tylko osoby, którym ufasz.

**Pozostawanie zalogowanym:** klucz, który pieczętuje logowanie, tworzy budowanie i jest on przechowywany w pamięci podręcznej budowania Vercela. Jeśli Vercel opróżni tę pamięć, wszyscy muszą zalogować się jeszcze raz. Aby to wykluczyć, ustaw zmienną `NUXT_APP_SECRET` na losowy ciąg co najmniej 32 znaków, na przykład otrzymany poleceniem `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Jeśli repozytorium bloga jest publiczne, ustaw ją w każdym przypadku, tylko dla środowiska „Production”: w przeciwnym razie kod działający w budowaniu podglądu mógłby odczytać klucz z pamięci podręcznej. Nowa wartość wylogowuje wszystkich.

### Skrót dla części 6

Jeśli program Vercel CLI jest zainstalowany i zalogowany (`npm i -g vercel`, potem `vercel login`), projekt zakłada jedno polecenie. Uruchom je w folderze bloga, gdy blog jest już na GitHubie (część 4):

```bash
npx gitpress deploy
```

Polecenie pyta o nazwę projektu, o domenę, jeśli ją masz (część 8), i o dwie rzeczy z części 5. Tworzy projekt, łączy go z repozytorium i zapisuje zmienne, w tym losowy `NUXT_APP_SECRET`. `--dry-run` pokazuje kroki i niczego nie zmienia; polecenie można bezpiecznie uruchomić ponownie. Następne wypchnięcie zmian buduje bloga.

## Część 7: Sprawdź, czy wszystko działa

| Sprawdzenie | Oczekiwany wynik |
|---|---|
| Otwórz publiczną witrynę | twoje wpisy, obraz nagłówka, menu |
| Wyszukaj słowo ze środka wpisu | wpis zostaje znaleziony |
| Zaloguj się pod `/admin/` | lista wpisów |
| Utwórz wpis jako szkic i zapisz | commit w repozytorium; publiczna witryna się nie zmienia i nie jest budowana ponownie |
| Opublikuj go | Vercel buduje; kilka minut później wpis jest na witrynie |
| Prześlij obraz w bibliotece mediów | obraz pojawia się tam jako AVIF |
| Wyszukaj w panelu administracyjnym | znajduje opublikowane wpisy i szkice |

## Część 8 (opcjonalnie): Własna domena

1. Zarejestruj domenę u wybranego rejestratora.
2. W projekcie na Vercelu: „Settings” → „Domains” → dodaj domenę. Vercel pokazuje rekordy DNS, które trzeba wpisać u rejestratora.
3. Gdy domena odpowiada, wpisz ją jako adres bloga w ustawieniach panelu administracyjnego.
4. Usuń adres `.vercel.app` z „Domains”, jeśli nie chcesz, żeby blog był dostępny pod dwoma adresami.

Panel administracyjny przenosi się razem z blogiem: jest pod `/admin/` nowego adresu. Jeśli sam utworzył swoją GitHub App, strona logowania pokaże tam, gdzie wpisać nowy adres na GitHubie. W przeciwnym razie w aplikacji nic się nie zmienia.

## Utrzymywanie aktualności

- **Aktualizacje same z siebie:** workflow na GitHubie (`.github/workflows/update.yml`) sprawdza to codziennie. Nową wersję oprogramowania lub załataną lukę bezpieczeństwa przejmuje od razu, całą resztę w poniedziałki, i tylko wtedy, gdy blog nadal da się z nią zbudować. Jeśli aktualizacja się nie uda, informuje o tym issue w repozytorium bloga. W publicznym repozytorium GitHub wyłącza workflow po 60 dniach bez aktywności; „Actions” → „Update” → „Enable workflow” włącza go ponownie.
- **Nowa wersja oprogramowania:** panel administracyjny ją zauważa. Zalogowana osoba widzi powiadomienie z przyciskiem; przycisk podnosi wersję w pliku `package.json` twojego bloga, a ten commit buduje z nią od nowa publiczną witrynę i panel administracyjny. Ręcznie robi się to poleceniem `npm install nuxt-gitpress@latest` w folderze swojego bloga, a potem commitem i wypchnięciem zmian.
- **Już nie piszesz:** w `package.json` swojego bloga zmień `"build"` na `"gitpress generate"`, a w `vercel.json` dodaj `"outputDirectory": ".output/public"`. Publiczna witryna działa dalej bez panelu administracyjnego i nie zostaje żaden serwer, który mógłby się zestarzeć.
- **Praca lokalna:** `git pull`, a potem `npm install`, żeby twój komputer miał tę wersję oprogramowania, którą wskazuje repozytorium. Żeby logować się lokalnie, skopiuj `.env.example` do `.env` i wypełnij go.
- **Własny wygląd:** skopiuj folder `node_modules/nuxt-gitpress/themes/twenty-twenty-four` do swojego bloga jako `theme/` i wskaż go w `nuxt.config.ts` (komentarz w tym pliku mówi jak). W pliku `theme/app/assets/css/main.css` zmień wiersz `@source "../../../../../layers";` na `@source "../../../../node_modules/nuxt-gitpress/layers";`: mówi on arkuszowi stylów, gdzie znajdują się komponenty oprogramowania. Sekcja README „Creating a theme” wymienia, co motyw dostarcza.

## Gdy coś pójdzie nie tak

| Co widzisz | Przyczyna |
|---|---|
| `npm run dev` informuje, że nie znaleziono „gitpress” | w folderze bloga nie uruchomiono `npm install` |
| Panel administracyjny informuje, że nie skonfigurowano repozytorium, albo budowanie zatrzymuje się z komunikatem „No repository to save to” | projekt na Vercelu nie jest połączony z repozytorium („Settings” → „Git”) albo został zbudowany, zanim je połączono; połącz go i wdróż ponownie |
| „Zaloguj się przez GitHub” od razu kończy się niepowodzeniem | w aplikacji GitHub App wyłączone jest „Enable Device Flow” albo `NUXT_OAUTH_GITHUB_CLIENT_ID` brakuje lub jest błędne. Po zmianie zmiennej wdróż ponownie |
| Logowanie prosi o przyznanie dostępu do repozytorium | aplikacja GitHub App nie jest zainstalowana dla repozytorium bloga albo konto nie może w nim zapisywać |
| Po budowaniu wszyscy muszą logować się od nowa | Vercel opróżnił pamięć podręczną budowania; zob. „Pozostawanie zalogowanym” w części 6 |
| Wpisy nie wczytują się w panelu administracyjnym po dodaniu `trailingSlash` do `vercel.json` | usuń to ustawienie: przekierowuje ono także żądania, które panel administracyjny wysyła do GitHuba |
| Świeżo przesłany obraz odpowiada na publicznej witrynie kodem 404 | pojawia się online przy następnym budowaniu, czyli wtedy, gdy używa go coś opublikowanego |
| Wyszukiwarka panelu administracyjnego informuje, że indeks jest niedostępny | `url` w `settings.yml` jest puste albo błędne, albo publiczna witryna nie była od tego czasu budowana |

## Blogi z dwoma projektami

W blogach założonych wcześniej panel administracyjny jest drugim projektem na Vercelu z własnym adresem, a aplikacja GitHub App ma Client secret. Taki blog działa dalej bez zmian, razem z aktualizacjami. Niczego nie trzeba zmieniać.
