# Adım adım blog kurulumu

Sıfırdan, kendi yönetim paneli olan çalışan bir bloga.

Diğer dillerde: [English](setup.md) · [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Português (Brasil)](setup.pt-br.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Română](setup.ro.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [简体中文](setup.zh.md) · [繁體中文](setup.zh-hant.md) · [한국어](setup.ko.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md). İngilizce ve Almanca sürümlerin bakımını geliştirici yapıyor; diğerleri, henüz ana dili o dil olan kimsenin gözden geçirmediği makine çevirileridir. Aralarında fark olursa İngilizce dosya ([setup.md](setup.md)) geçerlidir.

Sonunda elinizde şunlar olur:

- GitHub’da metinlerinizi, görsellerinizi ve ayarlarınızı tutan bir **depo**,
- statik dosyalar olarak sunulan **herkese açık bir site**,
- aynı adresin `/admin/` yolunda, yazı yazıp dosya yüklediğiniz bir **yönetim paneli**. Başlamadan önce [bir tanesini deneyin](https://nuxt-gitpress.vercel.app/admin/): orada her şeyi değiştirebilirsiniz, hiçbir şey kaydedilmez.

Adımlarda depo için GitHub, barındırma için Vercel kullanılır; ikisinin de ücretsiz planı yeterlidir. Para tutan tek şey kendi alan adınızdır, o da isteğe bağlıdır. Başka barındırma sağlayıcıları da olur, ama kendiniz daha çok uğraşırsınız: herkese açık site düz statik dosyalardan oluşur, yönetim paneli ise Node çalıştıran bir sağlayıcı ister (README dosyasına bakın).

## Kısa yol: tek düğmeyle

Terminal gerekmez, bir şey kurmanız da gerekmez. Üç adım:

1. **GitHub hesabı:** yoksa <https://github.com/signup> adresinden bir tane açın. Metinleriniz ve görselleriniz orada saklanır.
2. **Vercel hesabı:** <https://vercel.com/signup> adresinde “Continue with GitHub” ile bir hesap açın; ücretsiz planın adı **Hobby**. Blogunuzu internette yayına alan Vercel’dir. GitLab ve Bitbucket seçenekleri de sunar, ama yönetim paneli yalnızca GitHub ile çalışır.
3. **Blogunuz:** [bu düğmeyle oluşturun](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). `my-blog` yerine kendi seçtiğiniz bir ad girin (bu ad adresin bir parçası olur) ve depoyu **özel** bırakın. Ardından blog hazır olana kadar bekleyin. Bu sırada çıkan sarı uyarılar önemli değildir.

Vercel hangi depoyu içe aktarmak istediğinizi sorarsa, hesabınız oluşturulurken düğmeyi gözden kaybetmiş demektir: buraya dönüp düğmeye bir kez daha basın.

Şimdi blogunuzun adresini sonuna `/admin/` ekleyerek açın. Yönetim paneli, GitHub’a erişimini oluştururken size adım adım yol gösterir. Bu bir kez yapılır; sonrasında yalnızca giriş yaparsınız.

Bilmeniz iyi olur:

- **Adres:** seçtiğiniz ad doluysa Vercel ona bir sözcük ekler. Adresi Vercel’deki projede “Settings” → “Domains” altında değiştirebilirsiniz; bunu yönetim panelini ilk kez açmadan önce yapmanız en iyisidir. Sonradan değiştirirseniz giriş sayfası, yeni adresi GitHub’da nereye gireceğinizi gösterir.
- **Gizlilik:** depo özel olmalıdır. Taslaklarınızı ve `github-app.json` dosyasında erişiminizin anahtarını barındırır. Blogun kendisi yine de herkese görünür.
- **Anahtarı başkası gördüyse:** GitHub’da “Settings” → “Developer settings” → “GitHub Apps” altında App’inizi açın, yeni bir client secret oluşturup eskisini silin. Sonra yenisini `github-app.json` dosyasına yazın. Yalnızca dosyayı silmek yetmez: eski anahtar deponun geçmişinde kalır.
- **Yedek:** yönetim panelinde “Araçlar” altında bunun için bir düğme vardır. Tüm metinleri, görselleri ve ayarları içeren, anahtarı içermeyen bir ZIP dosyası alırsınız.
- **Bir organizasyona ait bloglar:** yönetim paneli erişimini yalnızca kişisel hesabınızda oluşturur. Depo bir organizasyona aitse elle kurulum yolunu izleyin.
- **Başkalarıyla birlikte yazmak:** onları GitHub’daki depoda “Settings” → “Collaborators” altından davet edin. `/admin/` adresini açıp kendi GitHub hesaplarıyla giriş yaparlar; ayrıca bir şey kurmaları gerekmez. Blogunuzu 0.9.0 sürümüyle oluşturduysanız önce GitHub’da App’inizi açıp “Danger zone” → “Make public” seçeneğini kullanın. Depo özel kalır.

## Elle kurulum yolu

2–4. bölümler için terminal kullanmaya alışık olmalısınız; sonraki her şey tarayıcıda yapılır.

## Gerekenler

| | Ne için |
|---|---|
| [Node.js](https://nodejs.org) 22.5 veya üstü ile [Git](https://git-scm.com) kurulu bir bilgisayar | blogu oluşturmak ve yerelde denemek |
| Bir e-posta adresi | iki hesap |
| İsteğe bağlı: bir WordPress blogunun dışa aktarma dosyası | mevcut bir blogu devralmak (3. bölüm) |

İki programı bir terminalde denetleyin:

```bash
node --version
git --version
```

## 1. bölüm: GitHub hesabı

1. <https://github.com/signup> adresini açıp bir hesap oluşturun. Hesap adı deponuzun adresinde görünür, blogda görünmez.
2. E-posta adresini doğrulayın.
3. İki adımlı doğrulamayı açın (“Settings” → “Password and authentication”). Bu hesaba giren kişi blogu değiştirebilir.

Blogda birkaç kişi yazacaksa her birinin kendi hesabı olmalıdır. Onları 6. bölümde davet edersiniz.

## 2. bölüm: Blogu bilgisayarınızda oluşturun

1. Blogunuzu oluşturun. `myblog`, blogun konacağı klasörün adıdır; küçük harf, rakam ve tire kullanın:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Bu komut, bir blogun ihtiyaç duyduğu her şeyi içeren ve örnek içerikle doldurulmuş `myblog` klasörünü oluşturur.

2. Yazılımı kurun. Blogunuz onu `package.json` dosyasında bağımlılık olarak belirtir:

   ```bash
   cd myblog
   npm install
   ```

3. Çalıştırın:

   ```bash
   npm run dev
   ```

   Yönetim paneli <http://localhost:3200> adresindedir; `npm run dev:public` ise aynı adreste blogu gösterir. Depo yapılandırılmamışsa yönetim paneli içeriği yalnızca gösterir, kaydetmez. Sunucuyu Ctrl+C ile durdurun.

4. Blogu kendinize göre uyarlayın:

   | Dosya | Ne değiştirilir |
   |---|---|
   | `content/settings.yml` | başlık, slogan, menü, kanallar, alt bilgi. Sitenin adresini öğrenene kadar `url` alanını boş bırakın (6. bölüm). |
   | `nuxt.config.ts` | `defaultLocale`: blogun dili (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | üst görsel ve site simgesi; yolları `settings.yml` dosyasındadır |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | istemediğiniz örnekleri silin |

   Yazılımın README dosyası her dosyayı ve alanı açıklar.

## 3. bölüm (isteğe bağlı): Bir WordPress blogunu devralın

1. WordPress’te: “Araçlar” → “Dışa aktar” → “Tüm içerik” → “Dışa aktarma dosyasını indir”. Bir XML dosyası elde edersiniz.
2. Yeni blogunuzun yönetim panelinde “Araçlar” → “Blog içe aktar” bölümünü açıp dosyayı seçin. İçinde neler olduğunu görürsünüz; ardından içe aktarmayı başlatın.

Gerisini GitHub yapar: görselleri eski blogdan alır, dönüştürür ve her şeyi tek seferde yeni blogunuza koyar. Bu, küçük bir blogda dakikalar, binlerce görseli olan bir blogda saatler sürer; bu sırada pencereyi kapatabilirsiniz. İçe aktarma bitene kadar eski blogu yayında tutun. Yarıda kalırsa “Devam et” düğmesi kaldığı yerden sürdürür.

### Komutla

İçe aktarmayı kendi bilgisayarınızda da yapabilirsiniz; örneğin eski blog artık yayında değilse ve dosyalarının bir kopyası sizdeyse.

1. Dışa aktarma dosyasını yukarıdaki gibi alın.
2. Eski blogun sunucusundaki `wp-content/uploads` klasörünü bilgisayarınıza kopyalayın (SFTP ile veya barındırma sağlayıcınızın dosya yöneticisiyle). Eski blog hâlâ yayındaysa bu adımı atlayıp aşağıda `--uploads path/to/uploads` yerine `--fetch` yazabilirsiniz.
3. Saklamak istemiyorsanız örnek yazıları ve sayfaları kaldırın (`content/posts/*`, `content/pages/*`).
4. Blogunuzun klasöründe önce ne olacağına bakın, sonra içe aktarın:

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

### İçe aktarma neler yapar

- Yazılar ve sayfalar Markdown dosyalarına dönüşür. Bir yazı, burada başka bir yazı aynı numarayı kullanmıyorsa numarasını korur; adresi de olduğu gibi kalır: içe aktarma, eski blogun adreslerini nasıl oluşturduğunu dışa aktarma dosyasından okur ve bunu `content/settings.yml` dosyasına (`permalinks`) yazar. Koruyamadığı bir adres `content/redirects.yml` dosyasında listelenir ve yenisine yönlendirilir. Eski blog kategorileri veya etiketleri `/category/` ve `/tag/` dışında sözcüklerle listeliyorsa komuta `--category-base <word>` veya `--tag-base <word>` ekleyin. Yazılarınız arasındaki bağlantılar ile sayfalara, kategorilere ve etiketlere giden bağlantılar yeni adreslere göre yeniden yazılır.
- Taslaklar, özel ve zamanlanmış girdiler taslağa dönüşür; parolalı yazılar da öyle. WordPress’teki sabit yazılar burada da sabitlenir.
- Kategoriler ağaç yapısını korur (`content/categories.yml`); etiketler olduğu gibi aktarılır.
- Ortam kütüphanesindeki her dosya `public/uploads/<year>/<month>/` klasörüne kopyalanır. JPEG, PNG ve WebP dosyaları, yönetim panelinden yüklemede olduğu gibi AVIF’e dönüştürülür ve küçük ekranlar için daha dar sürümleri oluşturulur. `--keep-originals` ile dosyalar kendi biçiminde kalır, yalnızca dar sürümler eklenir.
- WordPress’in oluşturduğu küçük resimler (`photo-300x200.jpg`) aktarılmaz; onlara yapılan başvurular özgün dosyaya yönlenir. Özgün dosya kaybolmuşsa yerini en geniş küçük resim alır.
- Var olan hiçbir şeyin üzerine yazılmaz. İşlem kesilirse yeniden başlatın: kaldığı yerden sürer. Binlerce görsel varsa dönüştürme biraz zaman alır.

### Neler yapmaz

- Yorumlar, kullanıcılar, menüler, bileşenler (widget) ve tema ayarları içe aktarılmaz. Menüyü `content/settings.yml` dosyasında, kenar çubuğunu `content/sidebar/` altında oluşturun.
- Eklentilerin kısa kodları (formlar, kaydırıcılar ve benzeri) metinde olduğu gibi kalır. `[caption]` ve `[gallery]` dönüştürülür.
- Gömülü oynatıcılar videoya giden düz bir bağlantıya dönüşür.

Ardından `.data/import-report.txt` dosyasını okuyun: eksik dosyaları, içinde kısa kod kalan metinleri ve atlanan her şeyi listeler. Sonra blogu çalıştırıp (`npm run dev`) gözden geçirin.

Eski blogun adres düzeni `/<number>/<slug>/` biçiminden farklıysa, başka sitelerdeki eski bağlantılar artık yazılara götürmez. Bunlar için yönlendirme barındırma sağlayıcısında yapılır (Vercel’de: `vercel.json` içindeki `redirects`).

## 4. bölüm: Blogu kendi deposuna koyun

Blogunuzun klasörü bir depo olur. İçinde içeriğiniz ve birkaç küçük yapılandırma dosyası bulunur; yazılım bunun parçası değildir, yalnızca `package.json` dosyasında adı geçer.

1. GitHub’da: “+” → “New repository”. Bir ad verin, **Private** veya Public seçin ve README, `.gitignore` ya da lisans **eklemeden** oluşturun. Özel bir depoda taslaklarınız ve metinlerinizin geçmişi yalnızca size kalır.
2. Bir terminalde, blogunuzun klasöründe:

   ```bash
   git init -b main
   git add .
   git commit -m "Start of the blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   Git ilk gönderimde (push) kimliğinizi sorar. GitHub tarafında bu, parolanız değil, bir tarayıcı penceresi veya kişisel erişim belirtecidir (personal access token).

GitHub’daki bir depo yaklaşık 1 GB’ın, tek bir dosya da 100 MB’ın altında kalmalıdır. Binlerce görseli olan bir blog bu sınıra ulaşabilir; `--keep-originals` depoyu daha da büyütür.

## 5. bölüm: Giriş için GitHub App

**Depo özel ve kişisel hesabınıza mı ait? O halde bu bölümü atlayın.** Yönetim panelini ilk açtığınızda App’i kendisi oluşturur.

Yönetim paneline GitHub üzerinden giriş yapılır ve panel, giriş yapan kişinin yetkileriyle kaydeder. Bunun için, blog deposunun sahibi olan hesapta bir kez oluşturulan bir GitHub App gerekir. Kopyalanacak bir parola veya gizli anahtar yoktur.

1. GitHub’da: profil resminiz → “Settings” → “Developer settings” → “GitHub Apps” → “New GitHub App”.
2. “GitHub App name”: kullanılmayan herhangi bir ad, örneğin blogunuzun adı. “Homepage URL”: herhangi bir adres, örneğin deponuzun adresi.
3. “Callback URL” / “Redirect URI”: boş bırakın. “Expire user authorization tokens” açık kalsın.
4. “Enable Device Flow”: **açın**. Bu, GitHub’da kısa bir kod girerek giriş yapmanızı sağlar.
5. “Webhook”: “Active” seçeneğini kapatın.
6. “Permissions” → “Repository permissions” → “Contents”: **Read and write**, “Commit statuses”: **Read-only**. İkincisi sayesinde yönetim paneli bir değişikliğin ne zaman yayına girdiğini anlayabilir. Başka hiçbir izin vermeyin.
7. “Where can this GitHub App be installed?”: “Any account”. Uygulamayı oluşturun.
8. Uygulamanın sayfasında iki şeyi not edin: **Client ID** ve **adresindeki ad**, yani `github.com/apps/<name>` adresinin son kısmı (“Public link”). İkisi de gizli değildir.
9. “Install App” → hesabınıza kurun, “Only select repositories” → blogun deposu.

## 6. bölüm: Blog Vercel’de

Tek bir proje ikisini birden barındırır: herkese açık siteyi ve `/admin/` altındaki yönetim panelini.

1. <https://vercel.com/signup> adresini açın, **Hobby** planını ve “Continue with GitHub” seçeneğini seçin. Vercel’in blogunuzun deposunu görmesine izin verin (yalnızca o depo gerekir).
2. “Add New…” → “Project” → blogun deposunu içe aktarın.
3. “Project Name”: örneğin `myblog`; adresin bir parçası olur. Derleme ayarlarını olduğu gibi bırakın: nasıl derleneceğini blogunuzdaki `vercel.json` dosyası söyler.
4. “Environment Variables”: 5. bölümdeki iki değeri girin. O bölümü atladıysanız hiçbir şey girmeyin.

   | Değişken | Değer |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | GitHub App’in Client ID değeri |
   | `NUXT_EDITOR_APP_NAME` | GitHub App’in adresindeki ad |

   Blogun hangi depoda olduğunu derleme Vercel’den öğrenir.

5. “Deploy”. Derleme yazılımı kurar, siteyi ve yönetim panelini oluşturur; birkaç dakika sürer. İçe aktarılmış büyük bir blogda daha uzun sürer.
6. Blog artık `https://<project name>.vercel.app` adresindedir. `https://<project name>.vercel.app/admin/` adresini açıp “GitHub ile giriş yap” düğmesine basın: yönetim paneli bir kod gösterir, bu kodu GitHub’da girersiniz ve pencere kendiliğinden devam eder. GitHub isteğin geldiği yeri de gösterir, örneğin Ashburn: bu sizin konumunuz değil, blogunuzun sunucusunun konumudur. Blog deposuna yazma izni olan herkes giriş yapabilir. Yalnızca az önce kendiniz istediğiniz bir kodu girin, başkasının gönderdiği bir kodu asla girmeyin: kodu isteyen kişi sizin yetkilerinizle oturum açmış olur.
7. Yönetim panelinde “Ayarlar” bölümüne blogun adresini girip kaydedin. Sayfalar bu adrese, kurallı (canonical) adresleri ve bir bağlantı paylaşıldığında gösterilen görseller için ihtiyaç duyar.

Yönetim panelinde her kaydetme bir commit’tir ve görünür bir şeyi değiştiren her commit blogu yeniden yayımlar. Tek başına bir taslak veya yüklenen bir görsel bunu yapmaz. Yönetim panelinin kendisi yalnızca yazılım, tema veya ayarlar değiştiğinde yeniden derlenir.

**Daha fazla yazar:** blogun deposunda “Settings” → “Collaborators” → “Add people”. Kendi GitHub hesaplarıyla giriş yaparlar. `NUXT_EDITOR_ALLOWED_USERS` değişkeni (virgülle ayrılmış hesap adları) erişimi daha da daraltır.

**Kimler yayımlayabilir:** Vercel’in ücretsiz planı, özel bir depodaki blogu yalnızca değişiklik proje sahibinden geldiğinde derler. Bu yüzden başlangıçta yalnızca siz yayımlayabilirsiniz: diğerleri taslak kaydeder, siz de bunları yayına alırsınız. “Ayarlar” → “Yayımlama” altında siz, ve yalnızca siz, burada yazan herkesin yayımlamasına izin verebilirsiniz. O zaman tüm değişiklikler sizin adınıza kaydedilir; bunları gerçekte kimin yaptığı depoda kayıtlı kalmaya devam eder. Depoya yazabilen herkes bu ayarı doğrudan GitHub’da da değiştirebilir, bu yüzden yalnızca güvendiğiniz kişileri davet edin.

**Oturumun açık kalması:** oturum bilgisini şifreleyen anahtarı derleme üretir ve Vercel’in derleme önbelleğinde saklar. Vercel bu önbelleği boşaltırsa herkesin bir kez daha giriş yapması gerekir. Bunu önlemek için `NUXT_APP_SECRET` değişkenine en az 32 karakterlik rastgele bir dize atayın; örneğin `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` komutuyla üretebilirsiniz. Blogun deposu herkese açıksa bunu mutlaka ve yalnızca “Production” ortamı için yapın: aksi halde bir önizleme derlemesinde çalışan kod anahtarı önbellekten okuyabilir. Yeni bir değer herkesin oturumunu kapatır.

### 6. bölüm için kestirme yol

Vercel CLI kuruluysa ve oturum açılmışsa (`npm i -g vercel`, ardından `vercel login`) tek bir komut projeyi kurar. Blog GitHub’a gönderildikten sonra (4. bölüm) komutu blogun klasöründe çalıştırın:

```bash
npx gitpress deploy
```

Komut proje adını, varsa alan adınızı (8. bölüm) ve 5. bölümdeki iki bilgiyi sorar. Projeyi oluşturur, depoya bağlar ve aralarında rastgele bir `NUXT_APP_SECRET` de bulunan değişkenleri kaydeder. `--dry-run` adımları gösterir ve hiçbir şeyi değiştirmez; komutu yeniden çalıştırmak güvenlidir. Bir sonraki gönderim (push) blogu derler.

## 7. bölüm: Her şeyin çalıştığını kontrol edin

| Kontrol | Beklenen |
|---|---|
| Herkese açık siteyi açın | yazılarınız, üst görsel, menü |
| Bir yazının ortasından bir sözcük arayın | yazı bulunur |
| `/admin/` adresinden giriş yapın | yazı listesi |
| Taslak olarak bir yazı oluşturup kaydedin | depoda bir commit; herkese açık site değişmez ve yeniden derlenmez |
| Yazıyı yayımlayın | Vercel derler; birkaç dakika sonra yazı sitededir |
| Ortam kütüphanesine bir görsel yükleyin | görsel orada AVIF olarak görünür |
| Yönetim panelinde arama yapın | yayımlanmış yazılar ve taslaklar bulunur |

## 8. bölüm (isteğe bağlı): Kendi alan adınız

1. Seçtiğiniz bir kayıt kuruluşundan alan adı alın.
2. Vercel’deki projede: “Settings” → “Domains” → alan adını ekleyin. Vercel, kayıt kuruluşunda girmeniz gereken DNS kayıtlarını gösterir.
3. Alan adı yanıt vermeye başlayınca, yönetim panelinin ayarlarında blog adresi olarak onu girin.
4. Blogun iki ayrı adresten erişilebilir olmasını istemiyorsanız `.vercel.app` adresini “Domains” listesinden kaldırın.

Yönetim paneli de birlikte taşınır: yeni adresin `/admin/` yolunda bulunur. GitHub App’ini kendisi oluşturduysa, oradaki giriş sayfası yeni adresi GitHub’da nereye gireceğinizi gösterir. Aksi halde App ile ilgili hiçbir şey değişmez.

## Güncel tutma

- **Kendiliğinden güncellemeler:** GitHub’daki bir iş akışı (`.github/workflows/update.yml`) her gün kontrol eder. Yazılımın yeni sürümünü veya bir güvenlik düzeltmesini hemen, diğer her şeyi pazartesi günleri alır; bunu da yalnızca blog onunla derlenebiliyorsa yapar. Bir güncelleme başarısız olursa blogun deposunda bunu bildiren bir konu (issue) açılır. Herkese açık bir depoda GitHub, 60 gün boyunca hiçbir etkinlik olmazsa iş akışını kapatır; “Actions” → “Update” → “Enable workflow” yeniden açar.
- **Yazılımın yeni sürümü:** yönetim paneli bunu fark eder. Oturum açan herkes düğmeli bir bildirim görür; düğme blogunuzun `package.json` dosyasındaki sürümü yükseltir ve bu commit hem herkese açık siteyi hem de yönetim panelini yeniden derler. Elle yapmak için blogunuzun klasöründe `npm install nuxt-gitpress@latest` çalıştırın, ardından commit edip gönderin.
- **Artık yazmıyorsanız:** blogunuzun `package.json` dosyasında `"build"` değerini `"gitpress generate"` yapın ve `vercel.json` dosyasına `"outputDirectory": ".output/public"` ekleyin. Herkese açık site yönetim paneli olmadan yayında kalır ve eskiyebilecek bir sunucu kalmaz.
- **Yerelde çalışmak:** `git pull`, ardından `npm install`; böylece bilgisayarınızda deponun belirttiği yazılım sürümü bulunur. Yerelde giriş yapmak için `.env.example` dosyasını `.env` adıyla kopyalayıp doldurun.
- **Kendinize özgü bir görünüm:** `node_modules/nuxt-gitpress/themes/twenty-twenty-four` klasörünü blogunuza `theme/` olarak kopyalayın ve adını `nuxt.config.ts` dosyasında belirtin (nasıl yapılacağı oradaki yorumda yazar). `theme/app/assets/css/main.css` dosyasında `@source "../../../../../layers";` satırını `@source "../../../../node_modules/nuxt-gitpress/layers";` olarak değiştirin: bu satır stil sayfasına yazılımın bileşenlerinin nerede olduğunu söyler. README’nin “Creating a theme” bölümü bir temanın neler sağladığını listeler.

## Bir şeyler ters giderse

| Gördüğünüz | Nedeni |
|---|---|
| `npm run dev`, "gitpress" bulunamadı diyor | blogun klasöründe `npm install` çalıştırılmamış |
| Yönetim paneli yapılandırılmış bir depo olmadığını söylüyor veya derleme "No repository to save to" hatasıyla duruyor | Vercel’deki proje depoya bağlı değil (“Settings” → “Git”) ya da bağlanmadan önce derlenmiş; bağlayın ve yeniden dağıtın |
| “GitHub ile giriş yap” hemen başarısız oluyor | GitHub App’te “Enable Device Flow” kapalı ya da `NUXT_OAUTH_GITHUB_CLIENT_ID` eksik veya yanlış. Bir değişkeni değiştirdikten sonra yeniden dağıtın |
| Giriş sırasında depoya erişime izin vermeniz isteniyor | GitHub App blogun deposuna kurulmamış ya da hesabın bu depoya yazma izni yok |
| Bir derlemeden sonra herkesin yeniden giriş yapması gerekiyor | Vercel derleme önbelleğini boşaltmış; 6. bölümdeki “Oturumun açık kalması” kısmına bakın |
| `vercel.json` dosyasına `trailingSlash` ekledikten sonra yönetim panelinde yazılar yüklenmiyor | bu ayarı kaldırın: yönetim panelinin GitHub’a gönderdiği istekleri de yönlendirir |
| Yeni yüklenen bir görsel herkese açık sitede 404 veriyor | görsel bir sonraki derlemeyle, yani yayımlanmış bir şey onu kullandığında yayına girer |
| Yönetim panelindeki arama, dizinin kullanılamadığını söylüyor | `settings.yml` dosyasındaki `url` boş veya yanlış ya da herkese açık site o zamandan beri derlenmemiş |

## İki projeli bloglar

Daha önce kurulmuş bloglarda yönetim paneli Vercel’de kendi adresi olan ikinci bir projedir ve GitHub App’in bir client secret değeri vardır. Böyle bir blog, güncellemeler dahil, olduğu gibi çalışmaya devam eder. Hiçbir şeyi değiştirmek gerekmez.
