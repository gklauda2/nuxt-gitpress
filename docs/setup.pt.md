# Montar um blog, passo a passo

Do zero a um blog a funcionar, com a sua própria administração. English version: [setup.md](setup.md).

No fim tem:

- um **repositório** no GitHub que guarda os seus textos, imagens e opções,
- um **site público**, servido como ficheiros estáticos,
- uma **administração** em `/admin/` do mesmo endereço, onde escreve e carrega ficheiros. [Experimente uma](https://nuxt-gitpress.vercel.app/admin/) antes de começar: lá tudo pode ser alterado, nada é guardado.

Os passos usam o GitHub para o repositório e a Vercel para o alojamento, ambos no plano gratuito. A única coisa que custa dinheiro é um domínio próprio, e é opcional. Outros serviços de alojamento também servem, com mais trabalho da sua parte: o site público são simples ficheiros estáticos, a administração precisa de um serviço que execute Node (ver o README).

Os nomes de botões e menus aparecem aqui tal como o GitHub e a Vercel os mostram em inglês.

## O caminho curto: basta premir um botão

Sem terminal e sem nada para instalar. Três passos:

1. **Conta do GitHub:** se não tem nenhuma, crie uma em <https://github.com/signup>. É lá que ficam os seus textos e imagens.
2. **Conta da Vercel:** crie uma em <https://vercel.com/signup> com «Continue with GitHub»; o plano gratuito chama-se **Hobby**. A Vercel põe o seu blog na internet. Também oferece GitLab e Bitbucket, mas a administração só funciona com o GitHub.
3. **O seu blog:** [crie-o com este botão](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Escreva um nome à sua escolha em vez de `my-blog`, porque passa a fazer parte do endereço, e deixe o repositório **privado**. Depois espere até o blog estar pronto. Os avisos amarelos pelo caminho não têm importância.

Se a Vercel perguntar que repositório quer importar, é porque perdeu o botão de vista enquanto a sua conta era criada: volte aqui e prima-o mais uma vez.

Abra agora o endereço do seu blog com `/admin/` no fim. A administração guia-o na criação do acesso dela ao GitHub. Isso faz-se uma única vez; depois basta iniciar sessão.

Convém saber:

- **O endereço:** se o nome escolhido já estiver ocupado, a Vercel acrescenta-lhe uma palavra. Pode mudar o endereço no projeto da Vercel, em «Settings» → «Domains», de preferência antes de abrir a administração pela primeira vez. Mais tarde, a página de início de sessão mostra onde introduzir o novo endereço no GitHub.
- **Privado:** o repositório tem de ser privado. Contém os seus rascunhos e, no ficheiro `github-app.json`, a chave do seu acesso. O blog em si é visível para toda a gente na mesma.
- **Se outra pessoa viu a chave:** abra a sua App no GitHub, em «Settings» → «Developer settings» → «GitHub Apps», gere um novo client secret e elimine o antigo. Depois coloque o novo em `github-app.json`. Apagar só o ficheiro não chega: a chave antiga fica no histórico do repositório.
- **Cópia de segurança:** a administração tem um botão para isso em «Ferramentas». Recebe um ficheiro ZIP com todos os textos, imagens e opções, sem a chave.
- **Blogs de uma organização:** a administração só cria o acesso na sua conta pessoal. Se o repositório pertencer a uma organização, siga o caminho manual.
- **Escrever com outras pessoas:** convide-as no repositório do GitHub, em «Settings» → «Collaborators». Elas abrem `/admin/` e iniciam sessão com a sua própria conta do GitHub; não têm de configurar nada. Se criou o seu blog com a versão 0.9.0, abra primeiro a sua App no GitHub e escolha «Danger zone» → «Make public». O repositório continua privado.

## O caminho manual

Para as partes 2 a 4 tem de estar à vontade com um terminal; tudo o que vem depois acontece no navegador.

## O que precisa

| | Para quê |
|---|---|
| Um computador com [Node.js](https://nodejs.org) 22.5 ou posterior e [Git](https://git-scm.com) | criar o blog e experimentá-lo localmente |
| Um endereço de e-mail | as duas contas |
| Opcional: a exportação de um blog WordPress | trazer um blog existente (parte 3) |

Verifique os dois programas num terminal:

```bash
node --version
git --version
```

## Parte 1: A conta do GitHub

1. Abra <https://github.com/signup> e crie uma conta. O nome da conta aparece no endereço do seu repositório, não no blog.
2. Confirme o endereço de e-mail.
3. Ative a autenticação de dois fatores («Settings» → «Password and authentication»). Quem entrar nesta conta pode alterar o blog.

Se várias pessoas escreverem para o blog, cada uma precisa de uma conta própria. São convidadas na parte 6.

## Parte 2: Criar o blog no seu computador

1. Crie o seu blog. `myblog` é o nome da pasta em que ele é colocado; use letras minúsculas, algarismos e hífenes:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Isto cria a pasta `myblog` com tudo o que um blog precisa, preenchida com o conteúdo de exemplo.

2. Instale o software. O seu blog indica-o como dependência no seu `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Inicie-o:

   ```bash
   npm run dev
   ```

   A administração está em <http://localhost:3200>; `npm run dev:public` mostra aí o blog em vez dela. Enquanto não houver um repositório configurado, a administração só mostra o conteúdo e não guarda. Termine o servidor com Ctrl+C.

4. Torne-o seu:

   | Ficheiro | O que alterar |
   |---|---|
   | `content/settings.yml` | título, subtítulo, menu, canais, rodapé. Deixe `url` vazio até saber o endereço do site (parte 6). |
   | `nuxt.config.ts` | `defaultLocale`: a língua do blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | imagem de cabeçalho e ícone; os seus caminhos estão em `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | apague os exemplos que não quer |

   O README do software descreve cada ficheiro e cada campo.

## Parte 3 (opcional): Trazer um blog WordPress

1. No WordPress: «Ferramentas» → «Exportar» → «Todo o conteúdo» → «Descarregar ficheiro de exportação». Recebe um ficheiro XML.
2. Na administração do seu novo blog, abra «Ferramentas» → «Importar um blog» e escolha o ficheiro. Vê o que ele contém; depois inicie a importação.

O GitHub faz o resto: vai buscar as imagens ao blog antigo, converte-as e põe tudo no seu novo blog de uma só vez. Isso demora minutos num blog pequeno e horas num com milhares de imagens; entretanto, pode fechar a janela. Deixe o blog antigo online até a importação terminar. Se parar a meio, «Continuar» retoma onde parou.

### Por comando

Também pode importar no seu próprio computador, por exemplo se o blog antigo já estiver offline e tiver uma cópia dos seus ficheiros.

1. Obtenha o ficheiro de exportação como descrito acima.
2. Copie a pasta `wp-content/uploads` do servidor do blog antigo para o seu computador (por SFTP ou através do gestor de ficheiros do seu serviço de alojamento). Se o blog antigo ainda estiver online, pode saltar este passo e escrever abaixo `--fetch` em vez de `--uploads caminho/para/uploads`.
3. Remova os artigos e as páginas de exemplo (`content/posts/*`, `content/pages/*`), a não ser que os queira manter.
4. Na pasta do seu blog, veja primeiro o que aconteceria e depois importe:

   ```bash
   npm run import -- caminho/para/export.xml --uploads caminho/para/uploads --dry-run
   npm run import -- caminho/para/export.xml --uploads caminho/para/uploads
   ```

### O que a importação faz

- Os artigos e as páginas passam a ser ficheiros Markdown. Um artigo mantém o seu número, a não ser que outro artigo aqui já o tenha; o seu endereço fica como era: a importação lê na exportação como o blog antigo construía os endereços e escreve-o em `content/settings.yml` (`permalinks`). Um endereço que não pode manter fica em `content/redirects.yml` e é reencaminhado para o novo. Se o blog antigo listava as categorias ou as etiquetas sob outras palavras que não `/category/` e `/tag/`, acrescente `--category-base <palavra>` ou `--tag-base <palavra>` ao comando. As ligações entre os seus artigos, para páginas, categorias e etiquetas são reescritas com os novos endereços.
- Os rascunhos e as entradas privadas e agendadas passam a ser rascunhos, tal como os artigos com palavra-passe. Os artigos fixos passam a ser artigos afixados.
- As categorias mantêm a sua árvore (`content/categories.yml`); as etiquetas são trazidas tal como estão.
- Cada ficheiro da biblioteca multimédia é copiado para `public/uploads/<ano>/<mês>/`. JPEG, PNG e WebP são convertidos para AVIF e recebem versões mais estreitas para ecrãs pequenos, exatamente como acontece num carregamento na administração. Com `--keep-originals` os ficheiros ficam no seu formato e só recebem as versões mais estreitas.
- As miniaturas que o WordPress gerou (`foto-300x200.jpg`) não são trazidas; as referências a elas levam ao original. Se um original tiver desaparecido, a miniatura mais larga ocupa o seu lugar.
- Nada do que já existe é substituído. Se a execução for interrompida, volte a iniciá-la: continua onde parou. Com milhares de imagens a conversão demora algum tempo.

### O que não faz

- Comentários, utilizadores, menus, widgets e definições do tema não são importados. Construa o menu em `content/settings.yml` e a barra lateral em `content/sidebar/`.
- Os shortcodes de plugins (formulários, sliders e semelhantes) ficam no texto tal como estão. `[caption]` e `[gallery]` são convertidos.
- Os leitores incorporados passam a ser uma simples ligação para o vídeo.

Depois leia `.data/import-report.txt`: lista os ficheiros em falta, os textos com shortcodes que sobraram e tudo o que foi ignorado. A seguir inicie o blog (`npm run dev`) e percorra-o.

Se o blog antigo tinha um esquema de endereços diferente de `/<número>/<slug>/`, as ligações antigas de outros sites deixam de encontrar os artigos. Os redirecionamentos para elas são assunto do serviço de alojamento (na Vercel: `redirects` em `vercel.json`).

## Parte 4: Pôr o blog no seu próprio repositório

A pasta do seu blog passa a ser um repositório. Guarda o seu conteúdo e alguns pequenos ficheiros de configuração; o software não faz parte dele, é apenas indicado em `package.json`.

1. No GitHub: «+» → «New repository». Dê-lhe um nome, escolha **Private** ou Public e crie-o **sem** README, `.gitignore` nem licença. Um repositório privado guarda só para si os rascunhos e o histórico dos seus textos.
2. Num terminal, na pasta do seu blog:

   ```bash
   git init -b main
   git add .
   git commit -m "Início do blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   No primeiro push, o Git pede que inicie sessão. Do lado do GitHub isso é uma janela do navegador ou um token de acesso pessoal, não a sua palavra-passe.

Um repositório no GitHub deve ficar abaixo de cerca de 1 GB, e um ficheiro individual abaixo de 100 MB. Um blog com muitos milhares de imagens pode chegar lá; `--keep-originals` torna-o maior.

## Parte 5: A GitHub App para iniciar sessão

**O repositório é privado e pertence à sua conta pessoal? Então salte esta parte.** A administração cria a App sozinha quando a abre pela primeira vez.

A administração identifica as pessoas através do GitHub e guarda com as permissões delas. Para isso precisa de uma GitHub App, criada uma única vez na conta a que pertence o repositório do blog. Não há nenhuma palavra-passe nem segredo para copiar.

1. No GitHub: a sua imagem → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: qualquer nome que esteja livre, por exemplo o nome do seu blog. «Homepage URL»: um endereço qualquer, por exemplo o do seu repositório.
3. «Callback URL» / «Redirect URI»: deixe vazio. Deixe «Expire user authorization tokens» ativado.
4. «Enable Device Flow»: **ative-o**. Permite iniciar sessão introduzindo um código curto no GitHub.
5. «Webhook»: desative «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**, «Commit statuses»: **Read-only**. Com o segundo, a administração consegue dizer quando uma alteração está online. Mais nada.
7. «Where can this GitHub App be installed?»: «Any account». Crie a app.
8. Na página da app, anote duas coisas: o **Client ID** e o **nome que está no endereço dela**, a última parte de `github.com/apps/<nome>` («Public link»). Nenhum dos dois é secreto.
9. «Install App» → instale-a para a sua conta, «Only select repositories» → o repositório do blog.

## Parte 6: O blog na Vercel

Um único projeto contém as duas coisas: o site público e, em `/admin/`, a administração.

1. Abra <https://vercel.com/signup>, escolha o plano **Hobby** e «Continue with GitHub». Permita que a Vercel veja o repositório do seu blog (só esse é necessário).
2. «Add New…» → «Project» → importe o repositório do blog.
3. «Project Name»: por exemplo `myblog`; passa a fazer parte do endereço. Deixe as definições de compilação como estão: o ficheiro `vercel.json` do seu blog diz como compilar.
4. «Environment Variables»: introduza os dois valores da parte 5. Se a saltou, não introduza nada.

   | Variável | Valor |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | o Client ID da GitHub App |
   | `NUXT_EDITOR_APP_NAME` | o nome que está no endereço da GitHub App |

   Em que repositório está o blog, a compilação fica a saber pela Vercel.

5. «Deploy». A compilação instala o software, constrói o site e a administração e demora alguns minutos; um blog importado grande demora mais.
6. O blog está agora em `https://<project name>.vercel.app`. Abra `https://<project name>.vercel.app/admin/` e escolha «Iniciar sessão com o GitHub»: a administração mostra um código, introduza-o no GitHub e a janela continua sozinha. O GitHub indica também um local de onde vem o pedido, por exemplo Ashburn: é o do servidor do blog, não o seu. Entra quem puder escrever no repositório do blog. Introduza apenas um código que tenha acabado de pedir, nunca um que alguém lhe enviou: quem o pediu ficaria com a sessão iniciada com as suas permissões.
7. Na administração, «Opções»: introduza o endereço do blog e guarde. As páginas precisam dele para o seu endereço canónico e para as imagens mostradas quando uma ligação é partilhada.

Guardar na administração é um commit, e cada commit que muda algo visível publica o blog de novo. Um rascunho ou uma imagem carregada, por si só, não. A própria administração só é compilada de novo quando o software, o tema ou as opções mudam.

**Mais pessoas a escrever:** no repositório do blog, «Settings» → «Collaborators» → «Add people». Iniciam sessão com a sua própria conta do GitHub. A variável `NUXT_EDITOR_ALLOWED_USERS` (nomes de conta, separados por vírgulas) restringe ainda mais o acesso.

**Quem pode publicar:** no plano gratuito, a Vercel só compila um blog de um repositório privado quando a alteração vem do proprietário do projeto. Por isso, no início só a sua conta pode publicar: as outras pessoas guardam rascunhos e cabe-lhe a si colocá-los online. Em «Opções» → «Publicação», e apenas com a sua conta, pode permitir que todas as pessoas que escrevem aqui publiquem. Todas as alterações passam então a ser guardadas em seu nome; no repositório continua registado quem as fez realmente. Quem puder escrever no repositório também poderia alterar esta opção diretamente no GitHub, por isso convide apenas pessoas de confiança.

**Manter a sessão iniciada:** a chave que sela o início de sessão é gerada pela compilação e guardada na cache de compilação da Vercel. Se a Vercel esvaziar essa cache, todos têm de iniciar sessão mais uma vez. Para o evitar, defina a variável `NUXT_APP_SECRET` com uma cadeia aleatória de pelo menos 32 caracteres, por exemplo a obtida com `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Se o repositório do blog for público, defina-a em qualquer caso, apenas para o ambiente «Production»: caso contrário, o código executado numa compilação de pré-visualização poderia ler a chave na cache. Um novo valor termina a sessão de todos.

### O atalho para a parte 6

Se a CLI da Vercel estiver instalada e com sessão iniciada (`npm i -g vercel`, depois `vercel login`), um só comando configura o projeto. Execute-o na pasta do blog depois de este estar no GitHub (parte 4):

```bash
npx gitpress deploy
```

Pergunta o nome do projeto, um domínio, se tiver um (parte 8), e as duas coisas da parte 5. Cria o projeto, liga-o ao repositório e guarda as variáveis, entre elas um `NUXT_APP_SECRET` aleatório. `--dry-run` mostra os passos e não altera nada; o comando pode ser repetido sem risco. O próximo push compila o blog.

## Parte 7: Verificar que tudo funciona

| Verificação | Resultado esperado |
|---|---|
| Abrir o site público | os seus artigos, imagem de cabeçalho, menu |
| Procurar uma palavra do meio de um artigo | o artigo é encontrado |
| Iniciar sessão em `/admin/` | a lista de artigos |
| Criar um artigo como rascunho e guardar | um commit no repositório; o site público não muda e não é compilado de novo |
| Publicá-lo | a Vercel compila; alguns minutos depois o artigo está no site |
| Carregar uma imagem na biblioteca multimédia | a imagem aparece lá, como AVIF |
| Procurar na administração | encontra artigos publicados e rascunhos |

## Parte 8 (opcional): Um domínio próprio

1. Registe um domínio num agente de registo à sua escolha.
2. No projeto da Vercel: «Settings» → «Domains» → adicione o domínio. A Vercel mostra os registos DNS a introduzir no agente de registo.
3. Quando o domínio responder, introduza-o como endereço do blog nas opções da administração.
4. Remova o endereço `.vercel.app` de «Domains» se não quiser que o blog esteja acessível por dois endereços.

A administração muda-se com ele: está em `/admin/` do novo endereço. Se criou sozinha a sua GitHub App, a página de início de sessão que lá está mostra onde introduzir o novo endereço no GitHub. Caso contrário, nada muda na App.

## Mantê-lo atualizado

- **Atualizações automáticas:** um workflow no GitHub (`.github/workflows/update.yml`) verifica todos os dias. Uma nova versão do software ou uma falha de segurança corrigida é adotada de imediato, tudo o resto às segundas-feiras, e só se o blog ainda puder ser compilado com ela. Se uma atualização falhar, uma issue no repositório do blog avisa. Num repositório público, o GitHub desliga o workflow após 60 dias sem atividade; «Actions» → «Update» → «Enable workflow» volta a ligá-lo.
- **Nova versão do software:** a administração dá por ela. Quem tiver sessão iniciada vê um aviso com um botão; o botão sobe a versão no `package.json` do seu blog, e esse commit volta a compilar com ela o site público e a administração. À mão é `npm install nuxt-gitpress@latest` na pasta do seu blog, e depois commit e push.
- **Já não escreve:** no `package.json` do seu blog, mude `"build"` para `"gitpress generate"`, e em `vercel.json` acrescente `"outputDirectory": ".output/public"`. O site público continua sem a administração, e não fica nenhum servidor que possa envelhecer.
- **Trabalhar localmente:** `git pull` e depois `npm install`, para que o seu computador tenha a versão do software que o repositório indica. Para iniciar sessão localmente, copie `.env.example` para `.env` e preencha-o.
- **Um aspeto próprio:** copie a pasta `node_modules/nuxt-gitpress/themes/twenty-twenty-four` para o seu blog como `theme/` e indique-o em `nuxt.config.ts` (o comentário que lá está explica como). Em `theme/app/assets/css/main.css`, mude a linha `@source "../../../../../layers";` para `@source "../../../../node_modules/nuxt-gitpress/layers";`: diz à folha de estilos onde estão os componentes do software. A secção «Creating a theme» do README lista o que um tema fornece.

## Quando algo corre mal

| O que vê | Causa |
|---|---|
| `npm run dev` diz que «gitpress» não foi encontrado | `npm install` não foi executado na pasta do blog |
| A administração diz que não há nenhum repositório configurado, ou a compilação para com «No repository to save to» | o projeto na Vercel não está ligado ao repositório («Settings» → «Git»), ou foi compilado antes de o estar; ligue-o e implemente de novo |
| «Iniciar sessão com o GitHub» falha de imediato | «Enable Device Flow» está desativado na GitHub App, ou `NUXT_OAUTH_GITHUB_CLIENT_ID` falta ou está errado. Depois de alterar uma variável, implemente de novo |
| O início de sessão pede que permita o acesso ao repositório | a GitHub App não está instalada para o repositório do blog, ou a conta não pode escrever nele |
| Todos têm de iniciar sessão de novo depois de uma compilação | a Vercel esvaziou a sua cache de compilação; ver «Manter a sessão iniciada» na parte 6 |
| Os artigos não carregam na administração depois de acrescentar `trailingSlash` a `vercel.json` | remova-o: também redireciona os pedidos que a administração envia ao GitHub |
| Uma imagem acabada de carregar responde com 404 no site público | fica online com a próxima compilação, ou seja, quando algo publicado a usar |
| A pesquisa da administração diz que o índice não está disponível | `url` em `settings.yml` está vazio ou errado, ou o site público não foi compilado desde então |

## Blogs com dois projetos

Nos blogs montados anteriormente, a administração é um segundo projeto na Vercel com um endereço próprio, e a GitHub App tem um client secret. Um blog assim continua a funcionar tal como está, atualizações incluídas. Não é preciso alterar nada.
