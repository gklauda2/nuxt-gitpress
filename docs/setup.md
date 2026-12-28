# Setting up a blog, step by step

From nothing to a running blog with its own administration.

In other languages: [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md). English and German are maintained by the author; the others are machine translations that no native speaker has reviewed yet. Where they differ, this file counts.

At the end you have:

- a **repository** on GitHub that holds your texts, images and settings,
- a **public site**, served as static files,
- an **administration** under a second address, where you write and upload.

The steps use GitHub for the repository and Vercel for hosting, both in their free plans. What costs money is only a domain of your own, and that is optional. Other hosts work too; the public site is plain static files, the administration needs a host that runs Node.

Plan about an hour. You need to be comfortable with a terminal for parts 2 to 4; everything after that happens in the browser.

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

If several people write for the blog, each of them needs an account of their own. They are invited in part 7.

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
   | `content/settings.yml` | title, tagline, menu, channels, footer. Leave `url` empty until you know the address of the site (part 5). |
   | `nuxt.config.ts` | `defaultLocale`: the language of the blog (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | header image and icon; their paths are in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | delete the examples you do not want |

   The README of the software describes every file and field.

## Part 3 (optional): Take over a WordPress blog

1. In WordPress: "Tools" → "Export" → "All content" → "Download Export File". You get one XML file.
2. Copy the folder `wp-content/uploads` from the server of the old blog to your computer (by SFTP, or through the file manager of your host). Without it the texts are imported, but the images keep pointing at the old blog.
3. Remove the example posts and pages (`content/posts/*`, `content/pages/*`), unless you want to keep them.
4. In the folder of your blog, look first at what would happen, then import:

   ```bash
   npm run import -- path/to/export.xml --uploads path/to/uploads --dry-run
   npm run import -- path/to/export.xml --uploads path/to/uploads
   ```

What the import does:

- Posts and pages become Markdown files. A post keeps its number; its address stays what it was: the import reads from the export how the old blog built its addresses and writes that into `content/settings.yml` (`permalinks`). An address it cannot keep is listed in `content/redirects.yml` and sent on to the new one. If the old blog listed categories or tags under other words than `/category/` and `/tag/`, add `--category-base <word>` or `--tag-base <word>` to the command. Links between your posts, to pages, categories and tags are rewritten to the new addresses.
- Drafts, private and scheduled entries become drafts. Sticky posts become pinned posts.
- Categories keep their tree (`content/categories.yml`); tags are taken over as they are.
- Every file of the media library is copied to `public/uploads/<year>/<month>/`. JPEG, PNG and WebP are converted to AVIF and get narrower versions for small screens, exactly as an upload in the administration does. With `--keep-originals` the files stay in their own format and only get the narrower versions.
- The thumbnails WordPress made (`photo-300x200.jpg`) are not taken over; references to them lead to the original. If an original is gone, the widest thumbnail stands in.
- Nothing that exists is overwritten. If the run is interrupted, start it again: it continues where it stopped. With thousands of images the conversion takes a while.

What it does not do:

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

### The shortcut for Parts 5, 7 and 9

If the Vercel CLI is installed and signed in (`npm i -g vercel`, then `vercel login`), one command does Parts 5, 7 and 9. Run it in the folder of the blog once it is pushed to GitHub (Part 4):

```bash
npx gitpress deploy
```

It asks for the names of the two projects and for the domain, creates both projects with their build settings, connects them to the repository and stores the variables of the administration. The session secret it makes up itself; client ID and client secret of the GitHub App (Part 6) it asks for. They are not shown while you type and appear in no command line. `--dry-run` shows the steps and changes nothing; running the command again is safe. By hand stay the GitHub App itself and pointing the domain to Vercel at your registrar.

## Part 5: The public site at Vercel

1. Open <https://vercel.com/signup>, choose the **Hobby** plan and "Continue with GitHub". Allow Vercel to see the repository of your blog (only that one is needed).
2. "Add New…" → "Project" → import the repository of the blog.
3. Before the first deployment, set:

   | Setting | Value |
   |---|---|
   | Project Name | for example `myblog`; it becomes part of the address |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |

4. "Deploy". The build installs the software, builds your blog with it and takes a few minutes; a large imported blog takes longer.
5. The site is now at `https://<project name>.vercel.app`. Enter that address as `url` in `content/settings.yml`, commit and push. The pages need it for their canonical address and for the pictures shown when a link is shared.
6. "Settings" → "Git" → "Ignored Build Step" → "Custom": `node ignore-build.mjs`. From then on saving a draft or uploading an image does not rebuild the site.

Every push to `main` now publishes. That is also how the administration publishes: saving there is a commit.

## Part 6: The GitHub App for signing in

The administration signs people in through GitHub and saves with their rights. For that it needs a GitHub App, created once in the account that owns the repository of the blog.

Decide on the address of the administration first: the project name you will give it in part 7, for example `myblog-admin`, gives `https://myblog-admin.vercel.app`. Pick a name that does not point to the blog if you do not want the two to be connected.

1. On GitHub: your picture → "Settings" → "Developer settings" → "GitHub Apps" → "New GitHub App".
2. "GitHub App name": any free name. "Homepage URL": the address of your blog.
3. "Callback URL": `https://<address of the administration>/auth/github`. For development add a second one: `http://localhost:3200/auth/github`.
4. Leave "Expire user authorization tokens" switched on.
5. "Webhook": switch "Active" off.
6. "Permissions" → "Repository permissions" → "Contents": **Read and write**. Nothing else.
7. "Where can this GitHub App be installed?": "Only on this account". Create the app.
8. On the page of the app, note the **Client ID**, then "Generate a new client secret" and copy the secret at once; it is shown only one time.
9. "Install App" → install it for your account, "Only select repositories" → the repository of the blog.

## Part 7: The administration at Vercel

A second project at Vercel, from the same repository.

1. "Add New…" → "Project" → import the repository of the blog again.
2. Set:

   | Setting | Value |
   |---|---|
   | Project Name | the name you chose in part 6, for example `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | leave empty |

3. Environment variables:

   | Variable | Value |
   |---|---|
   | `NUXT_EDITOR_REPOSITORY` | `<account>/<repository>` of your blog |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | the client ID of the GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | the client secret of the GitHub App |
   | `NUXT_APP_SECRET` | a random string of at least 32 characters |

   A random string comes from `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

4. "Deploy".
5. "Settings" → "Git" → "Ignored Build Step" → "Custom":

   ```bash
   node ignore-build.mjs --admin
   ```

   The administration reads and writes the texts at GitHub directly and does not have to be rebuilt when you save.

6. Open `https://<address of the administration>` and sign in with GitHub. Whoever can write to the repository of the blog gets in.

**More writers:** in the repository of the blog, "Settings" → "Collaborators" → "Add people". They sign in at the administration with their own GitHub account. `NUXT_EDITOR_ALLOWED_USERS` (account names, separated by commas) narrows access further.

## Part 8: Check that everything works

| Check | Expected |
|---|---|
| Open the public site | your posts, header image, menu |
| Search for a word from the middle of a post | the post is found |
| Sign in at the administration | the list of posts |
| Create a post as a draft and save | a commit in the repository; the public site does not change and does not rebuild |
| Publish it | Vercel builds; a few minutes later the post is on the site |
| Upload an image in the media library | the image appears there, as AVIF |
| Search in the administration | finds published posts and drafts |

## Part 9 (optional): A domain of your own

1. Register a domain at a registrar of your choice.
2. In the Vercel project of the public site: "Settings" → "Domains" → add the domain. Vercel shows the DNS records to enter at the registrar.
3. When the domain answers, change `url` in `content/settings.yml` to it, commit and push.
4. Remove the `.vercel.app` address from "Domains" if you do not want the blog to be reachable twice.

The administration can keep its `.vercel.app` address. If you change it, change the callback URL in the GitHub App too.

## Keeping it up to date

- **Updates by themselves:** a workflow at GitHub (`.github/workflows/update.yml`) looks every day. It takes over a new version of the software or a closed security hole at once and everything else on Mondays, and only if the blog can still be built with it. If an update fails, an issue in the repository of the blog says so. In a public repository GitHub switches the workflow off after 60 days without any activity; "Actions" → "Update" → "Enable workflow" turns it on again.
- **New version of the software:** the administration notices it. Whoever is signed in sees a notice with a button; the button raises the version in the `package.json` of your blog, and that commit rebuilds the public site and the administration with it. By hand it is `npm install nuxt-gitpress@latest` in the folder of your blog, then commit and push.
- **No longer writing:** delete the project of the administration at Vercel. The public site goes on without it, and no server is left that could grow old.
- **Working locally:** `git pull`, then `npm install`, so that your computer has the version of the software the repository names. For signing in locally, copy `.env.example` to `.env` and fill it in.
- **A look of your own:** copy the folder `node_modules/nuxt-gitpress/themes/default` into your blog as `theme/` and name it in `nuxt.config.ts` (the comment there says how). In `theme/app/assets/css/main.css`, change the line `@source "../../../../../layers";` to `@source "../../../../node_modules/nuxt-gitpress/layers";`: it tells the stylesheet where the components of the software are. The README section "Creating a theme" lists what a theme provides.

## When something goes wrong

| What you see | Cause |
|---|---|
| `npm run dev` says "gitpress" is not found | `npm install` has not been run in the folder of the blog |
| Sign-in ends with "redirect_uri is not associated with this application" | the callback URL in the GitHub App is not exactly `https://<address of the administration>/auth/github` |
| Every page of the administration shows a server error, the log says `appSecret is not set` | `NUXT_APP_SECRET` is missing |
| "Not allowed" when loading the posts | `NUXT_EDITOR_REPOSITORY` names another repository than the one the GitHub App is installed for, or the account cannot write to it |
| Posts do not load in the administration after adding `trailingSlash` to `vercel.json` | remove it: it also redirects the requests the administration sends to GitHub |
| A newly uploaded image answers with 404 on the public site | it goes online with the next build, that is when something published uses it |
| The search of the administration says the index is not available | `url` in `settings.yml` is empty or wrong, or the public site has not been built since |
