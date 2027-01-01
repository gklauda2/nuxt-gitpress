# 블로그 만들기: 단계별 안내

아무것도 없는 상태에서 자체 관리 화면을 갖춘 블로그를 운영하기까지의 과정입니다.

다른 언어: [English](setup.md) · [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Português (Brasil)](setup.pt-br.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Türkçe](setup.tr.md) · [Română](setup.ro.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [简体中文](setup.zh.md) · [繁體中文](setup.zh-hant.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md). 영어판과 독일어판은 제작자가 관리합니다. 다른 언어판은 기계 번역이며 아직 원어민의 검토를 거치지 않았습니다. 내용이 다르면 영어 파일이 우선합니다.

마치면 다음을 갖게 됩니다.

- 글, 이미지, 설정을 보관하는 GitHub의 **저장소**
- 정적 파일로 제공되는 **공개 사이트**
- 같은 주소의 `/admin/`에 있는 **관리 화면**. 여기에서 글을 쓰고 파일을 업로드합니다. 시작하기 전에 [한번 사용해 보세요](https://nuxt-gitpress.vercel.app/admin/). 무엇이든 바꿀 수 있으며 아무것도 저장되지 않습니다.

이 안내에서는 저장소로 GitHub를, 호스팅으로 Vercel을 사용하며, 둘 다 무료 요금제로 이용합니다. 비용이 드는 것은 자체 도메인뿐이며 이는 선택 사항입니다. 다른 호스팅 서비스도 사용할 수 있지만 직접 해야 할 일이 더 많습니다. 공개 사이트는 단순한 정적 파일이고, 관리 화면에는 Node를 실행하는 호스팅이 필요합니다(README 참고).

## 간단한 방법: 버튼 한 번으로

터미널도, 설치할 것도 없습니다. 세 단계입니다.

1. **GitHub 계정:** 계정이 없으면 <https://github.com/signup>에서 만드세요. 글과 이미지가 여기에 보관됩니다.
2. **Vercel 계정:** <https://vercel.com/signup>에서 "Continue with GitHub"로 만드세요. 무료 요금제의 이름은 **Hobby**입니다. Vercel이 블로그를 온라인에 게시합니다. GitLab과 Bitbucket도 선택할 수 있지만 관리 화면은 GitHub에서만 작동합니다.
3. **블로그:** [이 버튼으로 만드세요](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). `my-blog` 대신 원하는 이름을 입력하세요. 이 이름은 주소의 일부가 됩니다. 저장소는 **private** 상태로 두세요. 그런 다음 블로그가 준비될 때까지 기다리세요. 중간에 나오는 노란색 경고는 문제가 되지 않습니다.

Vercel이 어느 저장소를 가져올지 묻는다면, 계정을 만드는 동안 버튼 정보를 잃어버린 것입니다. 이 페이지로 돌아와 버튼을 한 번 더 누르세요.

이제 블로그 주소 끝에 `/admin/`을 붙여 여세요. 관리 화면이 GitHub 액세스를 만드는 과정을 안내합니다. 이 작업은 한 번만 하며 이후에는 로그인만 하면 됩니다.

알아 두면 좋은 점:

- **주소:** 이름이 이미 사용 중이면 Vercel이 단어를 덧붙입니다. 주소는 Vercel 프로젝트의 "Settings" → "Domains"에서 바꿀 수 있으며, 관리 화면을 처음 열기 전에 바꾸는 것이 가장 좋습니다. 나중에 바꾸면 GitHub의 어디에 새 주소를 입력해야 하는지 로그인 페이지에 표시됩니다.
- **비공개:** 저장소는 비공개여야 합니다. 저장소에는 임시글이 있고, `github-app.json` 파일에는 액세스 키가 들어 있기 때문입니다. 그래도 블로그 자체는 누구나 볼 수 있습니다.
- **다른 사람이 키를 본 경우:** GitHub의 "Settings" → "Developer settings" → "GitHub Apps"에서 App을 열고 새 클라이언트 시크릿을 생성한 후 이전 것을 삭제하세요. 그런 다음 새 시크릿을 `github-app.json`에 넣으세요. 파일만 삭제하는 것으로는 충분하지 않습니다. 이전 키가 저장소 기록에 남아 있습니다.
- **백업:** 관리 화면의 "도구"에 백업 버튼이 있습니다. 모든 글, 이미지, 설정이 담긴 ZIP 파일을 받으며 키는 포함되지 않습니다.
- **조직의 블로그:** 관리 화면은 개인 계정에만 액세스를 만듭니다. 저장소가 조직에 속해 있으면 수동 방법을 사용하세요.
- **여러 사람이 쓰기:** GitHub 저장소의 "Settings" → "Collaborators"에서 초대하세요. 초대받은 사람은 `/admin/`을 열고 자신의 GitHub 계정으로 로그인하며, 따로 설정할 것은 없습니다. 버전 0.9.0으로 블로그를 만들었다면 먼저 GitHub에서 App을 열고 "Danger zone" → "Make public"을 선택하세요. 저장소는 비공개로 유지됩니다.

## 수동 방법

파트 2~4에서는 터미널을 다룰 수 있어야 합니다. 그 이후의 작업은 모두 브라우저에서 합니다.

## 준비물

| | 용도 |
|---|---|
| [Node.js](https://nodejs.org) 22.5 이상과 [Git](https://git-scm.com)이 있는 컴퓨터 | 블로그를 만들고 로컬에서 시험 |
| 이메일 주소 | 두 계정 |
| 선택: WordPress 블로그의 내보내기 파일 | 기존 블로그 이전(파트 3) |

터미널에서 두 프로그램을 확인하세요.

```bash
node --version
git --version
```

## 파트 1: GitHub 계정

1. <https://github.com/signup>을 열고 계정을 만드세요. 계정 이름은 저장소 주소에 표시되며 블로그에는 표시되지 않습니다.
2. 이메일 주소를 인증하세요.
3. 2단계 인증을 켜세요("Settings" → "Password and authentication"). 이 계정에 들어오는 사람은 블로그를 바꿀 수 있습니다.

여러 사람이 블로그에 글을 쓴다면 각자 자신의 계정이 필요합니다. 초대는 파트 6에서 합니다.

## 파트 2: 컴퓨터에 블로그 만들기

1. 블로그를 만드세요. `myblog`는 블로그가 들어갈 폴더 이름입니다. 소문자, 숫자, 하이픈을 사용하세요.

   ```bash
   npx nuxt-gitpress new myblog
   ```

   블로그에 필요한 모든 것이 담기고 예시 콘텐츠로 채워진 `myblog` 폴더가 만들어집니다.

2. 소프트웨어를 설치하세요. 블로그의 `package.json`에 의존성으로 지정되어 있습니다.

   ```bash
   cd myblog
   npm install
   ```

3. 실행하세요.

   ```bash
   npm run dev
   ```

   관리 화면은 <http://localhost:3200>에 있습니다. `npm run dev:public`을 실행하면 그 주소에 블로그가 표시됩니다. 저장소를 설정하지 않으면 관리 화면은 콘텐츠를 보여 주기만 하고 저장하지 않습니다. Ctrl+C로 서버를 종료하세요.

4. 내 블로그로 바꾸세요.

   | 파일 | 바꿀 내용 |
   |---|---|
   | `content/settings.yml` | 제목, 태그라인, 메뉴, 채널, 푸터. 사이트 주소를 알 때까지 `url`은 비워 두세요(파트 6). |
   | `nuxt.config.ts` | `defaultLocale`: 블로그의 언어(`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | 헤더 이미지와 아이콘. 경로는 `settings.yml`에 있습니다. |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | 필요 없는 예시는 삭제하세요. |

   소프트웨어의 README에 모든 파일과 항목이 설명되어 있습니다.

## 파트 3 (선택): WordPress 블로그 가져오기

1. WordPress에서 "도구" → "내보내기" → "모든 콘텐츠" → "내보내기 파일 다운로드"를 선택하세요. XML 파일 하나를 받습니다.
2. 새 블로그의 관리 화면에서 "도구" → "블로그 가져오기"를 열고 파일을 선택하세요. 파일 내용이 표시되면 가져오기를 시작하세요.

나머지는 GitHub가 처리합니다. 기존 블로그에서 이미지를 가져와 변환한 후 모든 것을 새 블로그에 한꺼번에 넣습니다. 작은 블로그는 몇 분, 이미지가 수천 개인 블로그는 몇 시간이 걸리며 그동안 창을 닫아도 됩니다. 가져오기가 끝날 때까지 기존 블로그를 온라인 상태로 두세요. 중간에 멈추면 "계속"을 눌러 멈춘 곳부터 이어 갑니다.

### 명령어로 하기

내 컴퓨터에서도 가져올 수 있습니다. 예를 들어 기존 블로그가 이미 오프라인이고 파일 사본이 있는 경우입니다.

1. 위와 같이 내보내기 파일을 받으세요.
2. 기존 블로그 서버의 `wp-content/uploads` 폴더를 컴퓨터로 복사하세요(SFTP 또는 호스팅 서비스의 파일 관리자 사용). 기존 블로그가 아직 온라인이면 이 단계를 건너뛰고, 아래의 `--uploads path/to/uploads` 대신 `--fetch`를 쓰면 됩니다.
3. 남겨 두려는 것이 아니면 예시 글과 페이지(`content/posts/*`, `content/pages/*`)를 삭제하세요.
4. 블로그 폴더에서 먼저 어떤 일이 일어날지 확인한 다음 가져오세요.

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

### 가져오기가 하는 일

- 글과 페이지는 Markdown 파일이 됩니다. 글 번호는 여기의 다른 글이 이미 쓰고 있지 않으면 그대로 유지됩니다. 주소도 그대로입니다. 가져오기는 기존 블로그가 주소를 만든 방식을 내보내기 파일에서 읽어 `content/settings.yml`(`permalinks`)에 기록합니다. 유지할 수 없는 주소는 `content/redirects.yml`에 기록되고 새 주소로 전달됩니다. 기존 블로그에서 카테고리나 태그 주소에 `/category/`, `/tag/`가 아닌 다른 단어를 썼다면 명령에 `--category-base <word>` 또는 `--tag-base <word>`를 추가하세요. 글 사이의 링크와 페이지, 카테고리, 태그로 가는 링크는 새 주소로 바뀝니다.
- 임시글, 비공개 글, 예약 글은 임시글이 되며 비밀번호가 있는 글도 마찬가지입니다. 상단 고정(sticky) 글은 고정 글이 됩니다.
- 카테고리는 트리 구조를 유지하고(`content/categories.yml`), 태그는 그대로 가져옵니다.
- 미디어 라이브러리의 모든 파일은 `public/uploads/<year>/<month>/`에 복사됩니다. JPEG, PNG, WebP는 AVIF로 변환되고 작은 화면용의 좁은 버전이 만들어집니다. 관리 화면에서 업로드할 때와 똑같습니다. `--keep-originals`를 사용하면 파일 형식은 그대로 두고 좁은 버전만 만듭니다.
- WordPress가 만든 썸네일(`photo-300x200.jpg`)은 가져오지 않으며, 썸네일 참조는 원본으로 연결됩니다. 원본이 없으면 가장 넓은 썸네일이 대신합니다.
- 이미 있는 것은 덮어쓰지 않습니다. 실행이 중단되면 다시 시작하세요. 멈춘 곳부터 이어 갑니다. 이미지가 수천 개면 변환에 시간이 걸립니다.

### 하지 않는 일

- 댓글, 사용자, 메뉴, 위젯, 테마 설정은 가져오지 않습니다. 메뉴는 `content/settings.yml`에, 사이드바는 `content/sidebar/`에 직접 구성하세요.
- 플러그인의 쇼트코드(양식, 슬라이더 등)는 본문에 그대로 남습니다. `[caption]`과 `[gallery]`는 변환됩니다.
- 삽입된 플레이어는 동영상으로 가는 일반 링크가 됩니다.

끝나면 `.data/import-report.txt`를 읽어 보세요. 누락된 파일, 쇼트코드가 남은 글, 건너뛴 모든 항목이 적혀 있습니다. 그런 다음 블로그를 실행해(`npm run dev`) 살펴보세요.

기존 블로그의 주소 형식이 `/<number>/<slug>/`와 달랐다면 다른 사이트에 있는 이전 링크는 더 이상 글을 찾지 못합니다. 이에 대한 리디렉션은 호스팅에서 설정합니다(Vercel에서는 `vercel.json`의 `redirects`).

## 파트 4: 블로그를 자체 저장소에 넣기

블로그 폴더가 저장소가 됩니다. 저장소에는 콘텐츠와 작은 설정 파일 몇 개가 들어가며, 소프트웨어는 포함되지 않고 `package.json`에 이름만 지정됩니다.

1. GitHub에서 "+" → "New repository"를 선택하세요. 이름을 정하고 **Private** 또는 Public을 고른 후 README, `.gitignore`, 라이선스 **없이** 만드세요. 비공개 저장소라면 임시글과 글의 변경 기록을 혼자만 볼 수 있습니다.
2. 터미널에서 블로그 폴더로 이동해 실행하세요.

   ```bash
   git init -b main
   git add .
   git commit -m "Start of the blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   첫 번째 push 때 Git이 로그인을 요청합니다. GitHub에서는 비밀번호가 아니라 브라우저 창이나 개인 액세스 토큰을 사용합니다.

GitHub 저장소는 약 1GB 미만, 파일 하나는 100MB 미만으로 유지해야 합니다. 이미지가 수천 개인 블로그는 이 크기에 이를 수 있으며, `--keep-originals`를 쓰면 더 커집니다.

## 파트 5: 로그인용 GitHub App

**저장소가 비공개이고 개인 계정에 속해 있나요? 그렇다면 이 파트는 건너뛰세요.** 관리 화면을 처음 열 때 App을 직접 만듭니다.

관리 화면은 GitHub를 통해 로그인하고 로그인한 사람의 권한으로 저장합니다. 이를 위해 GitHub App이 필요하며, 블로그 저장소를 소유한 계정에 한 번만 만듭니다. 복사할 비밀번호나 시크릿은 없습니다.

1. GitHub에서 프로필 사진 → "Settings" → "Developer settings" → "GitHub Apps" → "New GitHub App"을 선택하세요.
2. "GitHub App name": 사용 가능한 아무 이름(예: 블로그 이름). "Homepage URL": 아무 주소(예: 저장소 주소).
3. "Callback URL" / "Redirect URI": 비워 두세요. "Expire user authorization tokens"는 켜 둔 상태로 두세요.
4. "Enable Device Flow": **켜세요**. GitHub에 짧은 코드를 입력해 로그인할 수 있게 됩니다.
5. "Webhook": "Active"를 끄세요.
6. "Permissions" → "Repository permissions" → "Contents": **Read and write**, "Commit statuses": **Read-only**. 두 번째 권한이 있으면 관리 화면이 변경 사항이 언제 게시되었는지 알 수 있습니다. 그 밖의 권한은 주지 마세요.
7. "Where can this GitHub App be installed?": "Any account". App을 만드세요.
8. App 페이지에서 두 가지를 적어 두세요. **Client ID**와 **주소에 있는 이름**, 즉 `github.com/apps/<name>`의 마지막 부분("Public link")입니다. 둘 다 비밀이 아닙니다.
9. "Install App" → 내 계정에 설치하고 "Only select repositories" → 블로그 저장소를 선택하세요.

## 파트 6: Vercel에 블로그 올리기

프로젝트 하나에 공개 사이트와, `/admin/` 아래의 관리 화면이 모두 들어갑니다.

1. <https://vercel.com/signup>을 열고 **Hobby** 요금제를 선택한 후 "Continue with GitHub"를 누르세요. Vercel이 블로그 저장소를 볼 수 있도록 허용하세요(그 저장소만 있으면 됩니다).
2. "Add New…" → "Project" → 블로그 저장소를 가져오세요.
3. "Project Name": 예를 들어 `myblog`. 주소의 일부가 됩니다. 빌드 설정은 그대로 두세요. 블로그의 `vercel.json` 파일에 빌드 방법이 지정되어 있습니다.
4. "Environment Variables": 파트 5의 두 값을 입력하세요. 파트 5를 건너뛰었다면 아무것도 입력하지 마세요.

   | 변수 | 값 |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | GitHub App의 클라이언트 ID |
   | `NUXT_EDITOR_APP_NAME` | GitHub App 주소에 있는 이름 |

   블로그가 어느 저장소에 있는지는 빌드가 Vercel에서 알아냅니다.

5. "Deploy"를 누르세요. 빌드는 소프트웨어를 설치하고 사이트와 관리 화면을 빌드하며 몇 분이 걸립니다. 가져온 블로그가 크면 더 오래 걸립니다.
6. 이제 블로그는 `https://<project name>.vercel.app`에 있습니다. `https://<project name>.vercel.app/admin/`을 열고 "GitHub로 로그인"을 선택하세요. 관리 화면에 코드가 표시되면 GitHub에 입력하세요. 그러면 창이 자동으로 다음으로 넘어갑니다. GitHub는 요청이 온 위치(예: Ashburn)를 표시하는데, 이는 블로그 서버의 위치이며 사용자의 위치가 아닙니다. 블로그 저장소에 쓸 수 있는 사람은 누구나 들어올 수 있습니다. 방금 직접 요청한 코드만 입력하고, 다른 사람이 보낸 코드는 절대 입력하지 마세요. 코드를 요청한 사람이 내 권한으로 로그인하게 됩니다.
7. 관리 화면의 "설정"에서 블로그 주소를 입력하고 저장하세요. 페이지의 표준 주소와 링크를 공유할 때 표시되는 이미지에 이 주소가 필요합니다.

관리 화면에서 저장하면 커밋이 되며, 눈에 보이는 것을 바꾸는 커밋마다 블로그가 새로 게시됩니다. 임시글이나 업로드한 이미지만으로는 게시되지 않습니다. 관리 화면 자체는 소프트웨어, 테마, 설정이 바뀔 때만 다시 빌드됩니다.

**필자 추가:** 블로그 저장소의 "Settings" → "Collaborators" → "Add people"에서 추가하세요. 각자 자신의 GitHub 계정으로 로그인합니다. `NUXT_EDITOR_ALLOWED_USERS` 변수(쉼표로 구분한 계정 이름)로 액세스를 더 제한할 수 있습니다.

**게시할 수 있는 사람:** Vercel 무료 요금제는 변경 사항이 프로젝트 소유자의 것일 때만 비공개 저장소의 블로그를 빌드합니다. 그래서 처음에는 소유자인 본인만 게시할 수 있습니다. 다른 사람은 임시글을 저장하고, 본인이 이를 게시합니다. "설정" → "게시"에서 본인만이 여기에서 글을 쓰는 모든 사람에게 게시를 허용할 수 있습니다. 그러면 모든 변경 사항이 본인 이름으로 저장되며, 실제로 변경한 사람은 저장소에 계속 기록됩니다. 저장소에 쓸 수 있는 사람은 GitHub에서 이 설정을 직접 바꿀 수도 있으므로, 신뢰하는 사람만 초대하세요.

**로그인 유지:** 로그인을 암호화하는 키는 빌드가 생성해 Vercel의 빌드 캐시에 보관합니다. Vercel이 캐시를 비우면 모두 다시 로그인해야 합니다. 이를 막으려면 `NUXT_APP_SECRET` 변수에 32자 이상의 임의 문자열을 설정하세요. 예를 들어 `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`로 만들 수 있습니다. 블로그 저장소가 공개라면 반드시 설정하되 "Production" 환경에만 설정하세요. 그러지 않으면 미리보기 빌드에서 실행되는 코드가 캐시에서 키를 읽을 수 있습니다. 값을 새로 바꾸면 모두 로그아웃됩니다.

### 파트 6의 지름길

Vercel CLI가 설치되어 있고 로그인되어 있다면(`npm i -g vercel` 후 `vercel login`) 명령 하나로 프로젝트를 설정할 수 있습니다. GitHub에 push한 후(파트 4) 블로그 폴더에서 실행하세요.

```bash
npx gitpress deploy
```

프로젝트 이름, 도메인이 있으면 도메인(파트 8), 그리고 파트 5의 두 값을 묻습니다. 프로젝트를 만들고 저장소에 연결한 다음 임의의 `NUXT_APP_SECRET`을 포함한 변수를 저장합니다. `--dry-run`은 단계를 보여 주기만 하고 아무것도 바꾸지 않습니다. 명령을 다시 실행해도 안전합니다. 다음 push 때 블로그가 빌드됩니다.

## 파트 7: 모두 잘 작동하는지 확인

| 확인 | 예상 결과 |
|---|---|
| 공개 사이트 열기 | 글, 헤더 이미지, 메뉴 |
| 글 중간에 있는 단어 검색 | 해당 글이 검색됨 |
| `/admin/`에서 로그인 | 글 목록 |
| 임시글을 만들어 저장 | 저장소에 커밋이 생기며 공개 사이트는 바뀌지 않고 다시 빌드되지 않음 |
| 게시 | Vercel이 빌드하고 몇 분 후 글이 사이트에 나타남 |
| 미디어 라이브러리에 이미지 업로드 | 이미지가 AVIF로 나타남 |
| 관리 화면에서 검색 | 게시된 글과 임시글을 찾음 |

## 파트 8 (선택): 자체 도메인

1. 원하는 등록 기관에서 도메인을 등록하세요.
2. Vercel 프로젝트의 "Settings" → "Domains"에서 도메인을 추가하세요. Vercel이 등록 기관에 입력할 DNS 레코드를 보여 줍니다.
3. 도메인이 연결되면 관리 화면 설정에서 블로그 주소로 입력하세요.
4. 블로그가 두 주소로 접속되는 것을 원하지 않으면 "Domains"에서 `.vercel.app` 주소를 제거하세요.

관리 화면도 함께 옮겨 갑니다. 새 주소의 `/admin/`에 있습니다. 관리 화면이 GitHub App을 직접 만들었다면, GitHub의 어디에 새 주소를 입력해야 하는지 로그인 페이지에 표시됩니다. 그 밖의 경우 App은 바꿀 것이 없습니다.

## 최신 상태 유지

- **자동 업데이트:** GitHub의 워크플로(`.github/workflows/update.yml`)가 매일 확인합니다. 소프트웨어의 새 버전이나 해결된 보안 취약점은 바로 반영하고, 나머지는 월요일에 반영하며, 그 상태로 블로그를 빌드할 수 있을 때만 적용합니다. 업데이트가 실패하면 블로그 저장소의 이슈로 알려 줍니다. 공개 저장소에서는 60일 동안 아무 활동이 없으면 GitHub가 워크플로를 끕니다. "Actions" → "Update" → "Enable workflow"로 다시 켜세요.
- **소프트웨어의 새 버전:** 관리 화면이 이를 알아챕니다. 로그인한 사람에게 버튼이 있는 알림이 표시됩니다. 버튼을 누르면 블로그의 `package.json`에 있는 버전이 올라가고, 그 커밋으로 공개 사이트와 관리 화면이 새 버전으로 다시 빌드됩니다. 수동으로 하려면 블로그 폴더에서 `npm install nuxt-gitpress@latest`를 실행한 후 커밋하고 push하세요.
- **더 이상 글을 쓰지 않는다면:** 블로그의 `package.json`에서 `"build"`를 `"gitpress generate"`로 바꾸고, `vercel.json`에 `"outputDirectory": ".output/public"`을 추가하세요. 공개 사이트는 관리 화면 없이 계속 운영되며, 낡아 갈 서버가 남지 않습니다.
- **로컬에서 작업:** `git pull` 후 `npm install`을 실행하면 컴퓨터의 소프트웨어가 저장소에 지정된 버전이 됩니다. 로컬에서 로그인하려면 `.env.example`을 `.env`로 복사해 값을 채우세요.
- **나만의 디자인:** `node_modules/nuxt-gitpress/themes/twenty-twenty-four` 폴더를 블로그에 `theme/`로 복사하고 `nuxt.config.ts`에 지정하세요(방법은 그 파일의 주석에 있습니다). `theme/app/assets/css/main.css`에서 `@source "../../../../../layers";` 줄을 `@source "../../../../node_modules/nuxt-gitpress/layers";`로 바꾸세요. 소프트웨어의 컴포넌트가 어디에 있는지 스타일시트에 알려 주는 줄입니다. 테마가 제공해야 하는 항목은 README의 "Creating a theme" 절에 있습니다.

## 문제가 생겼을 때

| 증상 | 원인 |
|---|---|
| `npm run dev` 실행 시 "gitpress"를 찾을 수 없다고 나옴 | 블로그 폴더에서 `npm install`을 실행하지 않았습니다. |
| 관리 화면에서 저장소가 설정되지 않았다고 하거나 빌드가 "No repository to save to"로 중단됨 | Vercel 프로젝트가 저장소에 연결되어 있지 않거나("Settings" → "Git") 연결 전에 빌드되었습니다. 연결한 후 다시 배포하세요. |
| "GitHub로 로그인"이 바로 실패함 | GitHub App에서 "Enable Device Flow"가 꺼져 있거나 `NUXT_OAUTH_GITHUB_CLIENT_ID`가 없거나 잘못되었습니다. 변수를 바꾼 후에는 다시 배포하세요. |
| 로그인할 때 저장소 액세스를 허용하라고 함 | 블로그 저장소에 GitHub App이 설치되어 있지 않거나, 계정에 쓰기 권한이 없습니다. |
| 빌드 후 모두 다시 로그인해야 함 | Vercel이 빌드 캐시를 비웠습니다. 파트 6의 "로그인 유지"를 참고하세요. |
| `vercel.json`에 `trailingSlash`를 추가한 후 관리 화면에서 글을 불러오지 못함 | 제거하세요. 관리 화면이 GitHub로 보내는 요청까지 리디렉션합니다. |
| 새로 업로드한 이미지가 공개 사이트에서 404를 반환함 | 다음 빌드, 즉 게시된 콘텐츠가 그 이미지를 사용할 때 온라인에 올라갑니다. |
| 관리 화면의 검색에서 색인을 사용할 수 없다고 함 | `settings.yml`의 `url`이 비어 있거나 잘못되었거나, 그 후 공개 사이트가 빌드되지 않았습니다. |

## 프로젝트가 두 개인 블로그

이전에 설정한 블로그에서는 관리 화면이 자체 주소를 가진 Vercel의 두 번째 프로젝트이며, GitHub App에 클라이언트 시크릿이 있습니다. 이런 블로그는 업데이트를 포함해 그대로 계속 작동합니다. 바꿀 것은 없습니다.
