# 一步步搭建博客

从零开始，直到拥有一个带独立管理后台、正常运行的博客。

其他语言：[English](setup.md) · [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Português (Brasil)](setup.pt-br.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Türkçe](setup.tr.md) · [Română](setup.ro.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [繁體中文](setup.zh-hant.md) · [한국어](setup.ko.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md)。英语版和德语版由作者维护；其他版本是机器翻译，尚未经过母语者审校。如有出入，以英语版为准。

完成后你将拥有：

- GitHub 上的一个**仓库**，保存你的文字、图片和设置，
- 一个以静态文件提供的**公开网站**，
- 同一网址 `/admin/` 下的**管理后台**，你在那里写作和上传。开始之前可以先[试用一下](https://nuxt-gitpress.vercel.app/admin/)：那里什么都可以改，但不会保存任何内容。

这些步骤使用 GitHub 存放仓库、Vercel 托管网站，两者都用免费方案。唯一要花钱的是自己的域名，而它是可选的。其他托管服务也可以用，但需要你自己做更多工作：公开网站只是静态文件，管理后台则需要能运行 Node 的托管服务（见 README）。

## 简便方式：一键创建

不需要终端，也不需要安装任何东西。只需三步：

1. **GitHub 账户**：如果还没有，请在 <https://github.com/signup> 创建。你的文字和图片保存在那里。
2. **Vercel 账户**：在 <https://vercel.com/signup> 选择“Continue with GitHub”创建账户；免费方案名为 **Hobby**。Vercel 负责把你的博客发布到网上。它也支持 GitLab 和 Bitbucket，但管理后台只支持 GitHub。
3. **你的博客**：[用这个按钮创建](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog)。用你自己的名称代替 `my-blog`，它会成为网址的一部分，并让仓库保持私有（**private**）。然后等待博客准备就绪。过程中出现的黄色警告不必理会。

如果 Vercel 问你要导入哪个仓库，说明它在创建账户的过程中丢失了按钮带来的信息：请回到这里再点一次按钮。

现在打开你的博客网址，并在末尾加上 `/admin/`。管理后台会引导你创建访问 GitHub 的凭据。这只需做一次，以后直接登录即可。

须知：

- **网址**：如果你取的名称已被占用，Vercel 会在后面加一个词。你可以在 Vercel 项目的“Settings”→“Domains”中更改网址，最好在第一次打开管理后台之前进行。如果之后才改，登录页面会说明要在 GitHub 的哪里填写新网址。
- **私有**：仓库必须设为私有。它保存着你的草稿，以及 `github-app.json` 文件中的访问密钥。博客本身仍然对所有人可见。
- **如果别人看到了密钥**：在 GitHub 的“Settings”→“Developer settings”→“GitHub Apps”中打开你的 App，生成一个新的客户端密钥并删除旧的。然后把新密钥写入 `github-app.json`。仅删除该文件是不够的：旧密钥仍留在仓库的历史记录中。
- **备份**：管理后台的“工具”中有备份按钮。你会得到一个包含所有文字、图片和设置的 ZIP 文件，其中不含密钥。
- **组织的博客**：管理后台只能在你的个人账户中创建访问凭据。如果仓库属于某个组织，请采用手动方式。
- **多人写作**：在 GitHub 仓库的“Settings”→“Collaborators”中邀请他们。他们打开 `/admin/`，用自己的 GitHub 账户登录即可，无需做任何设置。如果你的博客是用 0.9.0 版本创建的，请先在 GitHub 上打开你的 App，选择“Danger zone”→“Make public”。仓库仍然保持私有。

## 手动方式

第 2 到第 4 部分需要你熟悉终端操作；之后的一切都在浏览器中完成。

## 你需要准备

| | 用途 |
|---|---|
| 一台装有 [Node.js](https://nodejs.org) 22.5 或更高版本以及 [Git](https://git-scm.com) 的电脑 | 创建博客并在本地试用 |
| 一个电子邮箱 | 注册两个账户 |
| 可选：WordPress 博客的导出文件 | 迁移现有博客（第 3 部分） |

在终端中检查这两个程序：

```bash
node --version
git --version
```

## 第 1 部分：GitHub 账户

1. 打开 <https://github.com/signup> 创建账户。账户名会出现在仓库的网址中，但不会出现在博客上。
2. 验证电子邮箱。
3. 开启双重身份验证（“Settings”→“Password and authentication”）。任何能进入此账户的人都可以修改博客。

如果有多人为博客写作，每个人都需要自己的账户。邀请方法见第 6 部分。

## 第 2 部分：在电脑上创建博客

1. 创建博客。`myblog` 是存放博客的文件夹名称；请使用小写字母、数字和连字符：

   ```bash
   npx nuxt-gitpress new myblog
   ```

   这会创建 `myblog` 文件夹，里面有博客所需的一切，并填充了示例内容。

2. 安装软件。你的博客在 `package.json` 中将它列为依赖项：

   ```bash
   cd myblog
   npm install
   ```

3. 启动：

   ```bash
   npm run dev
   ```

   管理后台位于 <http://localhost:3200>；`npm run dev:public` 则在该地址显示博客。未配置仓库时，管理后台只显示内容，不会保存。按 Ctrl+C 停止服务器。

4. 改成你自己的博客：

   | 文件 | 要修改的内容 |
   |---|---|
   | `content/settings.yml` | 标题、副标题、菜单、频道、页脚。在知道网站网址之前，`url` 请留空（第 6 部分）。 |
   | `nuxt.config.ts` | `defaultLocale`：博客的语言（`en`、`de`、`vi`、`zh`……） |
   | `public/images/` | 页眉图片和图标；它们的路径写在 `settings.yml` 中 |
   | `content/posts/`、`content/pages/`、`content/sidebar/` | 删除不需要的示例 |

   软件的 README 说明了每个文件和字段。

## 第 3 部分（可选）：迁移 WordPress 博客

1. 在 WordPress 中：“工具”→“导出”→“所有内容”→“下载导出的文件”。你会得到一个 XML 文件。
2. 在新博客的管理后台中，打开“工具”→“导入博客”并选择该文件。你会看到文件中的内容，然后点击“开始导入”。

其余工作由 GitHub 完成：它从旧博客下载图片、进行转换，然后一次性放入你的新博客。小型博客需要几分钟，有数千张图片的博客需要数小时；期间可以关闭窗口。导入完成前请保持旧博客在线。如果中途停止，点击“继续”会从中断处接着进行。

### 使用命令导入

你也可以在自己的电脑上导入，例如旧博客已经下线、而你有它的文件副本时。

1. 按上述方法获取导出文件。
2. 将旧博客服务器上的 `wp-content/uploads` 文件夹复制到你的电脑（通过 SFTP 或主机的文件管理器）。如果旧博客仍在线，可以省略这一步，并在下面的命令中用 `--fetch` 代替 `--uploads path/to/uploads`。
3. 删除示例文章和页面（`content/posts/*`、`content/pages/*`），除非你想保留它们。
4. 在博客文件夹中，先查看将会发生什么，然后导入：

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

### 导入会做什么

- 文章和页面变为 Markdown 文件。文章保留原编号，除非该编号已被这里的另一篇文章占用；网址保持不变：导入程序从导出文件中读出旧博客生成网址的方式，并写入 `content/settings.yml`（`permalinks`）。无法保留的网址会列在 `content/redirects.yml` 中，并跳转到新网址。如果旧博客的分类或标签网址使用的不是 `/category/` 和 `/tag/`，请在命令中添加 `--category-base <word>` 或 `--tag-base <word>`。文章之间以及指向页面、分类和标签的链接会改写为新网址。
- 草稿、私密和定时发布的内容会变为草稿，带密码的文章也是如此。置顶文章仍为置顶。
- 分类保留层级结构（`content/categories.yml`）；标签原样导入。
- 媒体库中的每个文件都会复制到 `public/uploads/<year>/<month>/`。JPEG、PNG 和 WebP 会转换为 AVIF，并生成供小屏幕使用的较窄版本，与在管理后台上传时完全一样。使用 `--keep-originals` 时，文件保持原格式，只生成较窄的版本。
- WordPress 生成的缩略图（`photo-300x200.jpg`）不会导入；对它们的引用会指向原图。如果原图已丢失，则用最宽的缩略图代替。
- 已有内容不会被覆盖。如果运行中断，重新启动即可从中断处继续。图片有数千张时，转换需要一些时间。

### 导入不会做什么

- 评论、用户、菜单、小工具和主题设置不会导入。请在 `content/settings.yml` 中设置菜单，在 `content/sidebar/` 下设置侧边栏。
- 插件的短代码（表单、轮播等）会原样保留在正文中。`[caption]` 和 `[gallery]` 会被转换。
- 嵌入的播放器会变为指向视频的普通链接。

完成后请阅读 `.data/import-report.txt`：其中列出了缺失的文件、仍含短代码的文字以及所有被跳过的内容。然后启动博客（`npm run dev`）浏览检查。

如果旧博客使用的网址格式不是 `/<number>/<slug>/`，其他网站上的旧链接将无法再找到文章。为它们设置重定向要靠托管服务（在 Vercel 上：`vercel.json` 中的 `redirects`）。

## 第 4 部分：把博客放进自己的仓库

你的博客文件夹将成为一个仓库。它保存你的内容和几个小的配置文件；软件本身不在其中，只在 `package.json` 中列出名称。

1. 在 GitHub 上：“+”→“New repository”。取一个名称，选择 **Private** 或 Public，创建时**不要**添加 README、`.gitignore` 或许可证。私有仓库可以让草稿和文字的修改历史只有你自己看到。
2. 在终端中，进入博客文件夹：

   ```bash
   git init -b main
   git add .
   git commit -m "Start of the blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   第一次推送时，Git 会要求登录。对 GitHub 来说，需要通过浏览器窗口登录或使用个人访问令牌，而不是输入你的密码。

GitHub 上的仓库最好保持在大约 1 GB 以内，单个文件须小于 100 MB。拥有数千张图片的博客可能达到这个量级；`--keep-originals` 会使仓库更大。

## 第 5 部分：用于登录的 GitHub App

**仓库是私有的，并且属于你的个人账户？那么请跳过这一部分**。第一次打开管理后台时，它会自动创建 App。

管理后台通过 GitHub 让用户登录，并以他们的权限保存内容。为此需要一个 GitHub App，在拥有博客仓库的账户中创建一次即可。无需复制任何密码或密钥。

1. 在 GitHub 上：你的头像 →“Settings”→“Developer settings”→“GitHub Apps”→“New GitHub App”。
2. “GitHub App name”：任意未被占用的名称，例如你的博客名称。“Homepage URL”：任意网址，例如仓库的网址。
3. “Callback URL” / “Redirect URI”：留空。保持“Expire user authorization tokens”开启。
4. “Enable Device Flow”：**开启**。这样就可以通过在 GitHub 上输入一个简短代码来登录。
5. “Webhook”：关闭“Active”。
6. “Permissions”→“Repository permissions”→“Contents”：**Read and write**；“Commit statuses”**：Read-only**。有了后者，管理后台才能知道更改何时上线。不要授予其他权限。
7. “Where can this GitHub App be installed?”：“Any account”。创建该 App。
8. 在 App 页面上记下两项：**Client ID**，以及**网址中的名称**，即 `github.com/apps/<name>` 的最后一部分（“Public link”）。两者都不是机密。
9. “Install App”→ 为你的账户安装，“Only select repositories”→ 选择博客的仓库。

## 第 6 部分：将博客部署到 Vercel

一个项目同时包含两者：公开网站，以及 `/admin/` 下的管理后台。

1. 打开 <https://vercel.com/signup>，选择 **Hobby** 方案和“Continue with GitHub”。允许 Vercel 查看你博客的仓库（只需要这一个）。
2. “Add New…”→“Project”→ 导入博客的仓库。
3. “Project Name”：例如 `myblog`；它会成为网址的一部分。构建设置保持不变：博客中的 `vercel.json` 文件已说明如何构建。
4. “Environment Variables”：输入第 5 部分的两个值。如果跳过了那一部分，则什么都不用填。

   | 变量 | 值 |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | GitHub App 的客户端 ID |
   | `NUXT_EDITOR_APP_NAME` | GitHub App 网址中的名称 |

   博客位于哪个仓库，构建过程会从 Vercel 获知。

5. 点击“Deploy”。构建过程会安装软件、构建网站和管理后台，需要几分钟；导入的大型博客需要更长时间。
6. 博客现在位于 `https://<project name>.vercel.app`。打开 `https://<project name>.vercel.app/admin/`，选择“使用 GitHub 登录”：管理后台显示一个代码，你在 GitHub 上输入它，窗口随后自动继续。GitHub 会显示请求来自何处，例如 Ashburn：那是你博客服务器的位置，而不是你自己的位置。对博客仓库有写入权限的人都能登录。只输入你自己刚刚获取的代码，绝不要输入别人发给你的代码：否则获取该代码的人就会以你的权限登录。
7. 在管理后台的“设置”中输入博客网址并保存。页面需要它来生成规范网址，以及分享链接时显示的图片。

在管理后台中保存就是一次提交，每次改变了可见内容的提交都会重新发布博客。仅保存草稿或上传图片则不会。管理后台本身只有在软件、主题或设置改变时才会重新构建。

**增加作者**：在博客仓库中打开“Settings”→“Collaborators”→“Add people”。他们用自己的 GitHub 账户登录。变量 `NUXT_EDITOR_ALLOWED_USERS`（账户名，用逗号分隔）可进一步限制访问。

**谁可以发布**：在 Vercel 的免费方案中，只有当更改来自项目所有者时，才会构建私有仓库中的博客。因此起初只有你可以发布：其他人保存草稿，由你让它们上线。在“设置”→“发布”中，你（而且只有你）可以允许所有在此写作的人发布。届时所有更改都以你的名义保存；实际由谁做出更改，仍会记录在仓库中。凡是有仓库写入权限的人，也可以直接在 GitHub 上修改此设置，因此请只邀请你信任的人。

**保持登录**：用于加密登录信息的密钥由构建过程生成，保存在 Vercel 的构建缓存中。如果 Vercel 清空缓存，所有人都需要重新登录一次。要避免这种情况，请将变量 `NUXT_APP_SECRET` 设为至少 32 个字符的随机字符串，例如用 `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` 生成。如果博客仓库是公开的，则无论如何都要设置，并且只用于“Production”环境：否则在预览构建中运行的代码可能从缓存中读出密钥。更换新值会使所有人退出登录。

### 第 6 部分的捷径

如果已安装 Vercel CLI 并已登录（`npm i -g vercel`，然后 `vercel login`），一条命令即可完成项目设置。在博客推送到 GitHub 之后（第 4 部分），于博客文件夹中运行：

```bash
npx gitpress deploy
```

它会询问项目名称、域名（如果有，见第 8 部分）以及第 5 部分的两项内容。它会创建项目、连接仓库并保存变量，其中包括一个随机的 `NUXT_APP_SECRET`。`--dry-run` 只显示步骤而不做任何更改；重复运行该命令是安全的。下一次推送时博客就会构建。

## 第 7 部分：检查一切是否正常

| 检查项 | 预期结果 |
|---|---|
| 打开公开网站 | 你的文章、页眉图片、菜单 |
| 搜索某篇文章中间的一个词 | 能找到该文章 |
| 在 `/admin/` 登录 | 显示文章列表 |
| 新建一篇草稿文章并保存 | 仓库中出现一次提交；公开网站不变，也不重新构建 |
| 发布它 | Vercel 开始构建；几分钟后文章出现在网站上 |
| 在媒体库中上传图片 | 图片以 AVIF 格式出现在那里 |
| 在管理后台中搜索 | 能找到已发布的文章和草稿 |

## 第 8 部分（可选）：使用自己的域名

1. 在你选择的域名注册商处注册域名。
2. 在 Vercel 项目中：“Settings”→“Domains”→ 添加域名。Vercel 会显示需要在注册商处填写的 DNS 记录。
3. 域名可以访问后，在管理后台的设置中将它填为博客网址。
4. 如果不希望博客能通过两个网址访问，请在“Domains”中移除 `.vercel.app` 网址。

管理后台会随之迁移：它位于新网址的 `/admin/` 下。如果 GitHub App 是由管理后台自动创建的，新网址的登录页面会说明要在 GitHub 的哪里填写新网址。否则 App 无需任何改动。

## 保持更新

- **自动更新**：GitHub 上的一个工作流（`.github/workflows/update.yml`）每天检查一次。软件的新版本或已修复的安全漏洞会立即应用，其他更新在周一应用，而且仅当博客仍能用它们成功构建时。如果更新失败，博客仓库中会有一个 issue 说明情况。在公开仓库中，GitHub 会在 60 天没有任何活动后关闭该工作流；通过“Actions”→“Update”→“Enable workflow”可重新开启。
- **软件新版本**：管理后台会发现新版本。已登录的用户会看到带按钮的提示；点击按钮会提升博客 `package.json` 中的版本号，这次提交会重新构建公开网站和管理后台。手动方式是在博客文件夹中运行 `npm install nuxt-gitpress@latest`，然后提交并推送。
- **不再写作时**：在博客的 `package.json` 中将 `"build"` 改为 `"gitpress generate"`，并在 `vercel.json` 中添加 `"outputDirectory": ".output/public"`。公开网站在没有管理后台的情况下继续运行，也不再有会逐渐过时的服务器。
- **在本地工作**：先运行 `git pull`，再运行 `npm install`，使电脑上的软件版本与仓库指定的一致。要在本地登录，请将 `.env.example` 复制为 `.env` 并填写。
- **打造自己的外观**：将文件夹 `node_modules/nuxt-gitpress/themes/twenty-twenty-four` 复制到你的博客中并命名为 `theme/`，然后在 `nuxt.config.ts` 中指定它（那里的注释说明了方法）。在 `theme/app/assets/css/main.css` 中，将 `@source "../../../../../layers";` 这一行改为 `@source "../../../../node_modules/nuxt-gitpress/layers";`：它告诉样式表软件的组件在哪里。README 的“Creating a theme”一节列出了主题需要提供的内容。

## 出现问题时

| 现象 | 原因 |
|---|---|
| `npm run dev` 提示找不到“gitpress” | 尚未在博客文件夹中运行 `npm install` |
| 管理后台提示未配置仓库，或构建因“No repository to save to”而停止 | Vercel 项目未连接到仓库（“Settings”→“Git”），或构建发生在连接之前；请连接仓库后重新部署 |
| “使用 GitHub 登录”立即失败 | GitHub App 中的“Enable Device Flow”未开启，或 `NUXT_OAUTH_GITHUB_CLIENT_ID` 缺失或错误。修改变量后请重新部署 |
| 登录时要求你授予仓库访问权限 | 尚未为博客仓库安装 GitHub App，或该账户无权写入仓库 |
| 某次构建后所有人都需要重新登录 | Vercel 清空了构建缓存；见第 6 部分的“保持登录” |
| 在 `vercel.json` 中添加 `trailingSlash` 后，管理后台无法加载文章 | 请移除它：它还会重定向管理后台发送给 GitHub 的请求 |
| 新上传的图片在公开网站上返回 404 | 它会在下一次构建时上线，即有已发布内容使用它时 |
| 管理后台的搜索提示索引不可用 | `settings.yml` 中的 `url` 为空或错误，或者此后公开网站尚未重新构建 |

## 使用两个项目的博客

在较早搭建的博客中，管理后台是 Vercel 上另一个有独立网址的项目，GitHub App 带有客户端密钥。这样的博客照常运行，更新也照常。无需做任何改动。
