# Setting up a blog, step by step

From nothing to a running blog with its own administration.

In other languages: [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Português (Brasil)](setup.pt-br.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Türkçe](setup.tr.md) · [Română](setup.ro.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [简体中文](setup.zh.md) · [繁體中文](setup.zh-hant.md) · [한국어](setup.ko.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md). English and German are maintained by the author; the others are machine translations that no native speaker has reviewed yet. Where they differ, this file counts.

At the end you have:

- a **repository** on GitHub that holds your texts, images and settings,
- a **public site**, served as static files,
- an **administration** under `/admin/` of the same address, where you write and upload. [Try one out](https://nuxt-gitpress.vercel.app/admin/) before you begin: everything can be changed there, nothing is saved.

The steps use GitHub for the repository and Vercel for hosting, both in their free plans. What costs money is only a domain of your own, and that is optional. Other hosts work too, with more work of your own: the public site is plain static files, the administration needs a host that runs Node (see the README).

## The short way: at the push of a button

No terminal and nothing to install. Three steps:

1. **GitHub account:** if you have none, create one at <https://github.com/signup>. Your texts and images are kept there.
2. **Vercel account:** create one at <https://vercel.com/signup> with "Continue with GitHub"; the free plan is called **Hobby**. Vercel puts your blog online. It offers GitLab and Bitbucket as well, but the administration works with GitHub only.
3. **Your blog:** [create it with this button](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Enter a name of your own instead of `my-blog`, it becomes part of the address, and leave the repository **private**. Then wait until the blog is ready. Yellow warnings on the way do not matter.

If Vercel asks which repository you want to import, it has lost sight of the button while your account was created: come back here and press it once more.

Now open the address of your blog with `/admin/` at the end. The administration leads you through creating its access to GitHub. That happens once; afterwards you only sign in.

Good to know:

- **The address:** if your name is taken, Vercel adds a word to it. You can change the address in the project at Vercel under "Settings" → "Domains", best before you open the administration for the first time. Later the sign-in page shows where to enter the new address at GitHub.
- **Private:** the repository has to be private. It holds your drafts and, in the file `github-app.json`, the key of your access. The blog itself is visible to everyone all the same.
- **If someone else has seen the key:** open your App at GitHub under "Settings" → "Developer settings" → "GitHub Apps", generate a new client secret and delete the old one. Then put the new one into `github-app.json`. Deleting the file alone is not enough: the old key stays in the history of the repository.
- **Backup:** the administration has a button for it under "Tools". You get a ZIP file with all texts, images and settings, without the key.
- **Blogs of an organization:** the administration creates its access in your personal account only. If the repository belongs to an organization, take the way by hand.
- **Writing with others:** invite them in the repository at GitHub under "Settings" → "Collaborators". They open `/admin/` and sign in with their own GitHub account; there is nothing for them to set up. If you created your blog with version 0.9.0, first open your App at GitHub and choose "Danger zone" → "Make public". The repository stays private.

## The way by hand

You need to be comfortable with a terminal for parts 2 to 4; everything after that happens in the browser.

## What you need

| | For what |
|---|---|
| A computer with [Node.js](https://nodejs.org) 22.5 or later and [Git](https://git-scm.com) | creating the blog and trying it out locally |
| An e-mail address | the two accounts |
| Optional: the export of a WordPress blog | taking over an existing blog (part 3) |

Check the two programs in a terminal:

```bash
node --version
git --version
```

## Part 1: The GitHub account

1. Open <https://github.com/signup> and create an account. The account name appears in the address of your repository, not on the blog.
2. Confirm the e-mail address.
3. Switch on two-factor authentication ("Settings" → "Password and authentication"). Whoever gets into this account can change the blog.

If several people write for the blog, each of them needs an account of their own. They are invited in part 6.

## Part 2: Create the blog on your computer

1. Create your blog. `myblog` is the name of the folder it is put in; use lower case letters, digits and hyphens:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   This creates the folder `myblog` with everything a blog needs, filled with the example content.

2. Install the software. Your blog names it as a dependency in its `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Start it:

   ```bash
   npm run dev
   ```

   The administration is at <http://localhost:3200>; `npm run dev:public` shows the blog there instead. Without a repository configured, the administration only shows the content and does not save. Stop the server with Ctrl+C.

4. Make it yours:

   | File | What to change |
   |---|---|
   | `content/settings.yml` | title, tagline, menu, channels, footer. Leave `url` empty until you know the address of the site (part 6). |
   | `nuxt.config.ts` | `defaultLocale`: the language of the blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | header image and icon; their paths are in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | delete the examples you do not want |

   The README of the software describes every file and field.

## Part 3 (optional): Take over a WordPress blog

1. In WordPress: "Tools" → "Export" → "All content" → "Download Export File". You get one XML file.
2. In the administration of your new blog, open "Tools" → "Import a blog" and choose the file. You see what is in it; then start the import.

GitHub does the rest: it fetches the images from the old blog, converts them and puts everything into your new blog at once. That takes minutes for a small blog and hours for one with thousands of images; you can close the window meanwhile. Leave the old blog online until the import is through. If it stops halfway, "Go on" continues where it stopped.

### By command

You can also import on your own computer, for example if the old blog is offline already and you have a copy of its files.

1. Get the export file as above.
2. Copy the folder `wp-content/uploads` from the server of the old blog to your computer (by SFTP, or through the file manager of your host). If the old blog is still online, you can leave this out and write `--fetch` in place of `--uploads path/to/uploads` below.
3. Remove the example posts and pages (`content/posts/*`, `content/pages/*`), unless you want to keep them.
4. In the folder of your blog, look first at what would happen, then import:

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

### What the import does

- Posts and pages become Markdown files. A post keeps its number, unless another post here has it already; its address stays what it was: the import reads from the export how the old blog built its addresses and writes that into `content/settings.yml` (`permalinks`). An address it cannot keep is listed in `content/redirects.yml` and sent on to the new one. If the old blog listed categories or tags under other words than `/category/` and `/tag/`, add `--category-base <word>` or `--tag-base <word>` to the command. Links between your posts, to pages, categories and tags are rewritten to the new addresses.
- Drafts, private and scheduled entries become drafts, and so do posts with a password. Sticky posts become pinned posts.
- Categories keep their tree (`content/categories.yml`); tags are taken over as they are.
- Every file of the media library is copied to `public/uploads/<year>/<month>/`. JPEG, PNG and WebP are converted to AVIF and get narrower versions for small screens, exactly as an upload in the administration does. With `--keep-originals` the files stay in their own format and only get the narrower versions.
- The thumbnails WordPress made (`photo-300x200.jpg`) are not taken over; references to them lead to the original. If an original is gone, the widest thumbnail stands in.
- Nothing that exists is overwritten. If the run is interrupted, start it again: it continues where it stopped. With thousands of images the conversion takes a while.

### What it does not do

- Comments, users, menus, widgets and theme settings are not imported. Build the menu in `content/settings.yml` and the sidebar under `content/sidebar/`.
- Shortcodes of plugins (forms, sliders and the like) stay in the text as they are. `[caption]` and `[gallery]` are converted.
- Embedded players become a plain link to the video.

Afterwards read `.data/import-report.txt`: it lists missing files, texts with leftover shortcodes and everything that was skipped. Then start the blog (`npm run dev`) and look through it.

If the old blog had a different address scheme than `/<number>/<slug>/`, old links from other sites will not find the posts any more. Redirects for them are a matter of the host (on Vercel: `redirects` in `vercel.json`).

## Part 4: Put the blog into its own repository

The folder of your blog becomes a repository. It holds your content and a few small files of configuration; the software is not part of it, only named in `package.json`.

1. On GitHub: "+" → "New repository". Give it a name, choose **Private** or Public, and create it **without** README, `.gitignore` or license. A private repository keeps drafts and the history of your texts to yourself.
2. In a terminal, in the folder of your blog:

   ```bash
   git init -b main
   git add .
   git commit -m "Start of the blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   Git asks for your sign-in on the first push. On GitHub's side that is a browser window or a personal access token, not your password.

A repository on GitHub should stay below about 1 GB, and a single file below 100 MB. A blog with many thousand images can reach that; `--keep-originals` makes it larger.

## Part 5: The GitHub App for signing in

**Is the repository private, and does it belong to your personal account? Then skip this part.** The administration creates the App itself when you open it for the first time.

The administration signs people in through GitHub and saves with their rights. For that it needs a GitHub App, created once in the account that owns the repository of the blog. There is no password or secret to copy.

1. On GitHub: your picture → "Settings" → "Developer settings" → "GitHub Apps" → "New GitHub App".
2. "GitHub App name": any free name, for example the name of your blog. "Homepage URL": any address, for example that of your repository.
3. "Callback URL" / "Redirect URI": leave it empty. Leave "Expire user authorization tokens" switched on.
4. "Enable Device Flow": switch it **on**. It lets you sign in by entering a short code at GitHub.
5. "Webhook": switch "Active" off.
6. "Permissions" → "Repository permissions" → "Contents": **Read and write**, "Commit statuses": **Read-only**. With the second one the administration can tell when a change is online. Grant nothing else.
7. "Where can this GitHub App be installed?": "Any account". Create the app.
8. On the page of the app, note two things: the **Client ID**, and the **name in its address**, the last part of `github.com/apps/<name>` ("Public link"). Neither is a secret.
9. "Install App" → install it for your account, "Only select repositories" → the repository of the blog.

## Part 6: The blog at Vercel

One project holds both: the public site and, under `/admin/`, the administration.

1. Open <https://vercel.com/signup>, choose the **Hobby** plan and "Continue with GitHub". Allow Vercel to see the repository of your blog (only that one is needed).
2. "Add New…" → "Project" → import the repository of the blog.
3. "Project Name": for example `myblog`; it becomes part of the address. Leave the build settings as they are: the file `vercel.json` in your blog says how to build.
4. "Environment Variables": enter the two values from Part 5. If you skipped it, enter nothing.

   | Variable | Value |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | the client ID of the GitHub App |
   | `NUXT_EDITOR_APP_NAME` | the name in the address of the GitHub App |

   Which repository the blog lives in, the build learns from Vercel.

5. "Deploy". The build installs the software, builds site and administration and takes a few minutes; a large imported blog takes longer.
6. The blog is now at `https://<project name>.vercel.app`. Open `https://<project name>.vercel.app/admin/` and choose "Sign in with GitHub": the administration shows a code, you enter it at GitHub, and the window goes on by itself. GitHub names a place the request comes from, for example Ashburn: that is the server of your blog, not your own location. Whoever can write to the repository of the blog gets in. Only ever enter a code that you have just asked for yourself, never one that someone sent you: whoever asked for it would be signed in with your rights.
7. In the administration, "Settings": enter the address of the blog and save. The pages need it for their canonical address and for the pictures shown when a link is shared.

Saving in the administration is a commit, and every commit that changes something visible publishes the blog anew. A draft or an uploaded image alone does not. The administration itself is only built again when the software, the theme or the settings change.

**More writers:** in the repository of the blog, "Settings" → "Collaborators" → "Add people". They sign in with their own GitHub account. The variable `NUXT_EDITOR_ALLOWED_USERS` (account names, separated by commas) narrows access further.

**Who may publish:** the free plan of Vercel builds a blog from a private repository only when the change comes from the owner of the project. That is why at first only you can publish: the others save drafts, and you put them online. Under "Settings" → "Publishing" you, and only you, can let everyone who writes here publish. All changes are then saved under your name; who really made them is still recorded in the repository. Whoever may write to the repository could also change this setting directly at GitHub, so invite only people you trust.

**Staying signed in:** the key that seals the sign-in is made up by the build and kept in Vercel's build cache. If Vercel empties that cache, everyone has to sign in once more. To rule that out, set the variable `NUXT_APP_SECRET` to a random string of at least 32 characters, for example from `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. If the repository of the blog is public, set it in any case, for the environment "Production" only: code that runs in a preview build could otherwise read the key from the cache. A new value signs everyone out.

### The shortcut for part 6

If the Vercel CLI is installed and signed in (`npm i -g vercel`, then `vercel login`), one command sets the project up. Run it in the folder of the blog once it is pushed to GitHub (part 4):

```bash
npx gitpress deploy
```

It asks for the name of the project, for a domain if you have one (part 8), and for the two things from part 5. It creates the project, connects it to the repository and stores the variables, a random `NUXT_APP_SECRET` among them. `--dry-run` shows the steps and changes nothing; running the command again is safe. The next push builds the blog.

## Part 7: Check that everything works

| Check | Expected |
|---|---|
| Open the public site | your posts, header image, menu |
| Search for a word from the middle of a post | the post is found |
| Sign in at `/admin/` | the list of posts |
| Create a post as a draft and save | a commit in the repository; the public site does not change and does not rebuild |
| Publish it | Vercel builds; a few minutes later the post is on the site |
| Upload an image in the media library | the image appears there, as AVIF |
| Search in the administration | finds published posts and drafts |

## Part 8 (optional): A domain of your own

1. Register a domain at a registrar of your choice.
2. In the project at Vercel: "Settings" → "Domains" → add the domain. Vercel shows the DNS records to enter at the registrar.
3. When the domain answers, enter it as the address of the blog in the settings of the administration.
4. Remove the `.vercel.app` address from "Domains" if you do not want the blog to be reachable twice.

The administration moves along: it is found under `/admin/` of the new address. If it created its GitHub App itself, the sign-in page there shows where to enter the new address at GitHub. Otherwise nothing changes about the App.

## Keeping it up to date

- **Updates by themselves:** a workflow at GitHub (`.github/workflows/update.yml`) looks every day. It takes over a new version of the software or a closed security hole at once and everything else on Mondays, and only if the blog can still be built with it. If an update fails, an issue in the repository of the blog says so. In a public repository GitHub switches the workflow off after 60 days without any activity; "Actions" → "Update" → "Enable workflow" turns it on again.
- **New version of the software:** the administration notices it. Whoever is signed in sees a notice with a button; the button raises the version in the `package.json` of your blog, and that commit rebuilds the public site and the administration with it. By hand it is `npm install nuxt-gitpress@latest` in the folder of your blog, then commit and push.
- **No longer writing:** in the `package.json` of your blog, change `"build"` to `"gitpress generate"`, and in `vercel.json` add `"outputDirectory": ".output/public"`. The public site goes on without the administration, and no server is left that could grow old.
- **Working locally:** `git pull`, then `npm install`, so that your computer has the version of the software the repository names. For signing in locally, copy `.env.example` to `.env` and fill it in.
- **A look of your own:** copy the folder `node_modules/nuxt-gitpress/themes/twenty-twenty-four` into your blog as `theme/` and name it in `nuxt.config.ts` (the comment there says how). In `theme/app/assets/css/main.css`, change the line `@source "../../../../../layers";` to `@source "../../../../node_modules/nuxt-gitpress/layers";`: it tells the stylesheet where the components of the software are. The README section "Creating a theme" lists what a theme provides.

## When something goes wrong

| What you see | Cause |
|---|---|
| `npm run dev` says "gitpress" is not found | `npm install` has not been run in the folder of the blog |
| The administration says that no repository is configured, or the build stops with "No repository to save to" | the project at Vercel is not connected to the repository ("Settings" → "Git"), or it was built before it was; connect it and deploy again |
| "Sign in with GitHub" fails at once | "Enable Device Flow" is off in the GitHub App, or `NUXT_OAUTH_GITHUB_CLIENT_ID` is missing or wrong. After changing a variable, deploy again |
| The sign-in asks you to allow access to the repository | the GitHub App is not installed for the repository of the blog, or the account cannot write to it |
| Everyone has to sign in again after a build | Vercel emptied its build cache; see "Staying signed in" in part 6 |
| Posts do not load in the administration after adding `trailingSlash` to `vercel.json` | remove it: it also redirects the requests the administration sends to GitHub |
| A newly uploaded image answers with 404 on the public site | it goes online with the next build, that is when something published uses it |
| The search of the administration says the index is not available | `url` in `settings.yml` is empty or wrong, or the public site has not been built since |

## Blogs with two projects

In blogs set up earlier the administration is a second project at Vercel with an address of its own, and the GitHub App has a client secret. Such a blog goes on working as it is, updates included. Nothing has to be changed.
