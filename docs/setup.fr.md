# Mettre en place un blog, pas à pas

De zéro à un blog en service, avec sa propre administration. English version: [setup.md](setup.md).

À la fin, vous disposez :

- d’un **dépôt** sur GitHub qui contient vos textes, vos images et vos réglages,
- d’un **site public**, servi sous forme de fichiers statiques,
- d’une **administration** sous `/admin/` à la même adresse, où vous écrivez et téléversez. [Essayez-en une](https://nuxt-gitpress.vercel.app/admin/) avant de commencer : on peut tout y modifier, rien n’est enregistré.

Les étapes utilisent GitHub pour le dépôt et Vercel pour l’hébergement, tous deux dans leur offre gratuite. Seul un nom de domaine à vous coûte de l’argent, et il est facultatif. D’autres hébergeurs conviennent aussi, avec plus de travail de votre part : le site public se compose de simples fichiers statiques, l’administration a besoin d’un hébergeur qui exécute Node (voir le README).

Les noms des boutons et des menus sont donnés ici tels que GitHub et Vercel les affichent, en anglais.

## Le chemin court : en un clic

Sans terminal, et rien à installer. Trois étapes :

1. **Compte GitHub :** si vous n’en avez pas, créez-en un sur <https://github.com/signup>. C’est là que sont conservés vos textes et vos images.
2. **Compte Vercel :** créez-en un sur <https://vercel.com/signup> avec « Continue with GitHub » ; l’offre gratuite s’appelle **Hobby**. Vercel met votre blog en ligne. GitLab et Bitbucket sont aussi proposés, mais l’administration ne fonctionne qu’avec GitHub.
3. **Votre blog :** [créez-le avec ce bouton](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Saisissez un nom de votre choix à la place de `my-blog` (il fera partie de l’adresse) et laissez le dépôt **privé**. Attendez ensuite que le blog soit prêt. Les avertissements jaunes en cours de route sont sans importance.

Si Vercel vous demande quel dépôt importer, c’est qu’il a perdu de vue le bouton pendant la création de votre compte : revenez ici et cliquez dessus encore une fois.

Ouvrez maintenant l’adresse de votre blog suivie de `/admin/`. L’administration vous guide pour créer son accès à GitHub. Cela ne se fait qu’une fois ; ensuite, il vous suffit de vous connecter.

Bon à savoir :

- **L’adresse :** si votre nom est déjà pris, Vercel y ajoute un mot. Vous pouvez changer l’adresse dans le projet chez Vercel, sous « Settings » → « Domains », de préférence avant d’ouvrir l’administration pour la première fois. Plus tard, la page de connexion vous indique où saisir la nouvelle adresse chez GitHub.
- **Privé :** le dépôt doit être privé. Il contient vos brouillons et, dans le fichier `github-app.json`, la clé de votre accès. Le blog lui-même reste visible par tous.
- **Si quelqu’un d’autre a vu la clé :** ouvrez votre App chez GitHub sous « Settings » → « Developer settings » → « GitHub Apps », générez un nouveau client secret et supprimez l’ancien. Saisissez ensuite le nouveau dans `github-app.json`. Supprimer seulement le fichier ne suffit pas : l’ancienne clé reste dans l’historique du dépôt.
- **Sauvegarde :** l’administration a un bouton pour cela sous « Outils ». Vous obtenez un fichier ZIP avec tous les textes, images et réglages, sans la clé.
- **Blogs d’une organisation :** l’administration ne crée son accès que dans votre compte personnel. Si le dépôt appartient à une organisation, suivez le chemin manuel.
- **Écrire à plusieurs :** invitez les autres dans le dépôt chez GitHub, sous « Settings » → « Collaborators ». Ils ouvrent `/admin/` et se connectent avec leur propre compte GitHub ; ils n’ont rien à configurer. Si vous avez créé votre blog avec la version 0.9.0, ouvrez d’abord votre App chez GitHub et choisissez « Danger zone » → « Make public ». Le dépôt reste privé.

## Le chemin manuel

Vous devez être à l’aise avec un terminal pour les parties 2 à 4 ; tout le reste se passe dans le navigateur.

## Ce qu’il vous faut

| | Pour quoi |
|---|---|
| Un ordinateur avec [Node.js](https://nodejs.org) 22.5 ou plus récent et [Git](https://git-scm.com) | créer le blog et l’essayer en local |
| Une adresse e-mail | les deux comptes |
| Facultatif : l’export d’un blog WordPress | reprendre un blog existant (partie 3) |

Vérifiez les deux programmes dans un terminal :

```bash
node --version
git --version
```

## Partie 1 : Le compte GitHub

1. Ouvrez <https://github.com/signup> et créez un compte. Le nom du compte apparaît dans l’adresse de votre dépôt, pas sur le blog.
2. Confirmez l’adresse e-mail.
3. Activez l’authentification à deux facteurs (« Settings » → « Password and authentication »). Quiconque entre dans ce compte peut modifier le blog.

Si plusieurs personnes écrivent pour le blog, chacune a besoin de son propre compte. Elles sont invitées dans la partie 6.

## Partie 2 : Créer le blog sur votre ordinateur

1. Créez votre blog. `myblog` est le nom du dossier dans lequel il est placé ; utilisez des lettres minuscules, des chiffres et des traits d’union :

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Cela crée le dossier `myblog` avec tout ce dont un blog a besoin, rempli avec le contenu d’exemple.

2. Installez le logiciel. Votre blog le désigne comme dépendance dans son `package.json` :

   ```bash
   cd myblog
   npm install
   ```

3. Démarrez-le :

   ```bash
   npm run dev
   ```

   L’administration se trouve à l’adresse <http://localhost:3200> ; `npm run dev:public` y affiche le blog à la place. Tant qu’aucun dépôt n’est configuré, l’administration se contente d’afficher le contenu et n’enregistre rien. Arrêtez le serveur avec Ctrl+C.

4. Adaptez-le à vos besoins :

   | Fichier | Ce qu’il faut modifier |
   |---|---|
   | `content/settings.yml` | titre, sous-titre, menu, canaux, pied de page. Laissez `url` vide jusqu’à ce que vous connaissiez l’adresse du site (partie 6). |
   | `nuxt.config.ts` | `defaultLocale` : la langue du blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | image d’en-tête et icône ; leurs chemins figurent dans `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | supprimez les exemples dont vous ne voulez pas |

   Le README du logiciel décrit chaque fichier et chaque champ.

## Partie 3 (facultative) : Reprendre un blog WordPress

1. Dans WordPress : « Outils » → « Exporter » → « Tout le contenu » → « Télécharger le fichier d’export ». Vous obtenez un fichier XML.
2. Dans l’administration de votre nouveau blog, ouvrez « Outils » → « Importer un blog » et choisissez le fichier. Vous voyez ce qu’il contient ; lancez ensuite l’importation.

GitHub fait le reste : il récupère les images de l’ancien blog, les convertit et place le tout d’un seul coup dans votre nouveau blog. Cela prend quelques minutes pour un petit blog et des heures pour un blog contenant des milliers d’images ; vous pouvez fermer la fenêtre entre-temps. Laissez l’ancien blog en ligne jusqu’à la fin de l’importation. Si elle s’arrête à mi-chemin, « Continuer » la reprend là où elle s’est arrêtée.

### Par commande

Vous pouvez aussi importer sur votre propre ordinateur, par exemple si l’ancien blog est déjà hors ligne et que vous avez une copie de ses fichiers.

1. Procurez-vous le fichier d’export comme ci-dessus.
2. Copiez le dossier `wp-content/uploads` du serveur de l’ancien blog sur votre ordinateur (par SFTP, ou avec le gestionnaire de fichiers de votre hébergeur). Si l’ancien blog est encore en ligne, vous pouvez vous en passer et écrire ci-dessous `--fetch` à la place de `--uploads chemin/vers/uploads`.
3. Supprimez les articles et les pages d’exemple (`content/posts/*`, `content/pages/*`), sauf si vous voulez les garder.
4. Dans le dossier de votre blog, regardez d’abord ce qui se passerait, puis importez :

   ```bash
   npm run import -- chemin/vers/export.xml --uploads chemin/vers/uploads --dry-run
   npm run import -- chemin/vers/export.xml --uploads chemin/vers/uploads
   ```

### Ce que fait l’import

- Les articles et les pages deviennent des fichiers Markdown. Un article garde son numéro, sauf si un autre article d’ici le porte déjà ; son adresse reste ce qu’elle était : l’import lit dans l’export comment l’ancien blog construisait ses adresses et l’écrit dans `content/settings.yml` (`permalinks`). Une adresse qu’il ne peut pas conserver est inscrite dans `content/redirects.yml` et redirigée vers la nouvelle. Si l’ancien blog rangeait les catégories ou les étiquettes sous d’autres mots que `/category/` et `/tag/`, ajoutez `--category-base <mot>` ou `--tag-base <mot>` à la commande. Les liens entre vos articles, vers les pages, les catégories et les étiquettes sont réécrits vers les nouvelles adresses.
- Les brouillons, les entrées privées et les entrées planifiées deviennent des brouillons, de même que les articles protégés par un mot de passe. Les articles mis en avant deviennent des articles épinglés.
- Les catégories gardent leur arborescence (`content/categories.yml`) ; les étiquettes sont reprises telles quelles.
- Chaque fichier de la médiathèque est copié dans `public/uploads/<année>/<mois>/`. Les fichiers JPEG, PNG et WebP sont convertis en AVIF et reçoivent des versions plus étroites pour les petits écrans, exactement comme lors d’un téléversement dans l’administration. Avec `--keep-originals`, les fichiers restent dans leur format et reçoivent seulement les versions plus étroites.
- Les miniatures créées par WordPress (`photo-300x200.jpg`) ne sont pas reprises ; les références à ces fichiers mènent à l’original. Si un original a disparu, la miniature la plus large le remplace.
- Rien de ce qui existe n’est écrasé. Si l’exécution est interrompue, relancez-la : elle reprend là où elle s’est arrêtée. Avec des milliers d’images, la conversion prend un certain temps.

### Ce qu’il ne fait pas

- Les commentaires, les utilisateurs, les menus, les widgets et les réglages du thème ne sont pas importés. Construisez le menu dans `content/settings.yml` et la barre latérale sous `content/sidebar/`.
- Les codes courts des extensions (formulaires, diaporamas et autres) restent tels quels dans le texte. `[caption]` et `[gallery]` sont convertis.
- Les lecteurs intégrés deviennent un simple lien vers la vidéo.

Lisez ensuite `.data/import-report.txt` : ce fichier énumère les fichiers manquants, les textes où il reste des codes courts et tout ce qui a été ignoré. Démarrez ensuite le blog (`npm run dev`) et parcourez-le.

Si l’ancien blog avait un autre schéma d’adresses que `/<numéro>/<slug>/`, les anciens liens provenant d’autres sites ne trouveront plus les articles. Les redirections correspondantes relèvent de l’hébergeur (chez Vercel : `redirects` dans `vercel.json`).

## Partie 4 : Placer le blog dans son propre dépôt

Le dossier de votre blog devient un dépôt. Il contient vos contenus et quelques petits fichiers de configuration ; le logiciel n’en fait pas partie, il est seulement désigné dans `package.json`.

1. Sur GitHub : « + » → « New repository ». Donnez-lui un nom, choisissez **Private** ou Public, et créez-le **sans** README, `.gitignore` ni licence. Avec un dépôt privé, les brouillons et l’historique de vos textes restent entre vos mains.
2. Dans un terminal, dans le dossier de votre blog :

   ```bash
   git init -b main
   git add .
   git commit -m "Début du blog"
   git remote add origin https://github.com/<compte>/<dépôt>.git
   git push -u origin main
   ```

   Lors du premier push, Git vous demande de vous connecter. Du côté de GitHub, il s’agit d’une fenêtre de navigateur ou d’un jeton d’accès personnel, pas de votre mot de passe.

Un dépôt sur GitHub devrait rester en dessous d’environ 1 Go, et un fichier seul en dessous de 100 Mo. Un blog comptant plusieurs milliers d’images peut atteindre cette limite ; `--keep-originals` le rend plus volumineux.

## Partie 5 : La GitHub App pour la connexion

**Le dépôt est-il privé et appartient-il à votre compte personnel ? Alors sautez cette partie.** L’administration crée elle-même l’App quand vous l’ouvrez pour la première fois.

L’administration connecte les personnes par GitHub et enregistre avec leurs droits. Elle a besoin pour cela d’une GitHub App, créée une seule fois dans le compte auquel appartient le dépôt du blog. Il n’y a ni mot de passe ni secret à copier.

1. Sur GitHub : votre image → « Settings » → « Developer settings » → « GitHub Apps » → « New GitHub App ».
2. « GitHub App name » : n’importe quel nom libre, par exemple le nom de votre blog. « Homepage URL » : n’importe quelle adresse, par exemple celle de votre dépôt.
3. « Callback URL » / « Redirect URI » : laissez ce champ vide. Laissez « Expire user authorization tokens » activé.
4. « Enable Device Flow » : **activez-le**. Cette option vous permet de vous connecter en saisissant un court code chez GitHub.
5. « Webhook » : désactivez « Active ».
6. « Permissions » → « Repository permissions » → « Contents » : **Read and write**, « Commit statuses » : **Read-only**. Grâce au second droit, l’administration peut dire quand une modification est en ligne. N’accordez aucun autre droit.
7. « Where can this GitHub App be installed? » : « Any account ». Créez l’application.
8. Sur la page de l’application, notez deux choses : le **Client ID**, et le **nom dans son adresse**, la dernière partie de `github.com/apps/<nom>` (« Public link »). Ni l’un ni l’autre n’est secret.
9. « Install App » → installez-la pour votre compte, « Only select repositories » → le dépôt du blog.

## Partie 6 : Le blog chez Vercel

Un seul projet contient les deux : le site public et, sous `/admin/`, l’administration.

1. Ouvrez <https://vercel.com/signup>, choisissez l’offre **Hobby** puis « Continue with GitHub ». Autorisez Vercel à voir le dépôt de votre blog (seul celui-ci est nécessaire).
2. « Add New… » → « Project » → importez le dépôt du blog.
3. « Project Name » : par exemple `myblog` ; il fait partie de l’adresse. Laissez les réglages de construction tels quels : le fichier `vercel.json` de votre blog indique comment construire.
4. « Environment Variables » : saisissez les deux éléments de la partie 5. Si vous l’avez sautée, ne saisissez rien.

   | Variable | Valeur |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | le Client ID de la GitHub App |
   | `NUXT_EDITOR_APP_NAME` | le nom qui figure dans l’adresse de la GitHub App |

   Le dépôt dans lequel se trouve le blog, la construction l’apprend de Vercel.

5. « Deploy ». La construction installe le logiciel, construit le site et l’administration et prend quelques minutes ; un grand blog importé prend plus de temps.
6. Le blog se trouve maintenant à l’adresse `https://<nom du projet>.vercel.app`. Ouvrez `https://<nom du projet>.vercel.app/admin/` et choisissez « Se connecter avec GitHub » : l’administration affiche un code, vous le saisissez chez GitHub, et la fenêtre poursuit d’elle-même. GitHub indique aussi un lieu d’où provient la demande, par exemple Ashburn : c’est celui du serveur de votre blog, pas le vôtre. Quiconque peut écrire dans le dépôt du blog y a accès. Ne saisissez qu’un code que vous venez de demander vous-même, jamais un code que quelqu’un vous a envoyé : la personne qui l’a demandé serait connectée avec vos droits.
7. Dans l’administration, « Réglages » : saisissez l’adresse du blog et enregistrez. Les pages en ont besoin pour leur adresse canonique et pour les images affichées quand un lien est partagé.

Enregistrer dans l’administration, c’est faire un commit, et chaque commit qui modifie quelque chose de visible publie le blog à nouveau. Un brouillon ou une image téléversée à eux seuls ne le font pas. L’administration elle-même n’est reconstruite que lorsque le logiciel, le thème ou les réglages changent.

**Autres rédacteurs :** dans le dépôt du blog, « Settings » → « Collaborators » → « Add people ». Ils se connectent avec leur propre compte GitHub. La variable `NUXT_EDITOR_ALLOWED_USERS` (noms de compte, séparés par des virgules) restreint encore l’accès.

**Qui peut publier :** avec l’offre gratuite, Vercel ne construit un blog issu d’un dépôt privé que si la modification vient du propriétaire du projet. C’est pourquoi, au début, il n’y a que vous qui puissiez publier : les autres enregistrent des brouillons, et c’est vous qui les mettez en ligne. Sous « Réglages » → « Publication », vous, et personne d’autre, pouvez autoriser toutes les personnes qui écrivent ici à publier. Toutes les modifications sont alors enregistrées sous votre nom ; le dépôt continue d’indiquer qui les a réellement faites. Quiconque a le droit d’écrire dans le dépôt pourrait aussi modifier ce réglage directement chez GitHub : n’invitez donc que des personnes en qui vous avez confiance.

**Rester connecté :** la clé qui scelle la connexion est générée par la construction et conservée dans le cache de construction de Vercel. Si Vercel vide ce cache, tout le monde doit se reconnecter une fois. Pour l’éviter, définissez la variable `NUXT_APP_SECRET` avec une chaîne aléatoire d’au moins 32 caractères, obtenue par exemple avec `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Si le dépôt du blog est public, définissez-la dans tous les cas, uniquement pour l’environnement « Production » : sinon, du code exécuté dans une construction d’aperçu pourrait lire la clé dans le cache. Une nouvelle valeur déconnecte tout le monde.

### Le raccourci pour la partie 6

Si la CLI de Vercel est installée et connectée (`npm i -g vercel`, puis `vercel login`), une seule commande met le projet en place. Lancez-la dans le dossier du blog une fois celui-ci poussé sur GitHub (partie 4) :

```bash
npx gitpress deploy
```

Elle demande le nom du projet, un domaine si vous en avez un (partie 8), et les deux éléments de la partie 5. Elle crée le projet, le relie au dépôt et enregistre les variables, dont un `NUXT_APP_SECRET` aléatoire. `--dry-run` montre les étapes sans rien modifier ; la commande peut être relancée sans risque. Le push suivant construit le blog.

## Partie 7 : Vérifier que tout fonctionne

| Vérification | Résultat attendu |
|---|---|
| Ouvrir le site public | vos articles, l’image d’en-tête, le menu |
| Chercher un mot du milieu d’un article | l’article est trouvé |
| Se connecter sous `/admin/` | la liste des articles |
| Créer un article comme brouillon et enregistrer | un commit dans le dépôt ; le site public ne change pas et n’est pas reconstruit |
| Le publier | Vercel construit ; quelques minutes plus tard, l’article est sur le site |
| Téléverser une image dans la médiathèque | l’image y apparaît, en AVIF |
| Chercher dans l’administration | trouve les articles publiés et les brouillons |

## Partie 8 (facultative) : Un nom de domaine à vous

1. Enregistrez un nom de domaine auprès d’un bureau d’enregistrement de votre choix.
2. Dans le projet chez Vercel : « Settings » → « Domains » → ajoutez le domaine. Vercel affiche les enregistrements DNS à saisir auprès du bureau d’enregistrement.
3. Quand le domaine répond, saisissez-le comme adresse du blog dans les réglages de l’administration.
4. Retirez l’adresse `.vercel.app` de « Domains » si vous ne voulez pas que le blog soit accessible à deux adresses.

L’administration suit : elle se trouve sous `/admin/` à la nouvelle adresse. Si elle a créé elle-même sa GitHub App, la page de connexion y indique où saisir la nouvelle adresse chez GitHub. Sinon, rien ne change pour l’App.

## Rester à jour

- **Mises à jour automatiques :** un workflow chez GitHub (`.github/workflows/update.yml`) vérifie chaque jour. Il reprend aussitôt une nouvelle version du logiciel ou une faille de sécurité corrigée, et tout le reste le lundi, à condition que le blog puisse toujours être construit. Si une mise à jour échoue, une issue dans le dépôt du blog le signale. Dans un dépôt public, GitHub désactive le workflow après 60 jours sans activité ; « Actions » → « Update » → « Enable workflow » le réactive.
- **Nouvelle version du logiciel :** l’administration la remarque. Toute personne connectée voit un avis avec un bouton ; le bouton relève la version dans le `package.json` de votre blog, et ce commit reconstruit le site public ainsi que l’administration. À la main, c’est `npm install nuxt-gitpress@latest` dans le dossier de votre blog, puis un commit et un push.
- **Vous n’écrivez plus :** dans le `package.json` de votre blog, remplacez `"build"` par `"gitpress generate"`, et ajoutez `"outputDirectory": ".output/public"` dans `vercel.json`. Le site public continue sans l’administration, et il ne reste aucun serveur susceptible de vieillir.
- **Travailler en local :** `git pull`, puis `npm install`, pour que votre ordinateur dispose de la version du logiciel que le dépôt désigne. Pour vous connecter en local, copiez le fichier `.env.example` vers `.env` et remplissez-le.
- **Une apparence à vous :** copiez le dossier `node_modules/nuxt-gitpress/themes/twenty-twenty-four` dans votre blog sous le nom `theme/` et indiquez-le dans `nuxt.config.ts` (le commentaire qui s’y trouve explique comment). Dans `theme/app/assets/css/main.css`, remplacez la ligne `@source "../../../../../layers";` par `@source "../../../../node_modules/nuxt-gitpress/layers";` : elle indique à la feuille de style où se trouvent les composants du logiciel. La section « Creating a theme » du README énumère ce qu’un thème fournit.

## Quand quelque chose ne va pas

| Ce que vous voyez | Cause |
|---|---|
| `npm run dev` indique que « gitpress » est introuvable | `npm install` n’a pas été exécuté dans le dossier du blog |
| L’administration indique qu’aucun dépôt n’est configuré, ou la construction s’arrête avec « No repository to save to » | le projet chez Vercel n’est pas relié au dépôt (« Settings » → « Git »), ou il a été construit avant de l’être ; reliez-le et déployez à nouveau |
| « Se connecter avec GitHub » échoue aussitôt | « Enable Device Flow » est désactivé dans la GitHub App, ou `NUXT_OAUTH_GITHUB_CLIENT_ID` est absent ou erroné. Après avoir modifié une variable, déployez à nouveau |
| La connexion vous demande d’autoriser l’accès au dépôt | la GitHub App n’est pas installée pour le dépôt du blog, ou le compte ne peut pas y écrire |
| Tout le monde doit se reconnecter après une construction | Vercel a vidé son cache de construction ; voir « Rester connecté » dans la partie 6 |
| Les articles ne se chargent plus dans l’administration après l’ajout de `trailingSlash` dans `vercel.json` | retirez-le : il redirige aussi les requêtes que l’administration envoie à GitHub |
| Une image tout juste téléversée répond par 404 sur le site public | elle est mise en ligne avec la prochaine construction, c’est-à-dire quand un contenu publié l’utilise |
| La recherche de l’administration indique que l’index n’est pas disponible | `url` dans `settings.yml` est vide ou erroné, ou le site public n’a pas été construit depuis |

## Blogs avec deux projets

Dans les blogs mis en place auparavant, l’administration est un second projet chez Vercel, avec sa propre adresse, et la GitHub App a un client secret. Un tel blog continue de fonctionner tel quel, mises à jour comprises. Il n’y a rien à changer.
