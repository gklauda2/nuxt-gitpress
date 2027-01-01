# 逐步建立網誌

從零開始，直到擁有一個附帶專屬管理後台、正常運作的網誌。

其他語言：[English](setup.md) · [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Português (Brasil)](setup.pt-br.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Türkçe](setup.tr.md) · [Română](setup.ro.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [简体中文](setup.zh.md) · [한국어](setup.ko.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md)。英文版和德文版由作者維護；其他版本是機器翻譯，尚未經過母語人士校閱。內容如有出入，以英文版為準。

完成後您會擁有：

- GitHub 上的一個**儲存庫**，存放您的文字、圖片和設定，
- 一個以靜態檔案提供的**公開網站**，
- 位於同一網址 `/admin/` 下的**管理後台**，您在那裡寫作和上傳。開始之前可以先[試用看看](https://nuxt-gitpress.vercel.app/admin/)：那裡什麼都可以改，但不會儲存任何內容。

以下步驟使用 GitHub 存放儲存庫、Vercel 代管網站，兩者都使用免費方案。唯一要花錢的是自己的網域，而且不是必要的。其他主機服務也可以使用，但您得自己多做一些工作：公開網站只是靜態檔案，管理後台則需要能執行 Node 的主機服務（請見 README）。

## 簡便方式：按一下按鈕

不需要終端機，也不需要安裝任何東西。只要三個步驟：

1. **GitHub 帳號**：如果還沒有，請到 <https://github.com/signup> 建立。您的文字和圖片會存放在那裡。
2. **Vercel 帳號**：到 <https://vercel.com/signup> 選擇「Continue with GitHub」建立帳號；免費方案名為 **Hobby**。Vercel 負責讓您的網誌上線。它也支援 GitLab 和 Bitbucket，但管理後台只支援 GitHub。
3. **您的網誌**：[用這個按鈕建立](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog)。請用自己取的名稱取代 `my-blog`，它會成為網址的一部分，並讓儲存庫保持私人（**private**）。然後等待網誌準備完成。過程中出現的黃色警告不必理會。

如果 Vercel 詢問您要匯入哪個儲存庫，表示它在建立帳號的過程中遺失了按鈕帶來的資訊：請回到這裡再按一次按鈕。

現在開啟您的網誌網址，並在結尾加上 `/admin/`。管理後台會引導您建立存取 GitHub 的憑證。這只需要做一次，之後直接登入即可。

注意事項：

- **網址**：如果您取的名稱已有人使用，Vercel 會在後面加上一個詞。您可以在 Vercel 專案的「Settings」→「Domains」變更網址，最好在第一次開啟管理後台之前進行。如果之後才改，登入頁面會說明要在 GitHub 的哪裡填寫新網址。
- **私人**：儲存庫必須設為私人。裡面有您的草稿，以及 `github-app.json` 檔案中的存取金鑰。網誌本身仍然所有人都看得到。
- **如果別人看過金鑰**：在 GitHub 的「Settings」→「Developer settings」→「GitHub Apps」開啟您的 App，產生新的用戶端密鑰並刪除舊的。然後將新密鑰寫入 `github-app.json`。只刪除該檔案是不夠的：舊金鑰仍留在儲存庫的歷史記錄中。
- **備份**：管理後台的「工具」中有備份按鈕。您會得到一個包含所有文字、圖片和設定的 ZIP 檔案，其中不含金鑰。
- **組織的網誌**：管理後台只能在您的個人帳號中建立存取憑證。如果儲存庫屬於某個組織，請改用手動方式。
- **多人寫作**：在 GitHub 儲存庫的「Settings」→「Collaborators」邀請他們。他們開啟 `/admin/`，用自己的 GitHub 帳號登入即可，不需要做任何設定。如果您的網誌是用 0.9.0 版建立的，請先在 GitHub 上開啟您的 App，選擇「Danger zone」→「Make public」。儲存庫仍然保持私人。

## 手動方式

第 2 到第 4 部分需要您熟悉終端機操作；之後的一切都在瀏覽器中完成。

## 需要準備的東西

| | 用途 |
|---|---|
| 一台裝有 [Node.js](https://nodejs.org) 22.5 以上版本和 [Git](https://git-scm.com) 的電腦 | 建立網誌並在本機試用 |
| 一個電子郵件地址 | 註冊兩個帳號 |
| 選用：WordPress 網誌的匯出檔案 | 搬移現有網誌（第 3 部分） |

在終端機中檢查這兩個程式：

```bash
node --version
git --version
```

## 第 1 部分：GitHub 帳號

1. 開啟 <https://github.com/signup> 建立帳號。帳號名稱會出現在儲存庫的網址中，但不會出現在網誌上。
2. 確認電子郵件地址。
3. 開啟雙重驗證（「Settings」→「Password and authentication」）。任何能進入這個帳號的人都可以修改網誌。

如果有多人為網誌寫作，每個人都需要自己的帳號。邀請方式請見第 6 部分。

## 第 2 部分：在電腦上建立網誌

1. 建立網誌。`myblog` 是存放網誌的資料夾名稱；請使用小寫字母、數字和連字號：

   ```bash
   npx nuxt-gitpress new myblog
   ```

   這會建立 `myblog` 資料夾，裡面有網誌需要的一切，並已填入範例內容。

2. 安裝軟體。您的網誌在 `package.json` 中將它列為相依套件：

   ```bash
   cd myblog
   npm install
   ```

3. 啟動：

   ```bash
   npm run dev
   ```

   管理後台位於 <http://localhost:3200>；`npm run dev:public` 則會在該網址顯示網誌。尚未設定儲存庫時，管理後台只顯示內容，不會儲存。按 Ctrl+C 停止伺服器。

4. 改成您自己的網誌：

   | 檔案 | 要修改的內容 |
   |---|---|
   | `content/settings.yml` | 標題、網站說明、選單、頻道、頁尾。在知道網站網址之前，`url` 請留空（第 6 部分）。 |
   | `nuxt.config.ts` | `defaultLocale`：網誌的語言（`en`、`de`、`vi`、`zh-hant` ……） |
   | `public/images/` | 頁首圖片和圖示；它們的路徑寫在 `settings.yml` 中 |
   | `content/posts/`、`content/pages/`、`content/sidebar/` | 刪除不需要的範例 |

   軟體的 README 說明了每個檔案和欄位。

## 第 3 部分（選用）：搬移 WordPress 網誌

1. 在 WordPress 中：「工具」→「匯出」→「全部內容」→「下載匯出檔案」。您會得到一個 XML 檔案。
2. 在新網誌的管理後台，開啟「工具」→「匯入網誌」並選擇該檔案。您會看到檔案中的內容，接著按下「開始匯入」。

其餘工作由 GitHub 完成：它從舊網誌抓取圖片、轉換格式，然後一次放進您的新網誌。小型網誌需要幾分鐘，有數千張圖片的網誌需要數小時；期間可以關閉視窗。匯入完成前請讓舊網誌保持上線。如果中途停止，按下「繼續」會從中斷處接著進行。

### 使用指令匯入

您也可以在自己的電腦上匯入，例如舊網誌已經下線，而您有它的檔案副本時。

1. 依照上述方式取得匯出檔案。
2. 將舊網誌伺服器上的 `wp-content/uploads` 資料夾複製到您的電腦（透過 SFTP 或主機服務的檔案管理員）。如果舊網誌仍在線上，可以省略這一步，並在下面的指令中以 `--fetch` 取代 `--uploads path/to/uploads`。
3. 刪除範例文章和頁面（`content/posts/*`、`content/pages/*`），除非您想保留它們。
4. 在網誌資料夾中，先查看會發生什麼事，然後匯入：

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

### 匯入會做什麼

- 文章和頁面會變成 Markdown 檔案。文章保留原本的編號，除非該編號已被這裡的另一篇文章使用；網址也維持原樣：匯入程式會從匯出檔案讀出舊網誌產生網址的方式，並寫入 `content/settings.yml`（`permalinks`）。無法保留的網址會列在 `content/redirects.yml` 中，並轉址到新網址。如果舊網誌的分類或標籤網址使用的不是 `/category/` 和 `/tag/`，請在指令中加上 `--category-base <word>` 或 `--tag-base <word>`。文章之間以及指向頁面、分類和標籤的連結會改寫成新網址。
- 草稿、私密和排程發佈的內容會變成草稿，有密碼保護的文章也是如此。置頂文章仍維持置頂。
- 分類保留階層結構（`content/categories.yml`）；標籤原樣匯入。
- 媒體庫中的每個檔案都會複製到 `public/uploads/<year>/<month>/`。JPEG、PNG 和 WebP 會轉換為 AVIF，並產生供小螢幕使用的較窄版本，和在管理後台上傳時完全相同。使用 `--keep-originals` 時，檔案維持原格式，只會產生較窄的版本。
- WordPress 產生的縮圖（`photo-300x200.jpg`）不會匯入；指向它們的引用會改指向原圖。如果原圖已經遺失，就用最寬的縮圖代替。
- 現有內容不會被覆寫。如果執行中斷，重新啟動即可從中斷處繼續。圖片有數千張時，轉換需要一些時間。

### 匯入不會做什麼

- 不會匯入留言、使用者、選單、小工具和佈景主題設定。請在 `content/settings.yml` 中設定選單，在 `content/sidebar/` 下設定側邊欄。
- 外掛的短代碼（表單、輪播等）會原樣保留在內文中。`[caption]` 和 `[gallery]` 會被轉換。
- 嵌入的播放器會變成指向影片的一般連結。

完成後請閱讀 `.data/import-report.txt`：裡面列出缺少的檔案、仍含有短代碼的文字，以及所有略過的項目。然後啟動網誌（`npm run dev`）瀏覽檢查。

如果舊網誌使用的網址格式不是 `/<number>/<slug>/`，其他網站上的舊連結就找不到文章了。要為它們設定轉址，得靠主機服務（在 Vercel 上：`vercel.json` 中的 `redirects`）。

## 第 4 部分：把網誌放進自己的儲存庫

您的網誌資料夾會變成一個儲存庫。裡面存放您的內容和幾個小型設定檔；軟體本身不在其中，只在 `package.json` 中列出名稱。

1. 在 GitHub 上：「+」→「New repository」。取一個名稱，選擇 **Private** 或 Public，建立時**不要**加入 README、`.gitignore` 或授權條款。使用私人儲存庫，草稿和文字的修改歷史就只有您自己看得到。
2. 在終端機中，進入網誌資料夾：

   ```bash
   git init -b main
   git add .
   git commit -m "Start of the blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   第一次推送時，Git 會要求您登入。對 GitHub 而言，這代表透過瀏覽器視窗登入或使用個人存取權杖，而不是輸入您的密碼。

GitHub 上的儲存庫最好保持在大約 1 GB 以下，單一檔案必須小於 100 MB。有數千張圖片的網誌可能會達到這個規模；`--keep-originals` 會讓儲存庫更大。

## 第 5 部分：用於登入的 GitHub App

**儲存庫是私人的，而且屬於您的個人帳號嗎？那麼請略過這一部分**。第一次開啟管理後台時，它會自動建立 App。

管理後台透過 GitHub 讓使用者登入，並以他們的權限儲存內容。為此需要一個 GitHub App，在擁有網誌儲存庫的帳號中建立一次即可。不需要複製任何密碼或密鑰。

1. 在 GitHub 上：您的頭像 →「Settings」→「Developer settings」→「GitHub Apps」→「New GitHub App」。
2. 「GitHub App name」：任何尚未被使用的名稱，例如您的網誌名稱。「Homepage URL」：任何網址，例如儲存庫的網址。
3. 「Callback URL」 / 「Redirect URI」：留空。讓「Expire user authorization tokens」保持開啟。
4. 「Enable Device Flow」：**開啟**。這樣就能在 GitHub 上輸入一組簡短代碼來登入。
5. 「Webhook」：關閉「Active」。
6. 「Permissions」→「Repository permissions」→「Contents」：**Read and write**；「Commit statuses」：**Read-only**。有了第二項，管理後台才能得知變更何時上線。不要授予其他權限。
7. 「Where can this GitHub App be installed?」：「Any account」。建立 App。
8. 在 App 頁面上記下兩項：**Client ID**，以及**網址中的名稱**，也就是 `github.com/apps/<name>` 的最後一段（「Public link」）。兩者都不是機密。
9. 「Install App」→ 安裝到您的帳號，「Only select repositories」→ 選取網誌的儲存庫。

## 第 6 部分：在 Vercel 上架設網誌

一個專案同時包含兩者：公開網站，以及 `/admin/` 下的管理後台。

1. 開啟 <https://vercel.com/signup>，選擇 **Hobby** 方案和「Continue with GitHub」。允許 Vercel 查看您網誌的儲存庫（只需要這一個）。
2. 「Add New…」→「Project」→ 匯入網誌的儲存庫。
3. 「Project Name」：例如 `myblog`；它會成為網址的一部分。建置設定維持原樣：網誌中的 `vercel.json` 檔案已說明如何建置。
4. 「Environment Variables」：輸入第 5 部分的兩個值。如果略過了那一部分，就什麼都不用填。

   | 變數 | 值 |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | GitHub App 的用戶端 ID |
   | `NUXT_EDITOR_APP_NAME` | GitHub App 網址中的名稱 |

   網誌位於哪個儲存庫，建置程序會從 Vercel 得知。

5. 按下「Deploy」。建置程序會安裝軟體、建置網站和管理後台，需要幾分鐘；匯入過的大型網誌會花更久。
6. 網誌現在位於 `https://<project name>.vercel.app`。開啟 `https://<project name>.vercel.app/admin/`，選擇「使用 GitHub 登入」：管理後台會顯示一組代碼，您在 GitHub 上輸入後，視窗會自動繼續。GitHub 會顯示要求來自哪個地點，例如 Ashburn：那是您網誌伺服器的所在地，而不是您本人的位置。凡是擁有網誌儲存庫寫入權限的人都能登入。只輸入您自己剛剛取得的代碼，絕對不要輸入別人傳給您的代碼：否則取得該代碼的人就會以您的權限登入。
7. 在管理後台的「設定」中輸入網誌網址並儲存。頁面需要它來產生標準網址，以及分享連結時顯示的圖片。

在管理後台中儲存就是一次提交，每個改變了可見內容的提交都會重新發佈網誌。只儲存草稿或只上傳圖片則不會。管理後台本身只有在軟體、佈景主題或設定變更時才會重新建置。

**增加作者**：在網誌的儲存庫中開啟「Settings」→「Collaborators」→「Add people」。他們用自己的 GitHub 帳號登入。變數 `NUXT_EDITOR_ALLOWED_USERS`（帳號名稱，以逗號分隔）可以進一步限制存取。

**誰可以發佈**：在 Vercel 的免費方案中，只有當變更來自專案擁有者時，才會建置私人儲存庫中的網誌。因此一開始只有您可以發佈：其他人儲存草稿，由您讓它們上線。在「設定」→「發佈」中，您（而且只有您）可以允許所有在此寫作的人發佈。屆時所有變更都以您的名義儲存；實際由誰做出變更，仍會記錄在儲存庫中。凡是有儲存庫寫入權限的人，也可以直接在 GitHub 上修改這項設定，因此請只邀請您信任的人。

**保持登入**：用來加密登入資訊的金鑰由建置程序產生，保存在 Vercel 的建置快取中。如果 Vercel 清空快取，所有人都得重新登入一次。若要避免這種情況，請將變數 `NUXT_APP_SECRET` 設為至少 32 個字元的隨機字串，例如用 `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` 產生。如果網誌的儲存庫是公開的，無論如何都要設定，而且只用於「Production」環境：否則在預覽建置中執行的程式碼可能從快取讀出金鑰。更換新值會讓所有人登出。

### 第 6 部分的捷徑

如果已安裝 Vercel CLI 並已登入（`npm i -g vercel`，然後 `vercel login`），一個指令就能完成專案設定。將網誌推送到 GitHub 之後（第 4 部分），在網誌資料夾中執行：

```bash
npx gitpress deploy
```

它會詢問專案名稱、網域（如果有的話，見第 8 部分），以及第 5 部分的兩項資料。它會建立專案、連接儲存庫並儲存變數，其中包括一個隨機的 `NUXT_APP_SECRET`。`--dry-run` 只顯示步驟，不做任何變更；重複執行這個指令是安全的。下一次推送時就會建置網誌。

## 第 7 部分：檢查一切是否正常

| 檢查項目 | 預期結果 |
|---|---|
| 開啟公開網站 | 您的文章、頁首圖片、選單 |
| 搜尋某篇文章中間的一個詞 | 找得到該文章 |
| 在 `/admin/` 登入 | 顯示文章清單 |
| 新增一篇草稿文章並儲存 | 儲存庫中出現一次提交；公開網站不變，也不重新建置 |
| 發佈它 | Vercel 開始建置；幾分鐘後文章出現在網站上 |
| 在媒體庫中上傳圖片 | 圖片以 AVIF 格式出現在那裡 |
| 在管理後台中搜尋 | 找得到已發佈的文章和草稿 |

## 第 8 部分（選用）：使用自己的網域

1. 向您選擇的網域註冊商註冊網域。
2. 在 Vercel 專案中：「Settings」→「Domains」→ 新增網域。Vercel 會顯示需要在註冊商處填寫的 DNS 記錄。
3. 網域可以連上後，在管理後台的設定中將它填為網誌網址。
4. 如果不希望網誌能從兩個網址存取，請在「Domains」中移除 `.vercel.app` 網址。

管理後台會跟著搬過去：它位於新網址的 `/admin/` 下。如果 GitHub App 是由管理後台自動建立的，新網址的登入頁面會說明要在 GitHub 的哪裡填寫新網址。否則 App 不需要任何更動。

## 保持更新

- **自動更新**：GitHub 上的一個工作流程（`.github/workflows/update.yml`）每天檢查一次。軟體的新版本或已修補的安全漏洞會立即套用，其他更新則在星期一套用，而且只有在網誌仍能以它們成功建置時才套用。如果更新失敗，網誌的儲存庫中會有一個 issue 說明情況。在公開儲存庫中，GitHub 會在 60 天沒有任何活動後停用該工作流程；透過「Actions」→「Update」→「Enable workflow」可以重新啟用。
- **軟體的新版本**：管理後台會發現新版本。已登入的使用者會看到附有按鈕的通知；按下按鈕會提高網誌 `package.json` 中的版本號，這次提交會重新建置公開網站和管理後台。手動方式是在網誌資料夾中執行 `npm install nuxt-gitpress@latest`，然後提交並推送。
- **不再寫作時**：在網誌的 `package.json` 中將 `"build"` 改為 `"gitpress generate"`，並在 `vercel.json` 中加入 `"outputDirectory": ".output/public"`。公開網站會在沒有管理後台的情況下繼續運作，也不再有會逐漸過時的伺服器。
- **在本機工作**：先執行 `git pull`，再執行 `npm install`，讓電腦上的軟體版本與儲存庫指定的一致。若要在本機登入，請將 `.env.example` 複製為 `.env` 並填寫。
- **打造自己的外觀**：將資料夾 `node_modules/nuxt-gitpress/themes/twenty-twenty-four` 複製到您的網誌中並命名為 `theme/`，然後在 `nuxt.config.ts` 中指定它（那裡的註解說明了方法）。在 `theme/app/assets/css/main.css` 中，將 `@source "../../../../../layers";` 這一行改為 `@source "../../../../node_modules/nuxt-gitpress/layers";`：它告訴樣式表軟體的元件在哪裡。README 的「Creating a theme」一節列出了佈景主題需要提供的內容。

## 遇到問題時

| 現象 | 原因 |
|---|---|
| `npm run dev` 顯示找不到「gitpress」 | 尚未在網誌資料夾中執行 `npm install` |
| 管理後台顯示尚未設定儲存庫，或建置因「No repository to save to」而停止 | Vercel 專案未連接到儲存庫（「Settings」→「Git」），或建置是在連接之前進行的；請連接儲存庫後重新部署 |
| 「使用 GitHub 登入」立即失敗 | GitHub App 中的「Enable Device Flow」未開啟，或 `NUXT_OAUTH_GITHUB_CLIENT_ID` 缺少或錯誤。修改變數後請重新部署 |
| 登入時要求您授予儲存庫存取權 | 尚未為網誌的儲存庫安裝 GitHub App，或該帳號無權寫入儲存庫 |
| 某次建置後所有人都得重新登入 | Vercel 清空了建置快取；見第 6 部分的「保持登入」 |
| 在 `vercel.json` 中加入 `trailingSlash` 後，管理後台無法載入文章 | 請移除它：它也會轉址管理後台傳送給 GitHub 的要求 |
| 新上傳的圖片在公開網站上回應 404 | 它會在下一次建置時上線，也就是有已發佈的內容使用它時 |
| 管理後台的搜尋顯示索引無法使用 | `settings.yml` 中的 `url` 空白或錯誤，或者公開網站在那之後尚未重新建置 |

## 使用兩個專案的網誌

在較早建立的網誌中，管理後台是 Vercel 上另一個有自己網址的專案，而且 GitHub App 有用戶端密鑰。這類網誌照常運作，也照常更新。不需要做任何變更。
