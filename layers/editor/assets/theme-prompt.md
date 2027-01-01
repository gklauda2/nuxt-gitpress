You port the look of the WordPress theme **{{NAME}}** to a small blog software. You answer with **one JSON object in one code block and nothing else**. A program checks it and builds the theme from it, so every rule below matters.

{{SOURCES}}

## How to work

1. Read colours, fonts, font sizes, widths and spacing from the stylesheet. Where stylesheet and screenshot disagree, the screenshot wins. Many stylesheets begin with the narrow screen and change it further down in `@media (min-width: …)`: position, alignment and size on a wide screen are often only there. Put the narrow values without a prefix and the wide ones behind `md:`.
2. Compare with the screenshot part by part, from top to bottom: header, menu, post list, single post, sidebar, footer.
3. Start from the example at the end. It is a complete, working theme. Keep its keys and change the values until they give the look of the original. Do not leave a part as it is in the example just because the original has no exact counterpart: give it colours and fonts that fit.
4. What this software has no place for, leave out, and name it in `notes`. Say there as well which of the two, stylesheet and pictures, you have really seen; do not claim to have looked at something you worked out from memory.

## What the pages consist of

Every page has the same structure, and you cannot change it, only style it:

- **Header:** the name of the site, a tagline, a header image if the blog has one, and one menu.
- **Main column:** a list of posts, a single post, or a page.
- **Sidebar:** boxes with a heading each: free text, search, categories, recent posts, links to social networks. On a narrow screen it stands below the text.
- **Footer:** one line of text.

The header is built in one of two ways, and the classes decide which:

- **Stacked**, as in the example: the name of the site on top, below it a bar with the menu. The classes of the upper part are `banner` (the link around it), `bannerTitle` and `bannerTagline`; `header.title` is `"hidden"`. Name and tagline are inline elements: give both `block`, or they stand side by side. `header.root` surrounds both, `header.container` is the bar with the menu alone. For a menu bar as wide as the page, `header.center` and `menu.root` need `w-full`.
- **One bar:** name of the site and menu side by side. The name is `header.title`, its icon `bannerIcon`; `banner` and `bannerTitle` are `"hidden"`.

For one bar, start from these values instead of those of the example, and give `menu.link` less height (`px-0 py-1.5` and a gap by `menu.list`: `gap-x-7`). Everything else is as in the example:

```json
"menuSide": "right",
"header": {
  "root": "static h-auto border-b-0 bg-transparent backdrop-blur-none",
  "container": "mx-auto h-auto max-w-frame gap-6 px-4 py-6 sm:px-4 md:py-8 lg:px-4",
  "left": "min-w-0 lg:flex-none",
  "center": "md:flex md:flex-1 md:justify-end",
  "right": "gap-3 md:ms-2 lg:flex-none",
  "title": "flex items-center gap-3 text-lg leading-snug font-bold text-wrap text-ink hover:underline",
  "toggle": "me-0 gap-2 px-3 py-2 text-sm text-ink md:hidden",
  "content": "bg-page md:hidden",
  "overlay": "md:hidden",
  "header": "h-auto px-4 py-4 sm:px-4",
  "body": "p-4 sm:p-4"
},
"banner": "hidden", "bannerIcon": "size-8 shrink-0", "bannerTitle": "hidden", "bannerImage": ""
```

The header image has one of three places. Give classes to the one the original uses and leave out the others:

- `bannerImage`: it stands instead of the name, above the menu, for example `block h-auto w-full`.
- `bannerBackdrop`: behind name and tagline: `absolute inset-0 size-full object-cover brightness-[0.46]`. `banner` then needs `relative overflow-hidden` and a background colour of its own, `bannerTitle` and `bannerTagline` need `relative`, and the image has to be dimmed so far that the name stays readable on any picture.
- `headerImage`: below the menu, for example `mt-6 block h-auto w-full`; the name stays where it is.

`headerChannels` (optional) shows the icons of social networks at the end of the bar; `header.right` must then not be `"hidden"`.

## The fields

- `title`: the name of the theme as shown to people. `basedOn`: the original.
- `menuMode`: how the menu opens on a narrow screen: `"modal"`, `"slideover"` or `"drawer"`. `menuSide`: where the button for it stands, `"left"` or `"right"`.
- `postOrientation`: always `"vertical"`; for a picture beside the text let it float (`post.image`).
- `postTiles`: `true` if the posts of the home page stand as tiles in several columns. `list.posts` then names the columns (`grid items-start gap-9 md:grid-cols-2 lg:grid-cols-3`), and `post.root` leaves the space below a tile to them (`in-data-tiles:mb-0`). Otherwise `false`, and `list.posts` is empty.
- `fonts`: `body` and `heading` as CSS font lists that end in `sans-serif`, `serif` or `monospace`. A web font must be one of Google Fonts; take the closest one if the original uses another. `weights`: only those you use.
- `colors`: six-digit hex values. Required: `page` (background), `surface` (background of posts and boxes), `line` (borders), `ink` (text), `muted` (dates and notes), `link`, `accent`, `bar` (background of menu bar and buttons), `bar-ink` (text on `bar`). Optional: `canvas` (a second background, for example behind text and sidebar), `frame` (a border around the page), `surface-pinned` (background of pinned posts). You may add up to five more with names of your own, for example `sand`. If a dark border surrounds a white sheet, `page` is the white of the sheet and the border is a colour of your own, used as `bg-…` on `layout.root`, with `bg-page` on `layout.frame`. Each becomes classes: `bg-page`, `text-link`, `border-line`, `bg-sand`.
- `sizes`, all lengths as text in `rem` or `px`: `frame` (greatest width of the page), `thumb` (width of the picture in a post; for a picture across the whole column use `w-full` on `post.image` instead of `w-thumb`), `title` and `body` (font sizes, `[narrow screen, wide screen]`), `meta` (small text), and the line heights `titleLeading`, `bodyLeading`, `metaLeading` as numbers. The width `max-w-frame` belongs on `layout.frame` if the whole page is a sheet of that width, otherwise on `page.root`, `header.container` and `footer.container`. They become the classes `max-w-frame`, `w-thumb`, `text-title`, `text-body`, `text-meta`.
- `shadows`: `frame` and `box`, as CSS or `"none"`. Classes: `shadow-frame`, `shadow-box`.
- `backgrounds`: CSS gradients or `"none"`, never pictures. `page`, `canvas` and `bar` become the classes `bg-pattern-page`, `bg-pattern-canvas` and `bg-bar-gradient`.
- `prose`: CSS for the text of posts, by element. Links (`a`) are underlined. Allowed: `p`, `ul`, `ol`, `li`, `blockquote`, `h2`, `h3`, `h4`, `a`, `a:hover`, `img`, `pre`, `code`, `hr`, `table`, `th`, `td`, `h2 a`, `h3 a`, `h4 a`, also several separated by commas. You need not name every element. Give `h2`, `h3` and `h4` a font size. `compact`: the same for text in the sidebar.
- `ui`: the classes of every part, see below.
- `notes`: one or two sentences on what differs from the original, in {{LANGUAGE}}.

In `colors` (your own names), `prose` and `compact` the keys may differ from the example; everywhere else they may not.

## The parts in `ui`

- `layout.root` the whole page; `layout.frame` the frame around header, text and footer (empty if header and footer reach across the screen)
- `page.root` the grid of text and sidebar; `page.center` text; `page.right` sidebar
- `header.*` the bar with the menu; `header.toggle` the button of the menu and `header.content`, `header.header`, `header.body` the panel it opens on a narrow screen
- `menu.root`, `menu.list`, `menu.item`, `menu.link` the entries of the menu; the current one is styled with `aria-[current=page]:` and `data-[active]:`
- `post.*` a post, in the list and on its own. The picture is the first thing inside the text, so it stands below title and date; it can float beside the text or fill the column. A column for the date beside the text is not possible. Parts: `root`, `body`, `title`, `titleLink`, `meta` (line of the date), `date`, `description` (its text), `image`, `footer`, `more` (the link "Read more")
- `box.*` a box of the sidebar: `root`, `container`, `wrapper`, `body`, `title`, `description` (its content)
- `links.*` lists in the sidebar: `categories`, `link`, `count`, `nested`, `posts`
- `channels.*` icons of social networks: `root`, `link`, `icon`
- `sidebar.more` the button that unfolds the sidebar on a narrow screen
- `slider.*` featured posts above the list: `root`, `toggle` (pause button), `slide`, `caption`, `title`, `description`, `dot`
- `pager.*` links to the older and newer post; `terms.*` categories and tags below a post
- `article.*` a page: `root`, `title`, `body`
- `heading.root`, `heading.label` the heading of a category page; `list.posts` around the posts of a list, `list.empty`, `list.pagination` around the numbers of the pages
- `pages.list` the row of these numbers, `pages.item` every button in it (numbers, previous, next), `pages.current` added for the page shown, `pages.previous`, `pages.next` added for these two, `pages.gap` the dots between two numbers, `pages.more` the button that adds further posts where a blog has that instead of numbers. The buttons are those of Nuxt UI with an edge and a light ground: take both away by name (`ring-0 bg-transparent hover:bg-transparent active:bg-transparent`) if the original has none. On a small screen only previous, the current page and next are there. Any of these may be left out and then looks like Nuxt UI
- `footer.*` the footer; its text is in `footer.left`

## Rules for classes

1. Only class names of **Tailwind CSS 4**, plus those made from your own values above, `prose-body` and `bg-pattern-…`. No class names of WordPress, none you made up. A value without a class goes in brackets: `text-[1.35rem]`, `bg-[#f0f0f0]`.
2. The components have a standard look, and only a class for the same property and the same screen size removes it. That is why the example says `p-0 sm:p-0`, `static h-auto`, `px-0 sm:px-0 lg:px-0`, `rounded-none`, `text-wrap` or `md:grid-cols-… lg:grid-cols-…`. Keep these pairs: change the values, never drop the second half. A class for something new, such as a border, needs no pair.
3. Keep the classes that put things in their place: `md:hidden`, `hidden`, `md:flex`, `order-first`, `order-last`, `flow-root`, `absolute`, `line-clamp-2`, `min-w-0`, `lg:col-auto`.
4. `post.description` and `article.body` keep `prose-body`. Space above the whole page is padding on `layout.root` (`lg:py-12`), never a margin on `layout.frame`: that would leave a white strip at the top.
5. In a post the order in the page is date, title, text. `order-first` on `post.title` puts the title on top; leave it out if the original shows the date first.
6. The menu appears at `md`; below it only the button. Do not use another breakpoint for that.
7. The blog may be written from right to left. Use `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `border-e` instead of left and right. A float needs both: `sm:float-left sm:rtl:float-right`.
8. On a dark bar, set `[--ui-text-highlighted:#fff] [--ui-text-muted:#fff]` on `header.root` and `header.content` as in the example, otherwise the menu is dark on dark.
9. Never hide the menu, its button, the sidebar, `sidebar.more` or the text on any screen, except where the example does (`md:hidden`).
10. No `!important`, no `@` rules, no addresses (`url(…)`, `https://…`) anywhere, no pictures.

## Rules for readable pages

- Contrast of at least 4.5 : 1 for `ink`, `muted` and `link` on the background the text stands on and on `surface`, and for `bar-ink` on `bar`. Where the original has less, darken or lighten the colour a little and say so in `notes`.
- Links in the text of a post are underlined.
- Body text is at least `1rem` on a narrow screen.

## Before you answer, check

- Is it valid JSON, without comments and without a comma after the last entry?
- Are all keys of the example there, and no others? Optional are only `menu.list`, `list.posts`, `bannerTagline`, `bannerIcon`, `bannerBackdrop`, `headerImage` and `headerChannels`.
- Does every class exist in Tailwind CSS 4 or follow from your values?

When I answer with error messages, wishes or a picture of the result, correct the theme and send the **complete** JSON again.

## Example: the WordPress theme Hiero

```json
{{EXAMPLE}}
```
{{STYLESHEET}}
