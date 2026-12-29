# Montar um blogue, passo a passo

Do zero a um blogue a funcionar, com a sua própria administração. English version: [setup.md](setup.md).

No fim tens:

- um **repositório** no GitHub que guarda os teus textos, imagens e definições,
- um **site público**, servido como ficheiros estáticos,
- uma **administração** em `/admin/` do mesmo endereço, onde escreves e carregas ficheiros. [Experimenta uma](https://nuxt-gitpress.vercel.app/admin/) antes de começares: lá tudo pode ser alterado, nada é guardado.

Os passos usam o GitHub para o repositório e a Vercel para o alojamento, ambos no plano gratuito. A única coisa que custa dinheiro é um domínio próprio, e é opcional. Outros serviços de alojamento também servem, com mais trabalho da tua parte: o site público são simples ficheiros estáticos, a administração precisa de um serviço que execute Node (ver o README).

Os nomes de botões e menus aparecem aqui tal como o GitHub e a Vercel os mostram em inglês.

## O caminho curto: basta premir um botão

Sem terminal e sem nada para instalar. Três passos:

1. **Conta do GitHub:** se não tens nenhuma, cria uma em <https://github.com/signup>. É lá que ficam os teus textos e imagens.
2. **Conta da Vercel:** cria uma em <https://vercel.com/signup> com «Continue with GitHub»; o plano gratuito chama-se **Hobby**. A Vercel põe o teu blogue na internet. Também oferece GitLab e Bitbucket, mas a administração só funciona com o GitHub.
3. **O teu blogue:** [cria-o com este botão](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Escreve um nome à tua escolha em vez de `my-blog`, porque passa a fazer parte do endereço, e deixa o repositório **privado**. Depois espera até o blogue estar pronto. Os avisos amarelos pelo caminho não têm importância.

Se a Vercel perguntar que repositório queres importar, é porque perdeu o botão de vista enquanto a tua conta era criada: volta aqui e prime-o mais uma vez.

Abre agora o endereço do teu blogue com `/admin/` no fim. A administração guia-te na criação do acesso dela ao GitHub. Isso faz-se uma única vez; depois basta iniciares sessão.

Convém saber:

- **O endereço:** se o nome escolhido já estiver ocupado, a Vercel acrescenta-lhe uma palavra. Podes mudar o endereço no projeto da Vercel, em «Settings» → «Domains», de preferência antes de abrires a administração pela primeira vez. Mais tarde, a página de início de sessão mostra onde introduzir o novo endereço no GitHub.
- **Privado:** o repositório tem de ser privado. Contém os teus rascunhos e, no ficheiro `github-app.json`, a chave do teu acesso. O blogue em si é visível para toda a gente na mesma.
- **Se outra pessoa viu a chave:** abre a tua App no GitHub, em «Settings» → «Developer settings» → «GitHub Apps», gera um novo client secret e elimina o antigo. Depois coloca o novo em `github-app.json`. Apagar só o ficheiro não chega: a chave antiga fica no histórico do repositório.
- **Cópia de segurança:** a administração tem um botão para isso em «Ferramentas». Recebes um ficheiro ZIP com todos os textos, imagens e opções, sem a chave.
- **Blogues de uma organização:** a administração só cria o acesso na tua conta pessoal. Se o repositório pertencer a uma organização, segue o caminho manual.
- **Escrever com outras pessoas:** convida-as no repositório do GitHub, em «Settings» → «Collaborators». Elas abrem `/admin/` e iniciam sessão com a sua própria conta do GitHub; não têm de configurar nada. Se criaste o teu blogue com a versão 0.9.0, abre primeiro a tua App no GitHub e escolhe «Danger zone» → «Make public». O repositório continua privado.

## O caminho manual

Para as partes 2 a 4 tens de estar à vontade com um terminal; tudo o que vem depois acontece no navegador.

## O que precisas

| | Para quê |
|---|---|
| Um computador com [Node.js](https://nodejs.org) 22.5 ou posterior e [Git](https://git-scm.com) | criar o blogue e experimentá-lo localmente |
| Um endereço de e-mail | as duas contas |
| Opcional: a exportação de um blogue WordPress | trazer um blogue existente (parte 3) |

Verifica os dois programas num terminal:

```bash
node --version
git --version
```

## Parte 1: A conta do GitHub

1. Abre <https://github.com/signup> e cria uma conta. O nome da conta aparece no endereço do teu repositório, não no blogue.
2. Confirma o endereço de e-mail.
3. Ativa a autenticação de dois fatores («Settings» → «Password and authentication»). Quem entrar nesta conta pode alterar o blogue.

Se várias pessoas escreverem para o blogue, cada uma precisa de uma conta própria. São convidadas na parte 6.

## Parte 2: Criar o blogue no teu computador

1. Cria o teu blogue. `myblog` é o nome da pasta em que ele é colocado; usa letras minúsculas, algarismos e hífenes:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Isto cria a pasta `myblog` com tudo o que um blogue precisa, preenchida com o conteúdo de exemplo.

2. Instala o software. O teu blogue indica-o como dependência no seu `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Inicia-o:

   ```bash
   npm run dev
   ```

   A administração está em <http://localhost:3200>; `npm run dev:public` mostra aí o blogue em vez dela. Enquanto não houver um repositório configurado, a administração só mostra o conteúdo e não guarda. Para o servidor com Ctrl+C.

4. Torna-o teu:

   | Ficheiro | O que alterar |
   |---|---|
   | `content/settings.yml` | título, subtítulo, menu, canais, rodapé. Deixa `url` vazio até saberes o endereço do site (parte 6). |
   | `nuxt.config.ts` | `defaultLocale`: a língua do blogue (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`, `ar`) |
   | `public/images/` | imagem de cabeçalho e ícone; os seus caminhos estão em `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | apaga os exemplos que não queres |

   O README do software descreve cada ficheiro e cada campo.

## Parte 3 (opcional): Trazer um blogue WordPress

1. No WordPress: «Ferramentas» → «Exportar» → «Todo o conteúdo» → «Descarregar ficheiro de exportação». Recebes um ficheiro XML.
2. Na administração do teu novo blogue, abre «Ferramentas» → «Importar um blogue» e escolhe o ficheiro. Vês o que ele contém; depois inicia a importação.

O GitHub faz o resto: vai buscar as imagens ao blogue antigo, converte-as e põe tudo no teu novo blogue de uma só vez. Isso demora minutos num blogue pequeno e horas num com milhares de imagens; entretanto, podes fechar a janela. Deixa o blogue antigo online até a importação terminar. Se parar a meio, «Continuar» retoma onde parou.

### Por comando

Também podes importar no teu próprio computador, por exemplo se o blogue antigo já estiver offline e tiveres uma cópia dos seus ficheiros.

1. Obtém o ficheiro de exportação como descrito acima.
2. Copia a pasta `wp-content/uploads` do servidor do blogue antigo para o teu computador (por SFTP ou através do gestor de ficheiros do teu serviço de alojamento). Se o blogue antigo ainda estiver online, podes saltar este passo e escrever abaixo `--fetch` em vez de `--uploads caminho/para/uploads`.
3. Remove os artigos e as páginas de exemplo (`content/posts/*`, `content/pages/*`), a não ser que os queiras manter.
4. Na pasta do teu blogue, vê primeiro o que aconteceria e depois importa:

   ```bash
   npm run import -- caminho/para/export.xml --uploads caminho/para/uploads --dry-run
   npm run import -- caminho/para/export.xml --uploads caminho/para/uploads
   ```

### O que a importação faz

- Os artigos e as páginas passam a ser ficheiros Markdown. Um artigo mantém o seu número, a não ser que outro artigo aqui já o tenha; o seu endereço fica como era: a importação lê na exportação como o blogue antigo construía os endereços e escreve-o em `content/settings.yml` (`permalinks`). Um endereço que não pode manter fica em `content/redirects.yml` e é reencaminhado para o novo. Se o blogue antigo listava as categorias ou as etiquetas sob outras palavras que não `/category/` e `/tag/`, acrescenta `--category-base <palavra>` ou `--tag-base <palavra>` ao comando. As ligações entre os teus artigos, para páginas, categorias e etiquetas são reescritas com os novos endereços.
- Os rascunhos e as entradas privadas e agendadas passam a ser rascunhos, tal como os artigos com palavra-passe. Os artigos fixos passam a ser artigos afixados.
- As categorias mantêm a sua árvore (`content/categories.yml`); as etiquetas são trazidas tal como estão.
- Cada ficheiro da biblioteca multimédia é copiado para `public/uploads/<ano>/<mês>/`. JPEG, PNG e WebP são convertidos para AVIF e recebem versões mais estreitas para ecrãs pequenos, exatamente como acontece num carregamento na administração. Com `--keep-originals` os ficheiros ficam no seu formato e só recebem as versões mais estreitas.
- As miniaturas que o WordPress gerou (`foto-300x200.jpg`) não são trazidas; as referências a elas levam ao original. Se um original tiver desaparecido, a miniatura mais larga ocupa o seu lugar.
- Nada do que já existe é substituído. Se a execução for interrompida, volta a iniciá-la: continua onde parou. Com milhares de imagens a conversão demora algum tempo.

### O que não faz

- Comentários, utilizadores, menus, widgets e definições do tema não são importados. Constrói o menu em `content/settings.yml` e a barra lateral em `content/sidebar/`.
- Os shortcodes de plugins (formulários, sliders e semelhantes) ficam no texto tal como estão. `[caption]` e `[gallery]` são convertidos.
- Os leitores incorporados passam a ser uma simples ligação para o vídeo.

Depois lê `.data/import-report.txt`: lista os ficheiros em falta, os textos com shortcodes que sobraram e tudo o que foi ignorado. A seguir inicia o blogue (`npm run dev`) e percorre-o.

Se o blogue antigo tinha um esquema de endereços diferente de `/<número>/<slug>/`, as ligações antigas de outros sites deixam de encontrar os artigos. Os redirecionamentos para elas são assunto do serviço de alojamento (na Vercel: `redirects` em `vercel.json`).

## Parte 4: Pôr o blogue no seu próprio repositório

A pasta do teu blogue passa a ser um repositório. Guarda o teu conteúdo e alguns pequenos ficheiros de configuração; o software não faz parte dele, é apenas indicado em `package.json`.

1. No GitHub: «+» → «New repository». Dá-lhe um nome, escolhe **Private** ou Public e cria-o **sem** README, `.gitignore` nem licença. Um repositório privado guarda só para ti os rascunhos e o histórico dos teus textos.
2. Num terminal, na pasta do teu blogue:

   ```bash
   git init -b main
   git add .
   git commit -m "Início do blogue"
   git remote add origin https://github.com/<conta>/<repositório>.git
   git push -u origin main
   ```

   No primeiro push, o Git pede que inicies sessão. Do lado do GitHub isso é uma janela do navegador ou um token de acesso pessoal, não a tua palavra-passe.

Um repositório no GitHub deve ficar abaixo de cerca de 1 GB, e um ficheiro individual abaixo de 100 MB. Um blogue com muitos milhares de imagens pode chegar lá; `--keep-originals` torna-o maior.

## Parte 5: A GitHub App para iniciar sessão

**O repositório é privado e pertence à tua conta pessoal? Então salta esta parte.** A administração cria a App sozinha quando a abres pela primeira vez.

A administração identifica as pessoas através do GitHub e guarda com as permissões delas. Para isso precisa de uma GitHub App, criada uma única vez na conta a que pertence o repositório do blogue. Não há nenhuma palavra-passe nem segredo para copiar.

1. No GitHub: a tua imagem → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: qualquer nome que esteja livre, por exemplo o nome do teu blogue. «Homepage URL»: um endereço qualquer, por exemplo o do teu repositório.
3. «Callback URL» / «Redirect URI»: deixa vazio. Deixa «Expire user authorization tokens» ativado.
4. «Enable Device Flow»: **ativa-o**. Permite iniciar sessão introduzindo um código curto no GitHub.
5. «Webhook»: desativa «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**, «Commit statuses»: **Read-only**. Com o segundo, a administração consegue dizer quando uma alteração está em linha. Mais nada.
7. «Where can this GitHub App be installed?»: «Any account». Cria a app.
8. Na página da app, anota duas coisas: o **Client ID** e o **nome que está no endereço dela**, a última parte de `github.com/apps/<nome>` («Public link»). Nenhum dos dois é secreto.
9. «Install App» → instala-a para a tua conta, «Only select repositories» → o repositório do blogue.

## Parte 6: O blogue na Vercel

Um único projeto contém as duas coisas: o site público e, em `/admin/`, a administração.

1. Abre <https://vercel.com/signup>, escolhe o plano **Hobby** e «Continue with GitHub». Permite que a Vercel veja o repositório do teu blogue (só esse é necessário).
2. «Add New…» → «Project» → importa o repositório do blogue.
3. «Project Name»: por exemplo `myblog`; passa a fazer parte do endereço. Deixa as definições de compilação como estão: o ficheiro `vercel.json` do teu blogue diz como compilar.
4. «Environment Variables»: introduz os dois valores da parte 5. Se a saltaste, não introduzas nada.

   | Variável | Valor |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | o Client ID da GitHub App |
   | `NUXT_EDITOR_APP_NAME` | o nome que está no endereço da GitHub App |

   Em que repositório está o blogue, a compilação fica a saber pela Vercel.

5. «Deploy». A compilação instala o software, constrói o site e a administração e demora alguns minutos; um blogue importado grande demora mais.
6. O blogue está agora em `https://<nome do projeto>.vercel.app`. Abre `https://<nome do projeto>.vercel.app/admin/` e escolhe «Iniciar sessão com o GitHub»: a administração mostra um código, introdu-lo no GitHub e a janela continua sozinha. O GitHub indica também um local de onde vem o pedido, por exemplo Ashburn: é o do servidor do blogue, não o teu. Entra quem puder escrever no repositório do blogue. Introduz apenas um código que tenhas acabado de pedir, nunca um que alguém te enviou: quem o pediu ficaria com a sessão iniciada com as tuas permissões.
7. Na administração, «Opções»: introduz o endereço do blogue e guarda. As páginas precisam dele para o seu endereço canónico e para as imagens mostradas quando uma ligação é partilhada.

Guardar na administração é um commit, e cada commit que muda algo visível publica o blogue de novo. Um rascunho ou uma imagem carregada, por si só, não. A própria administração só é compilada de novo quando o software, o tema ou as opções mudam.

**Mais pessoas a escrever:** no repositório do blogue, «Settings» → «Collaborators» → «Add people». Iniciam sessão com a sua própria conta do GitHub. A variável `NUXT_EDITOR_ALLOWED_USERS` (nomes de conta, separados por vírgulas) restringe ainda mais o acesso.

**Manter a sessão iniciada:** a chave que sela o início de sessão é gerada pela compilação e guardada na cache de compilação da Vercel. Se a Vercel esvaziar essa cache, todos têm de iniciar sessão mais uma vez. Para o evitar, define a variável `NUXT_APP_SECRET` com uma cadeia aleatória de pelo menos 32 caracteres, por exemplo a obtida com `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Se o repositório do blogue for público, define-a em qualquer caso, apenas para o ambiente «Production»: caso contrário, o código executado numa compilação de pré-visualização poderia ler a chave na cache. Um novo valor termina a sessão de todos.

### O atalho para a parte 6

Se a CLI da Vercel estiver instalada e com sessão iniciada (`npm i -g vercel`, depois `vercel login`), um só comando configura o projeto. Executa-o na pasta do blogue depois de este estar no GitHub (parte 4):

```bash
npx gitpress deploy
```

Pergunta o nome do projeto, um domínio, se tiveres um (parte 8), e as duas coisas da parte 5. Cria o projeto, liga-o ao repositório e guarda as variáveis, entre elas um `NUXT_APP_SECRET` aleatório. `--dry-run` mostra os passos e não altera nada; o comando pode ser repetido sem risco. O próximo push compila o blogue.

## Parte 7: Verificar que tudo funciona

| Verificação | Resultado esperado |
|---|---|
| Abrir o site público | os teus artigos, imagem de cabeçalho, menu |
| Procurar uma palavra do meio de um artigo | o artigo é encontrado |
| Iniciar sessão em `/admin/` | a lista de artigos |
| Criar um artigo como rascunho e guardar | um commit no repositório; o site público não muda e não é compilado de novo |
| Publicá-lo | a Vercel compila; alguns minutos depois o artigo está no site |
| Carregar uma imagem na biblioteca multimédia | a imagem aparece lá, como AVIF |
| Procurar na administração | encontra artigos publicados e rascunhos |

## Parte 8 (opcional): Um domínio próprio

1. Regista um domínio num agente de registo à tua escolha.
2. No projeto da Vercel: «Settings» → «Domains» → adiciona o domínio. A Vercel mostra os registos DNS a introduzir no agente de registo.
3. Quando o domínio responder, introduz-o como endereço do blogue nas opções da administração.
4. Remove o endereço `.vercel.app` de «Domains» se não quiseres que o blogue esteja acessível por dois endereços.

A administração muda-se com ele: está em `/admin/` do novo endereço. Se criou sozinha a sua GitHub App, a página de início de sessão que lá está mostra onde introduzir o novo endereço no GitHub. Caso contrário, nada muda na App.

## Mantê-lo atualizado

- **Atualizações automáticas:** um workflow no GitHub (`.github/workflows/update.yml`) verifica todos os dias. Uma nova versão do software ou uma falha de segurança corrigida é adotada de imediato, tudo o resto às segundas-feiras, e só se o blogue ainda puder ser compilado com ela. Se uma atualização falhar, uma issue no repositório do blogue avisa. Num repositório público, o GitHub desliga o workflow após 60 dias sem atividade; “Actions” → “Update” → “Enable workflow” volta a ligá-lo.
- **Nova versão do software:** a administração dá por ela. Quem tiver sessão iniciada vê um aviso com um botão; o botão sobe a versão no `package.json` do teu blogue, e esse commit volta a compilar com ela o site público e a administração. À mão é `npm install nuxt-gitpress@latest` na pasta do teu blogue, e depois commit e push.
- **Já não escreves:** no `package.json` do teu blogue, muda `"build"` para `"gitpress generate"`, e em `vercel.json` acrescenta `"outputDirectory": ".output/public"`. O site público continua sem a administração, e não fica nenhum servidor que possa envelhecer.
- **Trabalhar localmente:** `git pull` e depois `npm install`, para que o teu computador tenha a versão do software que o repositório indica. Para iniciar sessão localmente, copia `.env.example` para `.env` e preenche-o.
- **Um aspeto próprio:** copia a pasta `node_modules/nuxt-gitpress/themes/twenty-twenty-four` para o teu blogue como `theme/` e indica-o em `nuxt.config.ts` (o comentário que lá está explica como). Em `theme/app/assets/css/main.css`, muda a linha `@source "../../../../../layers";` para `@source "../../../../node_modules/nuxt-gitpress/layers";`: diz à folha de estilos onde estão os componentes do software. A secção «Creating a theme» do README lista o que um tema fornece.

## Quando algo corre mal

| O que vês | Causa |
|---|---|
| `npm run dev` diz que «gitpress» não foi encontrado | `npm install` não foi executado na pasta do blogue |
| A administração diz que não há nenhum repositório configurado, ou a compilação para com «No repository to save to» | o projeto na Vercel não está ligado ao repositório («Settings» → «Git»), ou foi compilado antes de o estar; liga-o e implementa de novo |
| «Iniciar sessão com o GitHub» falha de imediato | «Enable Device Flow» está desativado na GitHub App, ou `NUXT_OAUTH_GITHUB_CLIENT_ID` falta ou está errado. Depois de alterar uma variável, implementa de novo |
| O início de sessão pede que permitas o acesso ao repositório | a GitHub App não está instalada para o repositório do blogue, ou a conta não pode escrever nele |
| Todos têm de iniciar sessão de novo depois de uma compilação | a Vercel esvaziou a sua cache de compilação; ver «Manter a sessão iniciada» na parte 6 |
| Os artigos não carregam na administração depois de acrescentar `trailingSlash` a `vercel.json` | remove-o: também redireciona os pedidos que a administração envia ao GitHub |
| Uma imagem acabada de carregar responde com 404 no site público | fica em linha com a próxima compilação, ou seja, quando algo publicado a usar |
| A pesquisa da administração diz que o índice não está disponível | `url` em `settings.yml` está vazio ou errado, ou o site público não foi compilado desde então |

## Blogues com dois projetos

Nos blogues montados anteriormente, a administração é um segundo projeto na Vercel com um endereço próprio, e a GitHub App tem um client secret. Um blogue assim continua a funcionar tal como está, atualizações incluídas. Não é preciso alterar nada.
