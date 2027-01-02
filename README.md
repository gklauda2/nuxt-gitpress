# PlainPress

Blog software for statically served blogs, with an administration to write in. The blog itself is plain files; only the administration under `/admin/` has a server. Content is Markdown files in a Git repository; the software and the content of a blog live in separate repositories.

**Demo:** [plainpress.vercel.app](https://plainpress.vercel.app) is a blog built with this software, in twenty-one languages; its content is the repository [plainpress/demo](https://github.com/plainpress/demo).

**Try the administration:** [plainpress.vercel.app/admin/](https://plainpress.vercel.app/admin/) is open to everyone, without an account. Everything can be changed there, and nothing is saved.

**Create a blog at the push of a button:** with an account at GitHub and one at Vercel, both free, [this button](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fplainpress%2Fstarter&project-name=my-blog&repository-name=my-blog) copies the [starting blog](https://github.com/plainpress/starter) and puts it online. `/admin/` at its address leads through the rest. [docs/setup.md](docs/setup.md) has the details, and the way by hand.

## Layout

Four layers, so that several sites can use the same software with their own look and their own content:

| Folder | Purpose |
|---|---|
| `layers/core` | Blog logic and the public pages, put together from components of Nuxt UI. Has no look of its own. |
| `layers/editor` | The editor with a small server part for signing in. It is the admin instance; the public site has none of it. |
| `themes/<name>` | The looks: colours, fonts and text formatting in a stylesheet, the classes of every part of a page in an `app.config.ts`. `twenty-twenty-four` is the usual one and the template for your own themes. |
| `sites/demo` | An example site: picks the theme and brings placeholder content and images. |

A site pulls in the theme, the core and (only for the admin instance) the editor through `extends` in its `nuxt.config.ts`. The theme comes first there: if it contains a component with the same name as one in the core (for example `PostCard.vue`), the theme's component is used.

## Commands

The software is a package; a blog installs it and uses its command `plainpress`:

```bash
npx plainpress new my-blog     # start a blog of your own in the folder my-blog
cd my-blog && npm install
npm run dev          # the administration (the editor) for development, port 3200
npm run dev:public   # the public site only
npm run build        # both for Vercel, into .vercel/output: the public site and the administration under /admin/
npm run build:admin  # the administration alone with a Node server, into .output
npm run import -- export.xml --fetch   # take over a WordPress blog; the administration can do it too
```

The scripts call `plainpress dev|generate|build|typecheck [--admin]` and `plainpress import`; all act on the blog in the current folder (`--dir <folder>` names another one).

**An administration to try out.** `--demo` with `plainpress dev --admin`, `plainpress build --admin` or `plainpress build --one-project` makes an administration that is open to everyone and saves nothing: texts, sidebar and settings can be changed on the screen, the save button of a post, a page, the settings and the themes says that nothing was saved, and the media library shows the public files of the blog. It has no repository, even where a variable names one. It shows everything the content folder holds, drafts included, so build it from example content only.

In a checkout of this repository the same `npm run` scripts work on the example under `sites/demo` (`npm install` first).

**Tests.** `npm test` checks the parts that need neither a build nor a browser. The editor is tested in Chromium:

```bash
npx playwright install --only-shell chromium   # once
npm run build:admin
npm run test:browser
```

These tests (`test/browser/`) run the administration as it was built, sign-in and server included. Only GitHub is replaced, by a small server that keeps one repository in memory (`fakeGithub.mjs`) and refuses a save that is not based on the present version, as GitHub does. They write, save, publish and upload like a person at the screen and then compare the files in that repository, letter by letter. A request the fake does not know fails the test. After a change to the editor, build again first: the tests take what lies in `sites/demo/.output`.

**Release notes.** [CHANGELOG.md](CHANGELOG.md) says what each version brings. `npm run release -- 1.2.3` writes its section from the titles of the commits since the last version, raises the number and commits both; a test fails while a version has no section. A title is therefore a sentence for whoever uses the software. A commit nobody outside notices carries the line `Changelog: none`, and `Changelog: Another sentence` replaces the title. The file is part of the package, so a blog can show it.

**Setting up a blog from scratch**, from the GitHub account to the running site and administration, is described step by step in [docs/setup.md](docs/setup.md). The guide exists in all twenty-two languages of the interface ([Deutsch](docs/setup.de.md), [Français](docs/setup.fr.md), [Italiano](docs/setup.it.md), [Español](docs/setup.es.md), [Nederlands](docs/setup.nl.md), [Polski](docs/setup.pl.md), [Português](docs/setup.pt.md), [Português (Brasil)](docs/setup.pt-br.md), [Svenska](docs/setup.sv.md), [Čeština](docs/setup.cs.md), [العربية](docs/setup.ar.md), [Türkçe](docs/setup.tr.md), [Română](docs/setup.ro.md), [עברית](docs/setup.he.md), [日本語](docs/setup.ja.md), [简体中文](docs/setup.zh.md), [繁體中文](docs/setup.zh-hant.md), [한국어](docs/setup.ko.md), [Русский](docs/setup.ru.md), [Українська](docs/setup.uk.md), [Ελληνικά](docs/setup.el.md)).

## Your own blog

A blog is a repository of its own with this content:

| Path | Content |
|---|---|
| `content/` | posts, pages, sidebar, `settings.yml` |
| `public/` | served files, among them the images of the media library |
| `nuxt.config.ts` | pulls in the theme, the core and (for the admin instance) the editor |
| `content.config.ts`, `tsconfig.json` | as in the example |
| `theme/` | optional: your own theme instead of `themes/twenty-twenty-four` |
| `themes/` | optional: further themes of your own, one folder each, to choose from in the administration |

`npx plainpress new <folder>` creates such a blog: the files from `template/` (configuration, `ignore-build.mjs` and `vercel.json`, which tell the host how and when to build) plus the content and images of the example `sites/demo`. The blog names the software as a dependency in its `package.json`, like any other package:

- **`nuxt.config.ts`:** `extends: layers()`, with `layers` imported from `plainpress`. Nuxt takes a layer from a folder and does not find one behind the name of a package, so the function returns the folders: the theme, the editor (only with `--admin`) and the core. `layers({ theme: './theme' })` puts your own theme in place of the default one.
- **`content.config.ts`:** `defineBlogCollections` from `plainpress/collections`.
- **Versions:** the blog decides which version of the software it runs (`package.json` and its lockfile). A build never changes by itself; a new version arrives with a commit to the blog.
- **Updates:** a new blog keeps itself current. The workflow `.github/workflows/update.yml` looks every day and raises the software and everything it depends on: at once for a new version of the software or a closed security hole, on Mondays for the rest. It commits only what the blog can be built with, and opens an issue if that fails. No app has to be installed and nobody has to sign in. A blog created before 0.7.5 gets it by copying the file and `ignore-build.mjs` from `template/`. The administration also shows a notice with a button when a new version is out, and by hand it is `npm install plainpress@latest`.

The editor of an admin instance writes only to the repository of the blog; it cannot reach the software.

### From nuxt-gitpress to PlainPress

The software was called `nuxt-gitpress` up to version 0.22. A blog from that time needs nothing: its package (`packages/nuxt-gitpress`) only brings `plainpress` along, and the update workflow goes on as before, except that a new version may take until Monday, and that a fix in another package is not taken earlier than three days after it came out.

The administration offers to replace the old name. Its button makes one commit: the package and the commands in `package.json`, the lock file, the name in the configuration, in the stylesheets and components of your own themes, in the files for coding agents and in the update workflow. Posts, pages and images stay as they are. If the blog has been rebuilt so much that the button does not recognise it, or the GitHub App may not write workflows, nothing is changed at all.

By hand, in the folder of the blog:

1. `npm uninstall nuxt-gitpress`, then `npm install plainpress`.
2. In `package.json`, change `gitpress` to `plainpress` in the scripts.
3. In `nuxt.config.ts`, `content.config.ts` and the stylesheets of your own themes, change `nuxt-gitpress` to `plainpress`.
4. Copy `node_modules/plainpress/template/.github/workflows/update.yml` over `.github/workflows/update.yml`.
5. `npm run build`, then commit and push.

The variable `GITPRESS_THEME` is called `PLAINPRESS_THEME` now; the old name still works.

### Setting up at Vercel by command

`plainpress deploy [--project <name>] [--domain <name>] [--dry-run]` sets a blog up at Vercel through the Vercel CLI (installed and signed in): the project with the repository of the blog (read from the remote `origin`), the domain with the redirect between `www` and the bare name written into `vercel.json`, and the variables. Client ID and name of the GitHub App are asked for; the session secret is made up and handed over on standard input, so that it is in no command line (`scripts/deploy.mjs`; the steps as plain data in `scripts/deploy-plan.mjs`). Nothing is deleted, and what exists is kept or set again, so the command can be repeated. `--dry-run` lists the steps. A blog that consists of two projects is refused and left as it is.

### Importing from WordPress

**In the administration** ("Tools" → "Import a blog"): choose the export file, see what is in it, start. The old blog has to be online, because the file holds only the texts. The work is done by GitHub Actions in the repository of the blog, since neither a browser nor a function at Vercel could move gigabytes of images:

1. The browser reads the file piece by piece (`layers/editor/shared/utils/wordpressExport.ts`), never more than one entry at a time. Comments, accounts, passwords and the settings of plugins are left out; the rest is packed.
2. One commit on a branch of its own, `gitpress-import`, carries the packed export, a workflow (`layers/editor/app/assets/import.yml`) and a `vercel.json` that keeps Vercel from building the branch. The push starts the workflow. The GitHub App needs no more than it has: "Contents" and "Workflows".
3. The run (`scripts/import-github.mjs`) fetches one file after the other from the old blog, converts it and deletes the original. Every few minutes it pushes what it has to a second branch, `gitpress-import-files`, so a run that is cut off is gone on from.
4. At the end texts and files come into the blog by one commit on top of its newest state, and both branches are deleted. Until then the blog is unchanged. The administration follows all this in the status of the commit that started the run; the window can be closed meanwhile.

It asks for a private repository, because the export holds the drafts of the old blog. A run stops by itself after a good five hours, when the old blog does not hand out files any more (it is offline, or its server has had enough and refuses; the run waits and tries again for some minutes first), and above 4.5 GB of files. A file that is gone, or cannot be fetched while others can, is left out and named in the report. The minutes count towards those GitHub gives a private repository for free; 5,000 images take about an hour, most of it for the downloads.

**By command:** `plainpress import <export.xml> [--uploads <folder>] [--fetch] [--keep-originals] [--dry-run] [--permalink <pattern>] [--category-base <word>] [--tag-base <word>]`, run in the folder of the blog, (`scripts/import-wordpress.mjs`) reads the export file of WordPress ("Tools" → "Export", WXR) and takes the files from a copy of `wp-content/uploads` (`--uploads`), from the old blog itself (`--fetch`), or from the folder first and from the blog what is missing there (both). What follows holds for both ways:

- **Texts:** posts and pages become Markdown files with their front matter. A post keeps its number, unless another post of this blog has it already. Drafts, private and scheduled entries become drafts, and so do posts with a password, sticky posts pinned ones. Links into the old blog (posts, pages, categories, tags) are rewritten; the old addresses are taken from the export.
- **Addresses:** the blog keeps the addresses it had. The pattern of the post addresses is read from the export (every address is compared with the date, the number and the name of its post, and the most frequent reading wins) and written into `settings.yml` as `permalinks.post`. The export does not say under which words categories and tags were listed; the importer takes them from links in the texts and menu entries and falls back to `category` and `tag`. `--permalink`, `--category-base` and `--tag-base` say it where that fails. A pattern the software cannot keep (one with `%category%` or `%author%`, addresses ending in `.html`) falls back to `/%post_id%/%postname%/`, and the summary says why. Every old address that is another one afterwards (a post that did not follow the pattern, all posts after a fallback, a category whose address carried another word than its name) is added to `redirects.yml`. A second run keeps to what `settings.yml` says.
- **Categories:** their tree is added to `categories.yml`; what the file holds stays.
- **Media library:** every file goes to `public/uploads/<year>/<month>/` under a name fit for addresses. JPEG, PNG and WebP are converted to AVIF with the narrower versions (`sharp`; the same widths and quality as the upload in the administration, which converts in the browser). `--keep-originals` leaves the files in their format and only adds the narrower versions. The scaled copies WordPress made are not taken over: a reference to one leads to its original, and where the original is gone the widest copy stands in. Without `--uploads` and `--fetch` the texts keep the addresses of the old blog for their images, and so does an image nobody has any more.
- **Again and again:** nothing that exists is overwritten, so an interrupted run is simply started again. If another file has the name of an upload already, the imported one gets a number (`photo-2.avif`); a post or page that is there already is skipped and named in the report. The one exception are the example pages of a new blog: as long as nobody has changed them, a page of the old blog takes their place.
- **Left out for safety:** files a browser would run as a page of the blog (HTML, scripts, drawings with a script in them), since the administration can lie under the same address. `--dry-run` writes nothing.
- **Report:** `.data/import-report.txt` lists missing files, images that could not be converted, texts with leftover shortcodes and what was skipped.
- **Not taken over:** comments, users, menus, widgets, theme settings. Shortcodes of plugins stay in the text, except `[caption]` and `[gallery]`; embedded players become a link.

Tested with a small export made for the purpose, not yet with the export of a large real blog.

## Language

The interface texts (labels, "Read more", search, date format and so on) come from `@nuxtjs/i18n`.

- **A blog can be written in any common language**, whether the software is translated into it or not. `languageNames.mjs` lists them, about 130; a code that is not in it is left out with a warning in the build. Portuguese is `pt` for Brazil as well, Chinese is `zh` (simplified) or `zh-hant` (traditional).
- A blog has one language unless its settings name several (see [A blog in several languages](#a-blog-in-several-languages)). The one language is chosen in the administration, which writes `language: de` into `content/settings.yml`. Without that entry `i18n: { defaultLocale: 'de' }` in the `nuxt.config.ts` of the site counts, and English if that is missing too. A language without texts of its own (see below) has to be named in `content/settings.yml`. New in 0.13.0: before, `language: en` or a list with one entry in the settings had no effect, and languages without texts were left out of the list. If yours has such an entry from earlier, check it before the update.
- Shipped languages: English (`en`), German (`de`), French (`fr`), Italian (`it`), Spanish (`es`), Dutch (`nl`), Polish (`pl`), Portuguese (`pt`), Swedish (`sv`), Czech (`cs`), Arabic (`ar`), Turkish (`tr`), Romanian (`ro`), Hebrew (`he`), Japanese (`ja`), Simplified Chinese (`zh`), Traditional Chinese as written in Taiwan (`zh-hant`), Korean (`ko`), Russian (`ru`), Ukrainian (`uk`), Greek (`el`) and Brazilian Portuguese (`pt-br`, administration only: a blog is written in `pt`). English and German are maintained by the author. The others are machine translations that no native speaker has reviewed yet; corrections are welcome. A text missing in a language falls back to English.
- The public pages are built in that language, regardless of the language of the browser. Addresses carry no language prefix.
- The few texts of the public pages also exist in Bengali, Bulgarian, Catalan, Croatian, Danish, Estonian, Finnish, Greek, Hindi, Hungarian, Indonesian, Kurdish (Kurmanji), Latvian, Lithuanian, Norwegian (Bokmål), Persian, Serbian, Slovak, Slovenian, Albanian, Thai, Urdu and Vietnamese, as machine translations too. In every other language they are English; the administration says so where the language is added. A site can bring them itself, see the last point.
- **Dates** are written out in the languages every browser knows. In the others (Welsh, Icelandic, Georgian) they appear as `2026-12-09`, because the page would otherwise change its date to another language once it is loaded.
- **Right to left:** pages in Arabic, Hebrew and the other languages written that way (Persian, Urdu, Central Kurdish, Pashto, Sindhi, Uyghur, Yiddish, Dhivehi) carry `dir="rtl"` and are mirrored: sidebar, menu, pictures beside the text and the arrows of the pagination change sides. A blog can mix both directions, each language has its own. Code stays left to right. The themes bring no font for Arabic, Hebrew or Japanese; the one of the reader's system is used. The administration is mirrored as well where the browser asks for one of the two; in the editor the text runs in the direction of its own language, whatever the administration speaks. Pages in Arabic script are 15 percent larger, since its letters come out smaller at the same size; that reaches everything a theme measures in `rem`.
- **Letters in addresses:** `ı`, `ł`, `ø`, `đ` and their like become `i`, `l`, `o`, `d` since 0.12.0. Before, they were lost (`Basın` was at `bas-n` and is now at `basin`): the addresses of categories and tags with such letters change with the update, those of posts do not. The same goes for names that mix scripts (`Japan (日本)` was at `japan` and is now at `japan-日本`). The old addresses are not forwarded by themselves: enter those that others link to in `content/redirects.yml`, and correct links in your own texts and redirects that lead to them. The same happens with `ə`, `ɛ`, `ɔ`, `ŧ`, `ɓ`, `ɗ`, `ƙ` and `ƴ` in 0.13.0 (`Xəbərlər` is now at `xeberler`).
- **Japanese in addresses:** how a sign is read depends on the word, so Japanese, Chinese and Korean cannot be written in Latin letters sign by sign. Categories and tags keep their signs in the address (`/category/日本/`). The slug of a post or page is entered by hand where the title has no letters from a to z.
- **Cyrillic and Greek in addresses** are written in Latin letters (`Новости города` becomes `novosti-goroda`), with one table for all languages. Thai, Hindi, Georgian and other scripts without a table are treated like Japanese: categories and tags keep their letters, the slug of a post is entered by hand. New in 0.13.0; names that mix scripts change their address with it (`Новости 2026` was at `2026` and is now at `novosti-2026`).
- **Arabic and Hebrew in addresses:** file names, addresses of posts, categories and tags keep to a–z. The editor and the importer write Arabic and Hebrew titles in Latin letters (`أخبار المدينة` becomes `akhbar-almdyna`, `חדשות העיר` becomes `hdshvt-hayr`); the slug can be changed by hand. Several Arabic letters share a Latin one, so two names can end up at the same address (`عمل` and `أمل` both become `aml`). Two categories or tags with the same address share one page, so give one of them a more precise name. The Arabic part of a category or tag in mixed letters counts since 0.10.0: `Hafez (حافظ)` is now at `hafez-hafz`, before at `hafez`.
- **A theme of your own** works in both directions if it names sides by the course of the text: `ms-4`, `ps-4`, `start-2`, `text-end` instead of `ml-4`, `pl-4`, `left-2`, `text-right`, and `padding-inline-start` instead of `padding-left` in CSS. Write `float-left rtl:float-right` for a picture beside the text; `float-start` is missing in browsers from before the end of 2023.
- The app fetches the texts when it starts, from an address that changes whenever a text changes. A page opened before such a build went online would not find them any more and show keys (`embed.load`) instead of labels. `app/plugins/locale-guard.client.ts` therefore reloads the page once when the texts are missing; if they still are, a page that came complete from the server is left as it is, with its texts and plain links, and the app does not start.
- The editor follows the language of the browser.
- Each layer keeps its texts in `i18n/locales/<code>.json`. A site or a theme can override single texts by shipping its own files there, and add a language by also naming it in `i18n.locales` of its `nuxt.config.ts`. The administration then speaks it as well, so such a file should have all texts of both layers.

## A blog in several languages

`languages:` in `content/settings.yml` names the languages a blog is written in. The first one is the main language.

```yaml
languages: [de, en]
translations:
  en:
    title: Example Blog
    tagline: Placeholder content
    menu:
      - label: About
        to: /about
```

- **The main language stays where it is.** Its files lie directly under `content/` and its addresses have no prefix, exactly as in a blog with one language. Switching a blog to several languages moves nothing and changes no address.
- **Every other language has a folder and a prefix of its name:** `content/en/posts`, `content/en/pages`, `content/en/sidebar`, `content/en/categories.yml`, and the addresses `/en/…`.
- **The same file name is the same text.** `content/posts/2026-06-15-a-first-post.md` and `content/en/posts/2026-06-15-a-first-post.md` are one post in two languages; they also share the `postId`. A text need not exist in every language.
- **A name of its own in the address.** A translation keeps the file name of the main language; `slug: about-us` in its head gives it its own name in its address: `content/en/pages/ueber-uns.md` is then reached under `/en/about-us/`, and a post under `/en/<id>/<slug>/`. Without the field the address carries the file name. In the editor this is the slug field of the other languages; a menu entry of a language names the page by the address it has there (`to: /about-us`).
- **What links the languages:** every page that exists in another language says so in its head (`hreflang`), and a line below the post or the page links to it. On a small screen the menu lists the other languages below its entries, since the sidebar follows the whole text there; more than four of them fold into one entry, “Languages”. The home page names the home pages of the other languages in its head. The sidebar box `languages` lists the other languages on every page.
- **Nobody is sent anywhere.** An address always shows the language it names. A reader whose browser asks for another language of the blog is offered it once, on the page they arrive on, and can decline; the answer is kept in their browser.
- **Texts per language:** `translations.<code>` replaces `title`, `tagline`, `footer` and `menu` of the settings in that language. A menu entry leads into the language by itself: `/about` becomes `/en/about/`.
- **Lists, categories, tags and the sidebar** show the posts and boxes of their language only. The search window looks through all languages.
- `language: en` names a main language other than the first of the list. The settings win over `i18n.defaultLocale` in the site.

In the editor "Settings" → "Languages" lists the languages of the blog. "Add language" opens a window with a search that finds a language by its name in the language of the interface, its own name or its code; the menu of a row makes it the main language or removes it, and its texts (title, tagline, footer) open below the row. Removing a language deletes nothing: its folder and its texts in the settings stay, and it can be added again; the labels of the menu are translated under "Design" → "Menu". A change takes effect with the next build of both instances. The list of posts shows the main language. The screen of a post or a page has a tab per language: a tab with a plus writes the text in that language for the first time, under the same file name, so date and slug are those of the main language there. A post that gets a new date or slug in the main language takes its other languages along. Categories and sidebar have the same tabs.

Deleting a post or a page in its list deletes it in every language. A single language of a text cannot be deleted in the editor yet; remove its file in the repository.

## Content of a site

Everything that editors change lives under `content/` of the site:

| Path | Content |
|---|---|
| `settings.yml` | title, header image, icon, menu, channels, posts per page, width of the picture on a post |
| `posts/YYYY-MM-DD-slug.md` | posts |
| `pages/slug.md` | static pages, reachable under `/slug` |
| `sidebar/NN-name.md` | boxes of the sidebar |
| `categories.yml` | which category belongs to which, and their order |

### Posts

The address of a post is `/<id>/<slug>/` unless the blog chose another pattern (see "Addresses"); the slug is the file name without the date.

| Field | Meaning |
|---|---|
| `postId` | running number, part of the address in the default pattern |
| `title`, `description` | title and short description |
| `date` | date as `"YYYY-MM-DD"` in quotation marks |
| `image` | thumbnail, with the text flowing around it |
| `categories`, `tags` | categories and tags |
| `featured`, `featuredImage` | the post appears in the slider on the home page |
| `pinned` | the post stays at the top of the list and has a coloured background |
| `draft` | the post is saved but appears nowhere on the public site: no page, no list, no search. Static pages know the field too |

The line `<!--more-->` in the text is the excerpt marker: the home page shows the post up to that point. "Read more" below the excerpt leads to that point of the post (`…/#more-12`, as in WordPress), the title to its top. A theme with a header that stays in place sets `--more-anchor-offset` to its height.

### Components in a text

The components Nuxt UI has for texts work in the Markdown of posts, pages and sidebar boxes, without any setup: steps, callouts, cards, accordions, tabs and more.

```markdown
::steps

### Create the folder

One heading per step, with its text below.

### Write

The number in front comes by itself.

::

::note
A hint in a box. Also `tip`, `warning` and `caution`.
::

::card{title="A card" icon="i-lucide-rocket"}
Text in the card.
::

::accordion

:::accordion-item{label="A question"}
The answer opens with a click.
:::

::
```

A component begins with two colons and its name and ends with two colons; one inside another has a colon more. The [documentation of Nuxt UI](https://ui.nuxt.com/docs/typography) lists them all with their options. The preview of the editor shows them as the site does. The visual editor has no buttons for them yet: a text with components opens as source.

### Addresses

A blog decides how its addresses are built, in `settings.yml`:

```yaml
permalinks:
  post: /%year%/%monthnum%/%postname%/
  categoryBase: topics
  tagBase: tag
```

- **`post`** is written as WordPress writes its permalink structure, with `%year%`, `%monthnum%`, `%day%`, `%postname%` and `%post_id%`. It has to name the post by `%postname%` or `%post_id%`; text between the parts is allowed (`/archives/%post_id%/`). `%category%` and `%author%` are not supported. Without the key the pattern is `/%post_id%/%postname%/`.
- Year, month and day come from the name of the file, not from `date` in its head, so an address does not move when a date is corrected. Renaming the file moves it.
- Where the number is part of the address it alone decides which post is shown; the rest of the address may be anything, and the page names its real address as canonical. Without the number every part has to fit.
- With `/%postname%/` posts and static pages share the form of their addresses. A page wins where both carry the name.
- **`categoryBase`** and **`tagBase`** are the words categories and tags are listed under (`category` and `tag` without the keys); they may have a slash inside (`blog/topics`) and cannot be the same.
- A value that cannot be used is reported when the site starts or builds, and the default applies.
- The settings are read while the site is put together (`modules/permalinks.ts`): a change takes effect with the next build, in development with the next start. The admin instance builds its links the same way, so it has to be built again as well (`--one-project` and `ignore-build.mjs` see to that).

Where the addresses of the posts begin with the number (`/%post_id%/%postname%/`, the default), the number alone leads to the post as well: `/123/`, and the short link of WordPress, `/?p=123` (`modules/short-addresses.ts`).

Addresses that moved are listed in `content/redirects.yml`:

```yaml
redirects:
  - from: /old/address/
    to: /2014/05/my-post/
```

A server answers `from` with a permanent redirect. The static build writes a small page for it that sends the reader on at once (`<meta http-equiv="refresh">`), which search engines treat as a redirect; a host with rules of its own (Vercel: `redirects` in `vercel.json`) can answer with a real one. An entry is ignored if either side is not a path of the site. Changing `permalinks` on a blog that is already public moves every address: list the old ones here.

Besides posts and static pages the public site has these addresses: `/page/<n>/` for the further pages of the post list, `/category/<slug>/` and `/tag/<slug>/` (or the words the blog chose) for the posts of a category or a tag (further pages under `/category/<slug>/page/<n>/` and `/tag/<slug>/page/<n>/`), and `/search?q=<term>` for the search.

Addresses end in a slash, as in the WordPress scheme: the links the site writes have that form (`shared/utils/postRoute.ts`; a menu target `/about` is linked as `/about/`), and the static build stores a page as `<address>/index.html`. With `url` in the settings (`https://example.org`) every public page names its own address under it as `<link rel="canonical">` and `og:url`, without the query; without `url` there is neither. The host should serve the form with the slash and not redirect it away (on Vercel `"trailingSlash": true` in `vercel.json`).

### Categories

A post only names its categories. `categories.yml` puts them into a tree: a list of names, each with the name of its parent, in the order they are shown (`shared/utils/categoryTree.ts`).

```yaml
categories:
  - name: Events
  - name: Reports
    parent: Events
```

- The page of a category also shows the posts of the categories below it, and the sidebar box lists the tree with these counts; categories without a post are left out there.
- Two names are the same category when their slugs are. A category posts name but the file does not stands at the top; a parent that does not exist is ignored. Without the file all categories stand next to each other.
- Tags have no tree.

The search runs in the browser and covers the whole text of posts and pages. The static build ends with [Pagefind](https://pagefind.app) (`modules/prerender.ts`): it reads the written pages and puts an index under `/pagefind/`, cut into small files, so a search loads only the few that belong to the word, however large the archive grows. Read is what is marked `data-pagefind-body`, the single view of a post and a static page; list pages are not. The box `search` of the sidebar is a button (`UContentSearchButton`) that opens a search window, as does Ctrl+K. On a narrow screen, where the sidebar follows the whole text, the button is at the top of the menu instead; nothing of the index is loaded before the first search (`usePagefind`). Until something is typed, the window lists the five newest posts of the language. What was typed is marked in title and passage. The development server has no index and the window says so.

The administration searches the same index. Opened under another address than the one in the settings, it needs the host of the public site to allow other addresses to read the folder: the header `Access-Control-Allow-Origin: *` on `/pagefind/*` (on Vercel a `headers` entry in `vercel.json`); a new blog has it. The index holds nothing that the pages do not show. The page `/search?q=…` still answers such an address and shows title, date and description.

### Sidebar

Every box is a file. `order` sets the sequence, `visible: false` hides the box, `heading` gives it a title bar.

| `kind` | Content |
|---|---|
| `content` | free-form box: the Markdown text of the file |
| `embed` | video or recording from `url`, with the text of the file below it. The player loads only after a click. |
| `channels` | icon bar of the channels from `settings.yml`, with one for the feed at the end (see [Feeds](#feeds)) |
| `search` | button that opens the search window |
| `recent` | the most recent posts |
| `categories` | categories with their post count |
| `languages` | links to the other languages of the blog, from seven on in two columns with the names in Latin script first; shows nothing in a blog with one |

## How the pages load their data

The public site is built statically: starting from the home page, the build follows every link and writes each page as an HTML file plus a `_payload.json` with the data of that page. A visitor who moves on inside the site gets only the `_payload.json` of the next page.

So every page loads only what it shows (`layers/core/app/composables/usePosts.ts`):

| Page | Data |
|---|---|
| `/`, `/page/<n>` | the posts of that page with their excerpt (the whole text only for a post without excerpt marker), and the number of all posts for the pagination |
| home page | additionally the featured posts for the slider: title, description, images |
| `/category/<slug>`, `/tag/<slug>` and their further pages | the same, for the posts of the term |
| the address of a post | that post, and title and address of the previous and the next one |
| `/search` | the search index: title, description, date, address, categories and tags of all posts, without text |
| sidebar, on every page | `recent`: title and address of five posts; `categories`: names and counts |

- **One index, reduced on the server.** While a page is built, its data handlers read a light index of all posts (no text), work out which posts the page shows, fetch only those with their text and return just that. The pure steps (order, paging, terms, neighbours, counting, searching) are plain functions in `layers/core/shared/utils`.
- **Only the search index grows with the number of posts**, and only the search page carries it. Every other page stays the same size however many posts there are; a category or a tag with many posts gets further pages instead of one long one.
- **Build time** grows with the number of pages, not with pages times posts: one page per post, per category, per tag and per ten posts (the setting "posts per page") of the list and of every category and tag. A site with about 1,400 posts, 70 categories and 3,000 tags comes to about 7,000 pages and builds in about nine minutes on a developer machine.
- **Dead links do not stop the build.** The build also follows the links in the text of the posts. One that leads to a page that does not exist (a mistyped address, an external address without `https://`) is skipped and listed at the end of the build; any other error still aborts it (`layers/core/modules/prerender.ts`).
- **Static pages are built even when nothing links to them**: every file under `content/pages` is named to the build.
- **Not built ahead means queried in the browser.** An address the build did not write, that is one that does not exist, is answered by the fallback page of the host (`404.html` or `200.html`). Its data handlers then run in the browser, and Nuxt Content downloads the database of the collection for that (`__nuxt_content/posts/sql_dump.txt`, all posts with their text) before the "not found" message appears. Pages that were built never do this.
- A theme that replaces `PostList`, `PostCard`, `PostPager`, `FeaturedSlider` or `SidebarBox` gets exactly these reduced data as props, not whole posts.

## Editor

The editor is an administration in the manner of the WordPress admin: a side menu on every screen, and one area per kind of content.

| Address | Area |
|---|---|
| `/` | Posts: table of all posts, 25 to a page. The names of the files come from the repository in one request and give the order (they begin with the date); what the table shows comes from the build for posts that have not changed since, and is read for the others on the page shown. The search is a window of its own (`AdminSearch.vue`, opened by the button above the table or the keyboard shortcut on every screen): it looks through the whole text and a hit opens the post or page for editing. What is published is searched in the index of the public site (the address `url` of the settings), which every publication rewrites; drafts have no page there and are searched in the text this instance was built with, posts added since by title and categories. Without that index (no address, the host does not allow reading it) the second way covers all posts. |
| `/post/<file name>` | one post (for example `2026-08-19-my-post`); `/post/new` starts a new one |
| `/categories` | the tree of the categories |
| `/media` | media library |
| `/pages` | Pages: table of the static pages |
| `/page/<slug>` | one page; `/page/new` starts a new one |
| `/sidebar` | the boxes of the sidebar |
| `/themes` | the themes to choose from, where there are several |
| `/themes/new` | a new theme with the help of an AI chat, see [below](#a-theme-with-the-help-of-an-ai) |
| `/themes/preview` | the blog in a theme that is not saved yet, shown in an iframe by the screen above |
| `/menu` | the main menu, with its labels in every language |
| `/settings`, `/settings/languages`, `/settings/channels` | forms for `settings.yml` |
| `/import` | the import of a WordPress blog |
| `/backup` | download of all texts, images and settings |
| `/changelog` | what every version of the software brought, up to the one that is installed (`CHANGELOG.md` of the package, in English) |
| `/preview` | the preview that the post and page screens show in an iframe |
| `/login` | sign-in |

- **Menu:** Posts (All posts, Categories), Media library, Pages, Design (Themes, Menu, Sidebar), Settings (General, Languages, Channels), Tools (Import a blog, Backup); at the bottom "View blog" (new tab) and the account, whose menu has the light or dark look, the release notes and the way out. The screens of an area show while one is in it. The menu collapses to the icons of the areas, as in WordPress, and the browser remembers that; the screens of an area then stand in a small window beside its icon, which opens by pointing at it, and by a key or a finger together with the first screen. On the screens for a post or a page it starts collapsed every time, because the two columns need the width. Below a window width of 1024 pixels it is a slide-over that the button in the header opens, with the screens of all areas.
- **Every save is a commit**, and the host rebuilds the public site after it. The editor therefore writes only on an explicit action (Save, a toggle in the post list, a confirmed deletion), never while typing or navigating.
- **View only:** without a configured repository all areas show what is in the build, and every writing action is switched off with a note saying why.

### Posts

`/` shows the posts as a table (title, categories, date), newest first; the search window looks through the whole text of the posts.

- **Star and pin:** two toggle buttons per row. The star marks a post as featured (it appears in the slider at the top of the home page), the pin keeps it at the top of the list. A click saves at once as one commit; the row shows the new state immediately and falls back if the save fails.
- **Row actions:** Edit, View (the public address in a new tab), Delete. Deleting asks first and is a commit; there is no trash.

The screen for a post has two columns:

- **On the left** are the details of the post and the text, either visually or as Markdown source. Both views share the same text. The source shows headings, links, code and the components of the blog in colour and has a search of its own that also replaces (Ctrl+F).
- **On the right** is the preview: an iframe on `/preview` that receives the current state as a message and shows it in the layout of the site, as a post page or as an entry of the list. The iframe always has the chosen width (phone 375, tablet 768, desktop 1100 pixels) and is scaled down as a whole when space is short. Only this way do the breakpoints of the theme apply as on the real device.
- The border between the columns can be dragged (minimum width 420 pixels per column); the browser remembers the split. Below a window width of 1024 pixels there is only one column with a switch.
- **In the header**, next to Save, are the star and the pin again. Here they are written with the next save. The field for the slider image is in the details and only shown while the post is featured; a featured post without one gets a note in the header but can be saved.
- The scissors in the toolbar set the excerpt marker. In the file this is `<!--more-->`.

### Pages

`/pages` lists the static pages (title, address) with Edit, View and Delete. The screen for a page is the one for a post with fewer fields: title, slug, short description and the text, with the preview rendering the page as the public site does (both use the component `PageArticle` of the core).

- The slug is the file name and the address (`/about`). Changing it on an existing page moves the file in one commit, together with the same page in the other languages. Links to the old address are not adjusted.
- A slug cannot be one of the first path segments the site uses itself (`admin`, `search`, `category`, `tag`, `page`, `auth`, `api`; also `new`, which the editor needs for `/page/new`), and not the slug of another page.

### Versions

Below the details of a post or page, "Versions" unfolds its history, the newest first: every save is a commit, so the repository has every state, and nothing is stored on top of that. The list is read when it is unfolded, twenty versions at a time and the next ones while scrolling, and follows the file through a new date or slug. It shows when and what, not who.

- A click opens a version in place of the preview. **Changes** compares it with the one before: words that went are struck through, words that came underlined, long passages without a change are folded, and changed details are listed above the text. **Preview** shows the post as it was.
- **Restore** puts the text and details of the version into the editor. Nothing is written until Save, which makes it a further version, so the way back stays open. Number, date, address, draft, star and pin stay as they are today: they say where a post stands and whether it is online, and another date would break links.
- The comparison (`shared/utils/textDiff.ts`) splits words by the rules of each script (`Intl.Segmenter`), so it works without spaces as well. Where it would take too long, a passage is shown as a whole, before and after.

### Drafts

A new post or page is a draft until “Publish” is chosen; “Save draft” keeps it one. What is online has “Update” instead, and next to it the way back to a draft. A draft is a file in the repository like any other, with `draft: true`; the lists of the administration mark it. The public site leaves it out where it reads its index of posts, so no list, neighbour link, sidebar box or search knows it, and its address answers with 404. Nor is its text in the data of the build: the public site keeps of a draft only what places it (file, number, date), without title, description, text, pictures, categories and tags. The administration is built with everything, and hands the data of its build only to someone signed in.

### Who may publish

On its free plan, Vercel builds a private repository only for commits whose author is the owner of the project. So that nobody wonders why a post does not appear, the administration knows this limit: it applies on Vercel, to a private repository that belongs to an account and not to an organization, and nowhere else is any of this shown.

- **Only the owner** (the default): the others save drafts, and “Publish” is greyed out for them with a note. What they change on texts that are already online waits as well. The list of posts shows the owner what waits; “Publish” there writes the time into the file named below, a commit of the owner with which Vercel builds everything saved so far. Any other commit of the owner does the same. Drafts stay drafts.
- **Everyone who writes here:** the server names the owner as the author of every commit and the account that really saved as the committer. Commits made by other means, for example at GitHub, are not covered.

The choice is under “Settings” → “Publishing” and in the file `publishing.json` next to the folder of the content. Only the owner of the repository can change it in the administration. It is no protection against people with write access, who can change the file at GitHub or through the interface of Git.

A paid plan of Vercel does not have this limit, but the administration cannot see the plan: there, set `NUXT_EDITOR_ON_VERCEL` to `false`, and everything about it disappears.

### Categories

`/categories` shows the categories as a tree with the number of posts. A category moves, with everything below it, by dragging it onto another one (the middle of a row puts it below that category, the upper and lower edge next to it) or with the four buttons of its row: up, down, one level up, below the category above. Every move is announced to screen readers, and the level of a row is also said in words. The tree is written as one commit that changes only `categories.yml`.

A new category is added at the top level. A category leaves the tree only while no post carries it; the ones below it move up. Renaming a category or a tag across all posts is not part of this screen yet.

### Sidebar boxes

`/sidebar` follows the widgets screen of WordPress. On one side are the available kinds of boxes, each with "Add"; on the other the sidebar with its boxes in order, as cards. On narrow screens the two stack, the sidebar first.

- **Adding:** "Add" puts a new box of that kind at the end and opens it. It becomes a file with its first Save, named with the next free number and the heading, or the kind for a box without one (`09-notice.md`, `10-search.md`).
- **Editing:** a card opens in place, one at a time, and shows only the fields of its kind: the heading and "Visible" for all, the address for `embed`, the text for `content` and `embed`. "Save" writes this one file as one commit, "Delete" removes it after a confirmation, "Done" closes the card and keeps what was typed.
- **Order:** drag a card by its handle, or move it with the arrow buttons. The new order is collected and marked as unsaved; "Save order" writes the `order` field of all files whose place changed as one commit (Git data API: blobs, tree, commit, then the branch moves forward). The file names keep their numbers; `order` decides.

### Settings

Four screens are forms for `content/settings.yml`; each reads the file when it opens and changes only its own part. `/settings` has the title, address of the site, tagline, header image, icon and the picture for sharing (all from the media library), posts per page, the width of the picture on a post and the footer, `/settings/languages` the languages of the blog and its texts in each, `/menu` the main menu (rows of label and target; the labels of the other languages move along with their row) and `/settings/channels` the channels (rows of label, icon and target; the icon field shows the icon for the Iconify name typed) and a switch for the icon of the feed. Rows can be added, removed and moved.

The icon is what the browser shows in the tab and in bookmarks (`siteIconLinks` in `shared/utils/media.ts`); it applies to the site and to the editor. A square SVG works best. A PNG is offered as the icon for a home screen too, but has to be uploaded with “Do not convert the full-size image to AVIF” switched on, otherwise it becomes an AVIF, which Safari does not show as an icon.

- Saving writes the file as one commit. Keys the form does not know stay in the file, and so do comments and the layout of everything that has not changed (`shared/utils/settingsFile.ts`).
- The form applies the rules of the `settings` collection (title and every field of a row required, posts per page a number) and on top of them wants a whole number from 1, an icon name of the form `i-<set>-<name>` and, if given, an address of the site of the form `https://example.org` without a path.

### Accessibility

The administration aims at WCAG 2.1 AA. Nuxt UI brings focus handling and ARIA for its components; on top of that every icon button has a name that says what it acts on, the star and the pin expose their state, tables have a caption, form errors are tied to their fields, moves in the sidebar and in the settings rows have buttons besides dragging and are announced (`useAnnouncer` of Nuxt), and after a deletion the focus goes to the neighbouring row. The texts Nuxt UI brings itself follow the language of the editor.

When an image from the media library goes into a text, the editor asks for its description (the alt text); it may stay empty for an image that is pure decoration.

The public pages start with a "Skip to content" link, the slider of featured posts has a pause button and does not move on its own for people who asked their system for less motion, and the colours of the default theme keep a contrast of 4.5:1 for text. A theme of its own is responsible for its own colours.

None of this has been tested with a screen reader yet.

### Two instances

A blog consists of two parts, which are built separately:

| | Public site | Admin instance |
|---|---|---|
| Built by | `plainpress generate` | `plainpress build --admin` (sets `BLOG_ADMIN=1`) |
| Kind | static files | Nuxt with a server (as a function at the host) |
| Contains | blog | editor, media library, sign-in; plus the blog for viewing |
| Address | the domain of the blog | `/admin/` of the same domain, linked nowhere |

`plainpress build --one-project`, the `build` script of a new blog, builds both and puts them into one folder for Vercel (`.vercel/output`, `scripts/one-project.mjs`): the public site as plain files, the administration as a function that answers under `/admin/` only. The administration is kept in the build cache and built again if anything but the texts and images of the blog changes: the software, the theme, components under `app/`, the configuration or the settings. The repository of the blog is taken from Vercel, and the session secret is made up once and kept in the same cache, unless `NUXT_EDITOR_REPOSITORY` and `NUXT_APP_SECRET` are set. If no repository is known, the build at Vercel stops; built elsewhere, the administration stays closed. It would otherwise show every draft to anyone, under the address of the blog. Every build of the project can read a secret kept in the cache, previews included: with a public repository set `NUXT_APP_SECRET` as a variable, for production only.

The admin instance is the editor and nothing else: it has no pages of the blog, so its build takes minutes even for a large site. Its screens start at the root of its address (`/` is the list of posts); the links "View" lead to the public site, whose address the settings name. The addresses under `/admin`, where the screens used to be, lead on to the new ones. At a host that has its own output format (Vercel), Nuxt writes the admin instance in that format; the public site is plain static files everywhere.

The admin instance does not tell a visitor where the blog is kept: the sign-in page does not name the repository, and the editor in the browser does not know it. It asks the server under an alias (`~/~`), and the server puts the repository in (`server/api/github/[...path].ts`); before a sign-in the browser learns only whether a repository is configured (`/api/editor`).

The public site contains no editor code and no reference to the admin instance. Under one address, a script that someone managed to inject into a blog page could act with the session of an editor who is signed in; the texts of a blog come only from those who may write to its repository. A blog that embeds scripts of others and wants to rule this out keeps the administration at an address of its own (see “Two projects” below). The admin instance sends `X-Robots-Tag: noindex, nofollow` with every response.

Saving in the editor is a commit; the host then rebuilds the public site.

**Open windows outlive an update.** Blogs update themselves at any hour, and an administration that is open in a browser then talks to a newer server. So a route under `layers/editor/server/` never changes its address, its input or its answer in a way the previous version cannot deal with. A route that is to go is announced first: it is marked `@deprecated` with the version, the administration stops calling it, and it keeps working. It is removed in the version after the next at the earliest. New fields may be added at any time.

### Sign-in and saving through GitHub

**Set up by the administration.** An administration at Vercel that has no App yet creates one with whoever opens it first: through the manifest of GitHub, in the account the repository belongs to, with the rights it needs. After the first sign-in it writes client ID, name, client secret and its own address into `github-app.json` in the root of the blog, together with the workflow for updates if that is missing, as one commit (`server/utils/githubApp.ts`). It asks for a private repository first and stores nothing before. The private key GitHub hands out is thrown away. `.gitattributes` marks the file as `export-ignore`, so that archives of the repository, the backup among them, come without it. If the repository is made public later, the sign-in warns of it. Under an address the file does not name, the sign-in page leads to the settings of the App, where the new callback URL belongs. The App is a public one: a private App can be authorized by its owner only, so nobody invited to the repository could sign in. Apps created with 0.9.0 were private; the owner changes that at GitHub in the settings of the App, under "Danger zone" → "Make public". Repositories of an organization are not covered: there the App is created by hand.

Sign-in runs through that GitHub App or one created by hand; the sign-in page is `/login`. There are two ways, and what is known of the App decides which one is used:

- **By code** (the device flow of GitHub), with a client ID and no client secret: the administration shows a short code, the user enters it at GitHub, and the server asks GitHub until that happened. Nothing secret has to be stored and no callback address registered. If the App does not reach the repository yet, the administration leads to the page where it is installed. What this way cannot prevent: whoever talks an editor into entering a code they asked for themselves is signed in with that editor's rights. The sign-in page and the setup guide warn of it; a client secret, that is the other way, rules it out. Tested with GitHub and Vercel; the renewal of the sign-in after eight hours so far against a mock only.
- **Over GitHub and back**, with a client secret as well (`nuxt-auth-utils`): the App needs the callback URL of the administration.

The server puts the token into an encrypted session cookie that scripts in the browser cannot read. The editor does not talk to GitHub itself but to the proxy `/api/github` of its own server, which attaches the token.

- **Who gets in:** whoever can write to the configured repository; the server checks this at sign-in. `NUXT_EDITOR_ALLOWED_USERS` additionally restricts access to individual GitHub accounts.
- **The proxy** allows only the configured repository, `/user` and `/graphql`. It accepts writing requests only from its own address.
- **Token expiry:** tokens of a GitHub App are valid for eight hours; the server renews them on its own. If that fails, the session ends and the editor asks for a new sign-in.
- **Reading:** with a repository configured, the editor reads posts, pages, sidebar boxes and settings from GitHub, not from the build. The build lags one deploy behind every save. Only the lists, and the fields that offer the categories and tags there are, take title, date, categories and tags of a post from the build, as long as GitHub names the same checksum for its file (`modules/post-index.ts`); that keeps them quick in a blog with a thousand posts. New posts do not rebuild the administration: after a large import the lists read them from GitHub until the next new version or changed setting.
- **Writing:** the front matter of a file is preserved as far as it has not changed, including fields the editor does not know (`shared/utils/contentFile.ts`, used for posts, pages and sidebar boxes). If the date or the slug of a post changes, or the slug of a page, the file name changes: the new file is created and the old one removed in one commit.
- **Backup:** the settings hand out the whole blog as a ZIP file. GitHub packs it; the server only passes on its address, valid for a few minutes (`server/api/backup.post.ts`).
- **Until it is online:** the host reports every build to GitHub as the status of its commit. The administration follows the commits it writes (`PublishStatus.vue`) and says when a change is online or its build failed, in a dialog after a change of the look or an update of the software, otherwise in a small display at the bottom right (`PublishProgress.vue`). Whoever closes the dialog while a build runs finds it there as well, and a click on it opens the dialog again. It shows the time since saving and how long the last build took, which GitHub knows from the same statuses; closed by its X it stays away for that build, unless the build fails. The App needs the right "Commit statuses: Read-only" for it; an App without it goes on working, and only the display is missing.
- **Two people at the same post or page:** the second one to open it is told who is editing it, and can look or take over (`useEditingLock.ts`). Whoever was there before then cannot save any more and keeps the unsaved rest as a copy in the browser. Every open editor reports to the server every 30 seconds; a claim nobody has renewed for 90 seconds lapses. The server keeps this in its memory only (`server/api/editing.post.ts`, rules in `shared/utils/editingLock.ts`): after a restart, or where a host runs several instances, two people can write at the same time until their reports meet, and the older claim wins. So this is a courtesy; what protects the text is the next point.
- **Conflict:** if the file was changed elsewhere since it was loaded, GitHub rejects the save, and nothing is overwritten. For a post or a page the editor then joins both versions (`shared/utils/mergeDrafts.ts`): what only one side changed is taken over, compared paragraph by paragraph and, where both changed the same one, sentence by sentence. For the places both changed it asks which version stays, or both. The outcome stands in the editor and is not saved until somebody does so. Whether a post is a draft always goes by the saved version. A file somebody renamed is followed to its new name; one that was deleted stays in the editor as a draft that was never saved. Elsewhere the editor only reports the conflict. For the order of the sidebar boxes every file is compared with the version that was loaded before the commit is built, and the branch only moves forward.
- Ctrl+S saves on the screens for a post, a page and the settings. Unsaved changes are marked in the header, and the editor asks before you leave them, except where somebody else has taken over: the unsaved rest is kept as a copy then.
- While a post or a page has unsaved changes, the editor keeps a copy of the draft in the storage of the browser. If the browser crashes or the tab is closed, the same post offers that copy the next time it is opened: "Restore" takes it over, joined with what was saved since and with what is on the screen, "Discard" removes it. If somebody renamed the post meanwhile, the copy goes along; if they deleted it, the next new post offers the copy (`useStrayCopies.ts`). Two windows of one browser keep a copy each. A copy never leaves the browser and is removed with the next save; one of another window stays until it is restored or discarded.


| Environment variable | Meaning |
|---|---|
| `BLOG_ADMIN` | `1` builds the admin instance. Without it the public site is built. |
| `NUXT_EDITOR_REPOSITORY` | `owner/name`. Not needed with `--one-project` at Vercel, which tells it. Empty: an administration built on its own shows the posts from the build and does not save (view only, without sign-in); one built with `--one-project` stays closed. Known to the server only, see below. `NUXT_PUBLIC_EDITOR_REPOSITORY`, its earlier name, is still read. |
| `NUXT_PUBLIC_EDITOR_BRANCH` | Branch that is saved to. Default `main`. |
| `NUXT_PUBLIC_EDITOR_CONTENT_PATH` | Content folder in the repository of the blog. Default `content`. |
| `NUXT_PUBLIC_EDITOR_PUBLIC_PATH` | Folder of the served files in the repository of the blog. Default `public`. The media library stores images below it. |
| `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID of the GitHub App. |
| `NUXT_EDITOR_APP_NAME` | Name of the GitHub App in its address `github.com/apps/<name>`. With it the sign-in by code can lead to the page where the App is installed. |
| `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | Optional: client secret of the GitHub App. With it the sign-in goes over GitHub and back instead of by code. |
| `NUXT_APP_SECRET` | Key the server signs its own data with and seals the session cookie with, at least 32 random characters. Generated in development and by `--one-project`; an administration built on its own needs it, or every request fails. |
| `NUXT_EDITOR_ALLOWED_USERS` | Optional: allowed GitHub accounts, separated by commas. |

The defaults are in `layers/editor/nuxt.config.ts`; a site overrides paths in its own `nuxt.config.ts`. Locally the variables belong in the `.env` of the site, for example `sites/demo/.env` (not in the repository).

**Creating the GitHub App** (once, in the account that owns the repository of the blog):

1. "Settings" → "Developer settings" → "GitHub Apps" → "New GitHub App".
2. Leave "Callback URL" empty and switch on "Enable Device Flow".
3. Switch off "Webhook".
4. "Repository permissions" → "Contents": "Read and write", "Commit statuses": "Read-only". Nothing else.
5. "Where can this GitHub App be installed?": "Any account". With "Only on this account" nobody but the owner can sign in. Who gets in is still decided by the write access to the repository.
6. Create the app, note the client ID and the name in its address.
7. "Install App": install it only for the repository of the blog.

For the sign-in over GitHub and back, enter `https://<address of the administration>/auth/github` as "Callback URL" instead (for development additionally `http://localhost:3200/auth/github`) and generate a client secret.

**Two projects.** Blogs set up earlier consist of two projects at the host from the same repository: the public site (`plainpress generate`, output `.output/public`) and the administration (`plainpress build --admin`) with a repository, a session secret, a client ID and a client secret in its variables. They go on working, updates included, and it is also the way for a host other than Vercel. There too the administration can be reached under the address of the blog, for example `https://example.org/admin/`:

1. Build the admin instance with `NUXT_APP_BASE_URL=/admin/` (an environment variable of its project). All its pages, files and the sign-in then live under `/admin/`.
2. Let the public site pass that path on. At Vercel, in the `vercel.json` of the blog: `"rewrites": [{ "source": "/admin/:path*", "destination": "https://<address of the admin instance>/admin/:path*" }]`.
3. "Callback URL" of the GitHub App: `https://example.org/admin/auth/github`.
4. Tell the admin instance that address as well: `NUXT_OAUTH_GITHUB_REDIRECT_URL=https://example.org/admin/auth/github` in its project. Behind the rewrite it sees its own host, would name that one to GitHub as the way back, and GitHub refuses an address the app does not know. The same variable tells the instance under which host it is opened: it accepts saving from that host and from its own, and from no other.

At Vercel a rule with `:path*` does not catch `/admin/` with its trailing slash; use three rules, for `/admin`, `/admin/` and `/admin/:path+`.

A page `admin` of the blog would be hidden by that; the editor refuses the name anyway.

Not built yet: a trash for deleted posts and pages.

**New version of the software:** the administration notices it (`useSoftwareUpdate`). Its build notes the name and version of the package it used, and the browser of a signed-in editor asks the npm registry for the newest published version, at most every half hour. If that one is newer, a notice names it, offers a button, and shows on request what the versions in between brought: a dialog fetches the [release notes](CHANGELOG.md) from the repository of the software when it opens (`SoftwareNews.vue`). The version that runs stands beside the logo. The button raises the version in the `package.json` of the blog, a commit like any other save, and the host then builds the public site and the administration with it. The lockfile of the blog is not touched by that commit: `npm install` at the host follows the `package.json`, and the next `npm install` on your own machine brings the lockfile along. A checkout of the software under development has nothing to compare and shows no notice. So far untested against a real host and a published package.

Taken over from the wiki project are the list rule (`tiptap-extensions/orderedList.ts`: only digits open a numbered list, otherwise an abbreviation such as "e.g." at the start of a paragraph would become a list) and the link dialog.

### Images and audio in a text

`![description](address)` is rendered by `components/ContentMedia.vue` (`utils/contentComponents.ts` hands it to every `ContentRenderer`, on the site and in the preview of the editor).

On a post and on a page a click on an image opens it in full size in a layer over the page (`components/ImageViewer.vue`, loaded with the first click); Escape, the button or another click closes it. With several images in the text, the layer is a slideshow: buttons, arrow keys and swiping lead from one to the next, the picture of the post first. The image stays a link to its file, which is what works without JavaScript and for "open in a new tab". An image the text itself made a link keeps that link. In a list the picture of a post leads to the post.

- **Audio:** an address that ends in an audio format (`.mp3`, also `.ogg`, `.m4a`, `.wav`) becomes the player of the browser, with the description as its title and a link to download the file. Markdown has no notation of its own for audio; this one stays valid Markdown.
- **Smaller versions:** while the Markdown files are read, `modules/media-steps.ts` looks in `public/` for the narrower versions of every image (see the media library below) and writes them into the page as `srcset` and `sizes`, with `width` and `height` of the full image. The browser then loads the narrowest file that is enough. Nothing is loaded in the browser for this, and no image is computed during the build.
- **Pictures for sharing:** a link shared in a messenger or a social network is shown with a picture, and the services that fetch it read far fewer formats than browsers. `modules/share-images.ts` therefore writes a JPEG of at most 1200 pixels for every post with an image into the built site (`/share/<post number>.jpg`), and one for everything else (`/share/site.jpg`): from the picture the settings name for sharing (`shareImage`, best 1200 × 630 and shown large), else from the header image, else from the icon. Only raster images count; an SVG is skipped, so a blog whose pictures are all SVG needs `shareImage` to be shown with a picture at all. The pages name them as `og:image`, together with `og:title`, `og:description` and `og:site_name`. The pictures need the address of the site from the settings: without it, or with the address of another site, no service finds them. They are not part of the repository. `shareImages: { enabled: false }` in the `nuxt.config.ts` of a site switches them off.
- **Full image:** such an image links to its full version, unless it already stands inside a link. If the full version is an original kept in its own format (wider than the largest step), the page shows the largest step and only the link leads to the original.
- **Thumbnail:** the thumbnail of a post uses its narrowest version (`imageThumb`, filled while reading, not written by hand), or one that fits where the theme shows it larger (`blog.postImageSizes`).
- **Layout:** `sizes` tells the browser how wide an image is shown, and that depends on the theme: an image in a text is as wide as the text column, one in a sidebar box as wide as the sidebar. A theme with other widths sets them in its `nuxt.config.ts`: `mediaSteps: { column: '46rem', sidebar: '16rem', thumb: '9rem', breakpoint: '48rem' }`. With wrong values the browser loads wider files than it shows.
- **Size:** every image of the site gets `width` and `height`, also one without narrower versions, the thumbnail and the header image (`headerImageWidth`, `imageWidth` and so on, filled while reading). The page keeps the room free and does not jump while images load.
- **Images in the editor:** an image is an inline node there, as in Markdown, and a lone image stays inside its paragraph (`tiptap-extensions/paragraph.ts`). As a block, which is what the editor's image is out of the box, an image inside a line of text makes the paragraph invalid: the image vanishes at the next keystroke and undo does not bring it back.
- **Place and width:** `![description](address){width=300 align=left}` shows an image no wider than 300 pixels, with the text flowing around it. `align` is `left`, `center` or `right`; each of the two also stands alone, and an image the text flows around is 300 pixels wide if nothing else is said. Where hardly any room is left beside it, as on a phone, the text goes below the image. In the visual editor the toolbar shows both while an image is selected. The rule is in `shared/utils/imagePlace.ts` and serves the site, the preview and the editor.
- **Caption:** `{caption="Photo: Ann Example"}` puts a line below the image. It is as wide as the image, moves with it when text flows around, and is shown in the enlarged view as well. In a feed it stands below the image in small print. Quotation marks and braces in it are written as `&quot;`, `&#123;` and `&#125;`; the visual editor does that by itself.
- **Below a list:** the numbers of its pages between “Previous” and “Next”; on a small screen “3 / 12” stands in their place. With `pagination: more` in `settings.yml` (**Settings › General**) there is one button instead that adds the next posts to the list. It stays a link to the next page, so every page is built and found as before, and the way back from a post leads to the same place in the unfolded list.
- **Picture of a post:** its width on the post itself is up to the theme, unless `postImageWidth` in `settings.yml` names one in pixels; the text then flows around it. `postImageWidth: 0` leaves the picture out there. Lists of posts are not affected.
- **Linked images:** `[![alt](image)](address)` keeps its link in the visual editor; select the image to change it with the link button.
- **Tables:** the table button inserts one, and inside a table it opens the menu for rows and columns (`tiptap-extensions/table.ts`). A cell is one line in Markdown, so Enter makes a line break in it, and a cell cannot span several columns. `layers/core` gives tables space and lines; a theme may say more under `.prose-body`.
- **Texts the visual editor cannot hold:** HTML, components, footnotes and task lists have no place in it and would be deleted with the first change. Before anyone can type, the text is therefore written once by the editor, and both versions are read with the parser of the site and compared (`shared/utils/textLoss.ts`). If anything is missing, the text opens as source, with a notice.
- **First image:** the first image of the first post on a page is loaded at once and before the others (`fetchpriority="high"`); all other images load when they come near the screen.
- **Scripts start late:** a page of the static build is complete without its scripts. `server/plugins/late-scripts.ts` takes the script of the app out of the written HTML and starts it when the page has loaded and the browser is idle, or at the first touch, key or click. Until then links work the plain way; a click on the search in that first moment only starts the scripts. Pages rendered on request (development server, administration) are left alone. The plugin rewrites what Nuxt writes into the page (`<script type="module" src>` and the preload of the page data): after a larger update of Nuxt, check that a built page still contains the loader instead of the script tag. The script files are also not announced as preloads (`build:manifest` in `layers/core/nuxt.config.ts`).
- The preview of the editor parses the text in the browser and shows the full images.

### Media library

`/media` shows all images of the site, that is everything under `publicPath`, as a masonry grid: most recent months first, with search and a month filter. There are no albums. The same library opens as a picker dialog from the image button of the editor and next to the fields for the thumbnail and the slider image.

- **Looking at an image:** a double click on a tile, or a click on the one that is selected, shows the image in full size in a layer (`components/MediaViewer.vue`). The arrow keys and the arrows at the edges go on to its neighbours in the order of the grid, without going round; Escape or a click beside it closes the layer. In the picker dialog a double click takes the image over.
- **Uploading:** through the button or by dropping files. Every image is a commit and ends up under `uploads/<year>/<month>/`; the file name is derived from the original (lower case, hyphens), with `-2` on a clash.
- **AVIF by default:** JPEG, PNG and WebP are converted to AVIF in the browser, at their own size (`app/utils/imagePrepare.ts`, encoder `@jsquash/avif` as WebAssembly, loaded only on the first upload). SVG, GIF and AVIF stay as they are. An image may have up to 10 MB after conversion.
- **Keeping the original:** the upload has an option “Do not convert the full-size image to AVIF”, switched off by default. Switched on, the file itself is stored exactly as it is: for print templates, maps and other files meant to be downloaded in their own format, and for an icon that has to stay a PNG.
- **Smaller versions:** files named `<name>.480.avif`, `<name>.960.avif` or `<name>.1600.avif` are narrower versions of the image next to them (`isMediaStep` in `shared/utils/mediaFile.ts`). The media library does not list them, uses the narrowest as the picture of the tile and deletes them together with their image. The upload creates one for each of these widths the image is wider than, in the same commit as the image, also when the original is kept.
- **Other files:** besides images the media library takes PDF, MP3 and key files (`.asc`), told by their extension, unchanged and up to 10 MB (audio 20 MB). They appear as tiles with a symbol and their name; a filter shows all entries, only images or only files. A field that needs an image (thumbnail, header image) offers images only.
- **Into a text:** an image is inserted with its description, a PDF or key file as a link with its name, an MP3 as a player.
- **Visible at once:** the site serves a new image only after the next build. Until then the media library, the editor and the preview fetch it from the repository (`useMediaFallback`, `tiptap-extensions/mediaImage.ts`).
- **Deleting:** before that, the usage check shows in which Markdown and YAML files of the content folder the address of the image appears.
- **Cleaning up:** “Find unused” lists up to 25 files under `uploads/` that no Markdown or YAML file of the content folder refers to, neither by their own address nor by that of a smaller version (`shared/utils/mediaUsage.ts`). All are ticked; what should stay is unticked, and the rest is removed in a single commit together with its smaller versions. Right before removing, the texts are read once more, and what is used by now stays. The next batch follows, without the files that were kept. Files outside `uploads/` are never offered: they can belong to the theme.
- Without a configured repository the media library shows only a notice.

The grid (`components/MasonryGrid.vue`) puts every entry into the column that is currently the shortest. GitHub's file tree does not know the aspect ratios; the media library reads them from the loaded images and then redistributes.

## Feeds

The build writes a feed (RSS 2.0) with the full text of the 20 newest posts: `/feed.xml`, and one per language in a blog with several (`/de/feed.xml`). Every page names the feed of its language in its head, which is where feed readers look for it. Like the pages, a feed names no authors.

- An icon that leads to the feed stands behind the channels of the site, wherever the theme shows them, unless one of the channels leads to it already. The blog can hide it under **Settings › Channels**, or with `feedIcon: false` in `settings.yml`; the feed exists either way, and its address is fixed.
- A feed needs full addresses: `url` in the settings, or the address Vercel gives the project. Without either there is none.
- In a blog in one project at Vercel, the addresses WordPress has for its feeds (`/feed/`) lead to the new one, so that a blog that moved here keeps its subscribers.
- A file of the same name in `public/` takes the place of the feed.

The text comes from the tree Nuxt Content keeps of a post (`shared/utils/feed.ts`): addresses become full ones, recordings stay playable, a player of another site becomes a link, and scripts and styles are left out.

## Sitemap

The build lists the pages of the site for search engines in `/sitemap.xml`: the home pages, all posts, pages, categories and tags, in every language (`modules/sitemap.ts`). `/robots.txt` allows everything and says where the sitemap is. Drafts, redirects, further pages of a list, short addresses, the search and whatever lies under `/admin/` are not in it.

- Like a feed, both need the address of the site: `url` in the settings, or the address Vercel gives the project. Without either there are none.
- A file of the same name in `public/` takes the place of the one from the build.
- No entry has a date of its last change: the software only knows when a post was published.

## Markdown for AI agents

A program that reads a page on behalf of someone needs the text and none of what a page has around it. The build therefore writes every post and every page a second time as Markdown (`modules/markdown-pages.ts`): `/12/my-post/` is also `/12/my-post.md`, with title, description, date, address, categories and tags in its head. `/index.md` (`/de.md` for another language) lists all pages and posts of the language.

- In a blog in one project at Vercel, a page answers under its own address with the Markdown if the request asks for it (`Accept: text/markdown`), as Claude Code and other agents do. No function runs for that: it is a rule in front of the plain files (`scripts/one-project.mjs`). Categories, tags and the search have no Markdown and answer with the page.
- Everywhere else, the page names the file in its head (`<link rel="alternate" type="text/markdown">`).
- Comments of the authors (`<!-- … -->`) are left out, as on the site, and drafts have no file. What stands in the YAML head of a component stays as it is written, notes behind a `#` included.
- In one project at Vercel, search engines are told not to list the files, so that no text is found twice. Another host needs `X-Robots-Tag: noindex` for `*.md`.

## What a page loads from elsewhere

Nothing, by itself: nobody who reads a blog is reported to a third party.

- **Fonts** are fetched once while the site is built and served by the site itself under `/_fonts`. No page links to the service they come from.
- **Icons** come from the collections installed with the software (Lucide and Simple Icons) and are part of the site. An icon of another collection stays empty instead of being fetched from the service of Iconify. To use one, install its package (`@iconify-json/<collection>`) in the blog.
- **Videos and audio** of other services are loaded only after a click on their placeholder.

What a blog embeds on its own, an image with a foreign address in a post or in the sidebar, is loaded from there: that is the decision of the blog.

## Themes

The software ships six looks, each a folder under `themes/`:

| Name | Look |
|---|---|
| `twenty-twelve` | after the WordPress theme Twenty Twelve: a white sheet, the name of the site above a plain menu, the header image below it |
| `twenty-twenty-four` | after the WordPress theme Twenty Twenty-Four: an off-white page without a frame, the name of the site and the menu in one bar, headings in a serif, hairlines instead of boxes. The icon of the site stands beside its name (`SiteTitle.vue`, which a blog replaces by a file of the same name under `app/components` to show a word mark), and the channels of the settings are icons at the end of the bar. |
| `graphene` | after the WordPress theme Graphene: a striped page, a dark menu bar, posts and sidebar boxes as cards |
| `hiero` | after the WordPress theme Hiero: a dark band with the name of the site, large condensed headings in capitals |
| `mh-magazine` | after the WordPress theme MH Magazine in its dark colours: light text on a dark page, a menu in red capitals, posts with their picture beside the text |
| `baskerville` | after the WordPress theme Baskerville 2: the name of the site on the header image, a dark menu bar, posts as white tiles in up to three columns, the boxes of the sidebar in a dark band at the end of the page. The headings are set in Vollkorn, the text in Libre Baskerville. |

**Choosing one.** `theme:` in `content/settings.yml` names the theme the blog is built with. The administration has a screen “Themes” that shows them with a picture each; saving the choice is a commit like any other, and the public site shows the new look once it has been built again. Without an entry the blog is built with its own theme (`layers({ theme: './theme' })`), or with `twenty-twenty-four` where it has none.

**More themes of your own.** A blog keeps them in the folder `themes/`, one folder each (`themes/winter`, `themes/classic`); they appear in the choice beside those of the software. A theme of the blog wins over one of the software with the same name. `layers({ themes: './looks' })` names another folder.

**The picture.** A file `screenshot.webp` (or `.avif`, `.png`, `.jpg`) in the folder of a theme, best 800 × 600. The administration finds the themes and their pictures while it is built, so a new theme shows in the choice after the next build of the administration; `--one-project` and `ignore-build.mjs` see to that. One made with the assistant shows at once.

The pictures of the themes that ship with the software show each of them with the same small blog. Its photos come from [StockSnap](https://stocksnap.io) under CC0, by Bernard Spragg, Ian Schneider, Thomas Tucker and Freestocks.org.

**Trying a look.** `PLAINPRESS_THEME=graphene npm run dev` builds with that theme whatever the settings say, without a commit.

## A theme with the help of an AI

“New theme” on the screen “Themes” leads to a look of one's own without a line of code: an AI chat such as ChatGPT, Claude or Gemini rebuilds the look of a WordPress theme. The software has no connection to any AI and needs no key; the user carries the messages by copy and paste.

1. **Find a theme.** The search goes through the free themes of the directory of WordPress. A theme that is not there is named by hand.
2. **Ask the AI.** The prompt explains the format, brings the stylesheet of the theme and a complete example; the picture of the theme is copied with a second button.
3. **Paste the answer.** It is checked at once: is it complete, do all classes exist, can everything be read, does nothing readers need disappear? What is wrong can be copied as an answer to the AI.
4. **Preview.** The blog itself in the new look: home page, post and page, wide and narrow. What does not fit yet goes back to the AI as a message, together with what the browser measured. Every version stays at hand.
5. **Save**, and on request use it right away. That is one commit.

What is saved is data, not code: `themes/<name>/theme.json`, with a picture beside it. The build makes the theme from it (`theme-build.mjs`, into `.data/themes/`). Only what `theme-format.mjs` lists gets into it: values, classes and rules for the elements of a text, no addresses and no scripts. A file the build cannot use is named in its log, and the blog keeps its usual look.

The administration asks the directory of WordPress, its image service and Google Fonts through its own server (`server/api/themes/`), so the browser contacts none of them. The preview makes the stylesheet with Tailwind in the browser.

A theme made this way can be turned into one to write by hand: copy the folder of the same name from `.data/themes/` over it after a build, delete `theme.json`, and adjust the first `@source` line.

## A theme with a coding agent

Whoever works on the repository of a blog with a coding agent such as [Claude Code](https://claude.com/claude-code) or [Codex](https://developers.openai.com/codex) can say “make my blog look like the WordPress theme Twenty Sixteen”. A skill (`skills/port-wordpress-theme/`) then leads it through the work: look at the original and measure it, start from the closest theme of the software, build, compare the two in the browser and by numbers, and check contrast, keyboard and narrow screens at the end. The result is a theme written by hand, as described in the next section, with components of its own where classes are not enough.

The skill is part of the package and always fits the installed version. The blog holds only a small file that points there, in `.claude/skills/` for Claude Code and in `.agents/skills/` for Codex. A new blog has both; an older one gets them with `npx plainpress skills`.

## Creating a theme

A theme is a Nuxt layer of its own with two files. It can live in this software under `themes/` or in the repository of a blog.

### The stylesheet: values

`app/assets/css/main.css` names the values the classes refer to:

- Colours: `page`, `canvas`, `surface`, `surface-pinned`, `frame`, `line`, `ink`, `muted`, `link`, `bar`, `bar-ink`
- Fonts: `font-body`, `font-heading`
- Sizes: `text-title`, `text-body`, `text-meta`, `max-w-frame`, `w-thumb`
- Shadows: `shadow-frame`, `shadow-box`
- Utility classes for backgrounds (may be empty): `bg-pattern-page`, `bg-pattern-canvas`, `bg-bar-gradient`
- Text formatting under `.prose-body` and `.prose-compact`

### `app.config.ts`: the look of every part

The public pages are put together from components of Nuxt UI: `UHeader` with `UNavigationMenu`, `UPage`, `UBlogPost`, `UPageCard`, `UFooter`, `UCarousel`, `UButton`, `UModal`. The core gives them no look. A theme names the classes of each of their parts under `blog.ui` in `app/app.config.ts`:

| Key | Part | Component |
|---|---|---|
| `layout` | the page as a whole and the frame around header, text and footer | |
| `header` | the bar with the menu and, for a theme that has it there, the name of the site | `UHeader` |
| `banner`, `bannerImage`, `bannerTitle`, `bannerTagline` | above the bar: the header image, or the name of the site with its tagline where there is no image. The tagline shows only in a theme that gives it classes. |  |
| `bannerIcon`, `bannerBackdrop`, `headerImage`, `headerChannels` | parts that show only in a theme that gives them classes: the icon beside the name in the bar, the header image behind name and tagline, the header image below the bar (the name then stays above it), the channels at the end of the bar |  |
| `menu` | the entries of the menu, in the bar and in the panel of a narrow screen | `UNavigationMenu` |
| `page` | text and sidebar side by side | `UPage` |
| `post` | a post, in a list and on its own | `UBlogPost` |
| `article` | a page | |
| `box`, `links`, `channels`, `sidebar` | a box of the sidebar and what stands in it | `UPageCard` |
| `slider` | the featured posts on the home page | `UCarousel` |
| `viewer` | an image opened in full size, and the link around an image | `UModal` |
| `pager`, `terms`, `heading`, `list` | links to the neighbouring posts, categories and tags, headings of lists, the posts of a list and the place of the page numbers below it | |
| `pages` | the page numbers: their row (`list`), every button (`item`), the current one (`current`), the two at the ends (`previous`, `next`), the dots (`gap`), and the button that adds further posts (`more`). A part left out looks like a button of Nuxt UI. | `UButton` |
| `footer` | the footer | `UFooter` |

Where a key belongs to a component, its entries are the names of that component's `ui` property in the documentation of Nuxt UI (`root`, `body`, `title`, …). Four choices are not classes: `blog.menuMode` (`modal`, `slideover` or `drawer`: how the menu opens on a narrow screen), `blog.menuSide` (`left` or `right`: where the button for it stands), `blog.postOrientation` (`vertical` or `horizontal`) and `blog.postTiles` (`true`: the posts of a list stand as tiles close together, whatever their height; `list.posts` says in how many columns, for example `grid gap-9 md:grid-cols-2 lg:grid-cols-3`. A tile leaves the space below it to the grid: `in-data-tiles:mb-0` on `post.root`). A theme that shows the picture of a post larger than a thumbnail says how wide in `blog.postImageSizes` (`list` and `post`, as the attribute `sizes` of an image), so that the browser loads a version that is sharp enough.

Three things to know:

- **Classes are merged, not replaced.** A component of Nuxt UI keeps its own classes and drops only those a class of the theme contradicts. A standard you do not want has to be overridden by name: the inner spacing of a post (`p-0 sm:p-0`), the balanced line breaks of titles (`text-wrap`), the sticky header (`static`).
- **The order of the parts is a class too.** A post consists of date, title and text in this order; `order-first` on `title` puts the title on top.
- **Names of your own for sizes and backgrounds.** Nuxt UI takes `text-…` for a colour and `bg-…` for a background colour unless it knows better, and then drops the real colour beside it. The core registers `text-title`, `text-body`, `text-meta` and the `bg-pattern-…` classes (`ui.tv.twMergeConfig` in its `app.config.ts`); a theme that adds further names registers them the same way.

The classes live under `blog` and not under `ui`, where Nuxt UI reads its own settings: the editor is built from the same components and keeps their standard look. `text-muted` is a colour of Nuxt UI, not the `muted` of the stylesheet; set `--ui-text-muted` there if the two should agree. Colours of Nuxt UI set in the stylesheet (`--ui-primary`, `--ui-text-…`, `--ui-bg-…`, `--ui-border-…`) apply to the blog and its preview; the administration around it keeps its own.

A theme can still replace a whole component of the core by a file of the same name under `app/components`, where classes are not enough. A `PostList.vue` of its own also decides what stands below the list: `pagination: more` only works where it shows `ListPages` as the original does.

### In the repository of a blog

Copy `node_modules/plainpress/themes/twenty-twenty-four` to `theme/` (or to `themes/<name>/`, see "Themes"), write `layers({ theme: './theme' })` in `nuxt.config.ts`, and point the stylesheet at the components of the software again. Tailwind finds classes only where a `@source` line sends it, and the line of the template is relative to its place inside the software: in `theme/app/assets/css/main.css`, `@source "../../../../../layers";` becomes `@source "../../../../node_modules/plainpress/layers";`. Without that the build runs through without a complaint, and the classes that only components of the software use are missing from the stylesheet. The second line, `@source "../..";`, covers the theme itself and with it the classes of its `app.config.ts`.

A theme from before the pages were built from Nuxt UI has only the stylesheet. It needs the `app.config.ts` of `themes/twenty-twenty-four` beside it, or every part shows the standard look of Nuxt UI.

## License

Copyright (C) 2026 Georg Klauda

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License in `LICENSE` for more details.

Versions up to 0.4.1 were published under the MIT license and stay available under it.

The themes `twenty-twelve`, `twenty-twenty-four`, `graphene`, `hiero` and `mh-magazine` follow the look of the WordPress themes of the same names, `baskerville` that of Baskerville 2 by Anders Norén. All of these are licensed under the GPL. The themes here are written anew for this software and contain no file of those themes.

What you write with the software, the content and images of your blog, is yours: the license covers the program, not what is made with it.
