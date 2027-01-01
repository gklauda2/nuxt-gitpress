# Como criar um blog, passo a passo

Do zero a um blog funcionando, com a sua própria administração.

Em outros idiomas: [English](setup.md) · [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md) · [العربية](setup.ar.md) · [Türkçe](setup.tr.md) · [Română](setup.ro.md) · [עברית](setup.he.md) · [日本語](setup.ja.md) · [简体中文](setup.zh.md) · [繁體中文](setup.zh-hant.md) · [한국어](setup.ko.md) · [Русский](setup.ru.md) · [Українська](setup.uk.md) · [Ελληνικά](setup.el.md). As versões em inglês e alemão são mantidas pelo autor; as outras são traduções automáticas que ainda não foram revisadas por falantes nativos. Em caso de divergência, vale a versão em inglês.

No final, você terá:

- um **repositório** no GitHub que guarda os seus textos, imagens e configurações,
- um **site público**, servido como arquivos estáticos,
- uma **administração** em `/admin/` no mesmo endereço, onde você escreve e envia arquivos. [Experimente uma](https://nuxt-gitpress.vercel.app/admin/) antes de começar: lá é possível alterar tudo, e nada é salvo.

Os passos usam o GitHub para o repositório e a Vercel para a hospedagem, ambos no plano gratuito. A única coisa que custa dinheiro é um domínio próprio, e ele é opcional. Outras hospedagens também funcionam, com mais trabalho da sua parte: o site público é feito de simples arquivos estáticos, e a administração precisa de uma hospedagem que execute Node (veja o README).

Os nomes de botões e menus aparecem aqui em inglês, como o GitHub e a Vercel os mostram.

## O caminho curto: com o clique de um botão

Sem terminal e sem nada para instalar. Três passos:

1. **Conta do GitHub:** se você ainda não tem uma, crie em <https://github.com/signup>. É lá que ficam os seus textos e imagens.
2. **Conta da Vercel:** crie uma em <https://vercel.com/signup> com “Continue with GitHub”; o plano gratuito se chama **Hobby**. A Vercel coloca o seu blog no ar. Ela também oferece GitLab e Bitbucket, mas a administração só funciona com o GitHub.
3. **O seu blog:** [crie-o com este botão](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgklauda2%2Fgitpress-starter&project-name=my-blog&repository-name=my-blog). Digite um nome à sua escolha no lugar de `my-blog`, pois ele passa a fazer parte do endereço, e deixe o repositório **privado**. Depois, espere até o blog ficar pronto. Os avisos amarelos no caminho não têm importância.

Se a Vercel perguntar qual repositório você quer importar, é porque ela perdeu o botão de vista enquanto a sua conta era criada: volte aqui e clique nele mais uma vez.

Agora abra o endereço do seu blog com `/admin/` no final. A administração orienta você na criação do acesso dela ao GitHub. Isso acontece uma única vez; depois, basta fazer login.

É bom saber:

- **O endereço:** se o nome escolhido já estiver em uso, a Vercel acrescenta uma palavra a ele. Você pode mudar o endereço no projeto da Vercel, em “Settings” → “Domains”, de preferência antes de abrir a administração pela primeira vez. Se mudar depois, a tela de login mostra onde informar o novo endereço no GitHub.
- **Privado:** o repositório precisa ser privado. Ele guarda os seus rascunhos e, no arquivo `github-app.json`, a chave do seu acesso. O blog em si continua visível para todos.
- **Se outra pessoa viu a chave:** abra o seu App no GitHub, em “Settings” → “Developer settings” → “GitHub Apps”, gere um novo client secret e exclua o antigo. Depois, coloque o novo em `github-app.json`. Excluir só o arquivo não basta: a chave antiga continua no histórico do repositório.
- **Backup:** a administração tem um botão para isso em “Ferramentas”. Você recebe um arquivo ZIP com todos os textos, imagens e configurações, sem a chave.
- **Blogs de uma organização:** a administração só cria o acesso na sua conta pessoal. Se o repositório pertencer a uma organização, siga o caminho manual.
- **Escrever com outras pessoas:** convide-as no repositório do GitHub, em “Settings” → “Collaborators”. Elas abrem `/admin/` e fazem login com a própria conta do GitHub; não precisam configurar nada. Se você criou o seu blog com a versão 0.9.0, primeiro abra o seu App no GitHub e escolha “Danger zone” → “Make public”. O repositório continua privado.

## O caminho manual

Para as partes 2 a 4, você precisa ter familiaridade com o terminal; tudo o que vem depois acontece no navegador.

## Do que você precisa

| | Para quê |
|---|---|
| Um computador com [Node.js](https://nodejs.org) 22.5 ou posterior e [Git](https://git-scm.com) | criar o blog e testá-lo localmente |
| Um endereço de e-mail | as duas contas |
| Opcional: a exportação de um blog do WordPress | importar um blog existente (parte 3) |

Verifique os dois programas em um terminal:

```bash
node --version
git --version
```

## Parte 1: A conta do GitHub

1. Abra <https://github.com/signup> e crie uma conta. O nome da conta aparece no endereço do seu repositório, não no blog.
2. Confirme o endereço de e-mail.
3. Ative a autenticação de dois fatores (“Settings” → “Password and authentication”). Quem conseguir entrar nesta conta pode alterar o blog.

Se várias pessoas escrevem para o blog, cada uma precisa da própria conta. Elas são convidadas na parte 6.

## Parte 2: Criar o blog no seu computador

1. Crie o seu blog. `myblog` é o nome da pasta em que ele fica; use letras minúsculas, números e hifens:

   ```bash
   npx nuxt-gitpress new myblog
   ```

   Isso cria a pasta `myblog` com tudo o que um blog precisa, já com o conteúdo de exemplo.

2. Instale o software. O seu blog o indica como dependência no `package.json`:

   ```bash
   cd myblog
   npm install
   ```

3. Inicie-o:

   ```bash
   npm run dev
   ```

   A administração fica em <http://localhost:3200>; `npm run dev:public` mostra o blog no lugar dela. Enquanto não houver um repositório configurado, a administração só mostra o conteúdo e não salva. Encerre o servidor com Ctrl+C.

4. Deixe-o com a sua cara:

   | Arquivo | O que alterar |
   |---|---|
   | `content/settings.yml` | título, descrição, menu, canais, rodapé. Deixe `url` vazio até saber o endereço do site (parte 6). |
   | `nuxt.config.ts` | `defaultLocale`: o idioma do blog (`en`, `de`, `vi`, `zh` …) |
   | `public/images/` | imagem do cabeçalho e ícone; os caminhos deles estão em `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | exclua os exemplos que você não quiser |

   O README do software descreve cada arquivo e cada campo.

## Parte 3 (opcional): Importar um blog do WordPress

1. No WordPress: “Ferramentas” → “Exportar” → “Todo conteúdo” → “Download do arquivo de exportação”. Você recebe um arquivo XML.
2. Na administração do seu novo blog, abra “Ferramentas” → “Importar um blog” e escolha o arquivo. Você vê o que há nele; depois, inicie a importação.

O GitHub faz o resto: busca as imagens no blog antigo, converte-as e coloca tudo no seu novo blog de uma só vez. Isso leva minutos em um blog pequeno e horas em um com milhares de imagens; enquanto isso, você pode fechar a janela. Deixe o blog antigo no ar até a importação terminar. Se ela parar no meio, “Continuar” retoma de onde parou.

### Por linha de comando

Você também pode importar no seu próprio computador, por exemplo se o blog antigo já estiver fora do ar e você tiver uma cópia dos arquivos dele.

1. Obtenha o arquivo de exportação como descrito acima.
2. Copie a pasta `wp-content/uploads` do servidor do blog antigo para o seu computador (por SFTP ou pelo gerenciador de arquivos da sua hospedagem). Se o blog antigo ainda estiver no ar, você pode pular este passo e escrever `--fetch` no lugar de `--uploads caminho/para/uploads` abaixo.
3. Remova os posts e as páginas de exemplo (`content/posts/*`, `content/pages/*`), a não ser que queira mantê-los.
4. Na pasta do seu blog, primeiro veja o que aconteceria e depois importe:

   ```bash
   npm run import -- caminho/para/export.xml --uploads caminho/para/uploads --dry-run
   npm run import -- caminho/para/export.xml --uploads caminho/para/uploads
   ```

### O que a importação faz

- Os posts e as páginas viram arquivos Markdown. Um post mantém o seu número, a não ser que outro post daqui já o tenha; o endereço continua o mesmo: a importação lê na exportação como o blog antigo montava os endereços e grava isso em `content/settings.yml` (`permalinks`). Um endereço que não pode ser mantido entra em `content/redirects.yml` e é redirecionado para o novo. Se o blog antigo listava as categorias ou as tags com palavras diferentes de `/category/` e `/tag/`, acrescente `--category-base <palavra>` ou `--tag-base <palavra>` ao comando. Os links entre os seus posts e para páginas, categorias e tags são reescritos com os novos endereços.
- Rascunhos e itens privados e agendados viram rascunhos, assim como os posts com senha. Os posts fixos continuam fixos.
- As categorias mantêm a sua árvore (`content/categories.yml`); as tags são importadas como estão.
- Cada arquivo da biblioteca de mídia é copiado para `public/uploads/<ano>/<mês>/`. JPEG, PNG e WebP são convertidos para AVIF e ganham versões mais estreitas para telas pequenas, exatamente como acontece em um envio pela administração. Com `--keep-originals`, os arquivos ficam no próprio formato e só ganham as versões mais estreitas.
- As miniaturas geradas pelo WordPress (`foto-300x200.jpg`) não são importadas; as referências a elas levam ao original. Se um original não existir mais, a miniatura mais larga fica no lugar dele.
- Nada do que já existe é sobrescrito. Se a execução for interrompida, inicie-a de novo: ela continua de onde parou. Com milhares de imagens, a conversão demora um pouco.

### O que ela não faz

- Comentários, usuários, menus, widgets e configurações do tema não são importados. Monte o menu em `content/settings.yml` e a barra lateral em `content/sidebar/`.
- Os shortcodes de plugins (formulários, sliders e similares) ficam no texto como estão. `[caption]` e `[gallery]` são convertidos.
- Os players incorporados viram um simples link para o vídeo.

Depois, leia `.data/import-report.txt`: ele lista os arquivos que faltam, os textos com shortcodes que sobraram e tudo o que foi ignorado. Em seguida, inicie o blog (`npm run dev`) e confira o resultado.

Se o blog antigo tinha uma estrutura de endereços diferente de `/<número>/<slug>/`, os links antigos de outros sites não encontrarão mais os posts. Os redirecionamentos para eles ficam por conta da hospedagem (na Vercel: `redirects` em `vercel.json`).

## Parte 4: Colocar o blog no próprio repositório

A pasta do seu blog vira um repositório. Ele guarda o seu conteúdo e alguns pequenos arquivos de configuração; o software não faz parte dele, só é indicado no `package.json`.

1. No GitHub: “+” → “New repository”. Dê um nome a ele, escolha **Private** ou Public e crie-o **sem** README, `.gitignore` ou licença. Em um repositório privado, os rascunhos e o histórico dos seus textos ficam só para você.
2. Em um terminal, na pasta do seu blog:

   ```bash
   git init -b main
   git add .
   git commit -m "Início do blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   No primeiro push, o Git pede que você faça login. No caso do GitHub, isso é uma janela do navegador ou um token de acesso pessoal, não a sua senha.

Um repositório no GitHub deve ficar abaixo de cerca de 1 GB, e um arquivo individual, abaixo de 100 MB. Um blog com muitos milhares de imagens pode chegar a isso; `--keep-originals` o deixa maior.

## Parte 5: O GitHub App para fazer login

**O repositório é privado e pertence à sua conta pessoal? Então pule esta parte.** A própria administração cria o App quando você a abre pela primeira vez.

A administração autentica as pessoas pelo GitHub e salva com as permissões delas. Para isso, ela precisa de um GitHub App, criado uma única vez na conta que é dona do repositório do blog. Não há nenhuma senha ou segredo para copiar.

1. No GitHub: a sua foto → “Settings” → “Developer settings” → “GitHub Apps” → “New GitHub App”.
2. “GitHub App name”: qualquer nome disponível, por exemplo o nome do seu blog. “Homepage URL”: qualquer endereço, por exemplo o do seu repositório.
3. “Callback URL” / “Redirect URI”: deixe em branco. Deixe “Expire user authorization tokens” ativado.
4. “Enable Device Flow”: **ative**. Isso permite fazer login digitando um código curto no GitHub.
5. “Webhook”: desative “Active”.
6. “Permissions” → “Repository permissions” → “Contents”: **Read and write**, “Commit statuses”: **Read-only**. Com a segunda, a administração consegue avisar quando uma alteração está no ar. Não conceda mais nada.
7. “Where can this GitHub App be installed?”: “Any account”. Crie o App.
8. Na página do App, anote duas coisas: o **Client ID** e o **nome que aparece no endereço dele**, a última parte de `github.com/apps/<nome>` (“Public link”). Nenhum dos dois é segredo.
9. “Install App” → instale-o na sua conta, “Only select repositories” → o repositório do blog.

## Parte 6: O blog na Vercel

Um único projeto contém as duas coisas: o site público e, em `/admin/`, a administração.

1. Abra <https://vercel.com/signup>, escolha o plano **Hobby** e “Continue with GitHub”. Permita que a Vercel veja o repositório do seu blog (só ele é necessário).
2. “Add New…” → “Project” → importe o repositório do blog.
3. “Project Name”: por exemplo `myblog`; ele passa a fazer parte do endereço. Deixe as configurações de build como estão: o arquivo `vercel.json` do seu blog diz como gerar o site.
4. “Environment Variables”: informe os dois valores da parte 5. Se você a pulou, não informe nada.

   | Variável | Valor |
   |---|---|
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | o Client ID do GitHub App |
   | `NUXT_EDITOR_APP_NAME` | o nome que aparece no endereço do GitHub App |

   Em qual repositório o blog está, o build descobre pela Vercel.

5. “Deploy”. O build instala o software, gera o site e a administração e leva alguns minutos; um blog importado grande demora mais.
6. O blog agora está em `https://<project name>.vercel.app`. Abra `https://<project name>.vercel.app/admin/` e escolha “Fazer login com o GitHub”: a administração mostra um código, você o digita no GitHub e a janela continua sozinha. O GitHub mostra um local de onde vem a solicitação, por exemplo Ashburn: é o do servidor do seu blog, não o seu. Entra quem tem permissão de escrita no repositório do blog. Digite somente um código que você acabou de solicitar, nunca um que alguém enviou a você: quem o solicitou entraria com as suas permissões.
7. Na administração, “Configurações”: informe o endereço do blog e salve. As páginas precisam dele para o endereço canônico e para as imagens que aparecem quando um link é compartilhado.

Salvar na administração é um commit, e cada commit que muda algo visível publica o blog novamente. Um rascunho ou uma imagem enviada, por si só, não. A própria administração só é gerada de novo quando o software, o tema ou as configurações mudam.

**Mais pessoas escrevendo:** no repositório do blog, “Settings” → “Collaborators” → “Add people”. Elas fazem login com a própria conta do GitHub. A variável `NUXT_EDITOR_ALLOWED_USERS` (nomes de conta separados por vírgulas) restringe ainda mais o acesso.

**Quem pode publicar:** no plano gratuito, a Vercel só gera um blog de um repositório privado quando a alteração vem do proprietário do projeto. Por isso, no começo só você pode publicar: as outras pessoas salvam rascunhos, e você os coloca no ar. Em “Configurações” → “Publicação”, você, e somente você, pode permitir que todas as pessoas que escrevem aqui publiquem. Todas as alterações passam então a ser salvas no seu nome; no repositório continua registrado quem realmente as fez. Quem pode gravar no repositório também poderia mudar essa configuração diretamente no GitHub, por isso convide apenas pessoas de confiança.

**Continuar conectado:** a chave que sela o login é gerada pelo build e guardada no cache de build da Vercel. Se a Vercel esvaziar esse cache, todos precisam fazer login mais uma vez. Para evitar isso, defina a variável `NUXT_APP_SECRET` com uma sequência aleatória de pelo menos 32 caracteres, por exemplo a gerada por `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Se o repositório do blog for público, defina-a de qualquer forma, somente para o ambiente “Production”: caso contrário, um código executado em um build de preview poderia ler a chave no cache. Um novo valor desconecta todo mundo.

### O atalho para a parte 6

Se a CLI da Vercel estiver instalada e com login feito (`npm i -g vercel`, depois `vercel login`), um único comando configura o projeto. Execute-o na pasta do blog depois que ele estiver no GitHub (parte 4):

```bash
npx gitpress deploy
```

Ele pergunta o nome do projeto, um domínio, se você tiver um (parte 8), e as duas coisas da parte 5. Ele cria o projeto, conecta-o ao repositório e salva as variáveis, entre elas um `NUXT_APP_SECRET` aleatório. `--dry-run` mostra os passos e não altera nada; executar o comando de novo não traz risco. O próximo push gera o blog.

## Parte 7: Verificar se tudo funciona

| Verificação | Resultado esperado |
|---|---|
| Abrir o site público | os seus posts, a imagem do cabeçalho, o menu |
| Pesquisar uma palavra do meio de um post | o post é encontrado |
| Fazer login em `/admin/` | a lista de posts |
| Criar um post como rascunho e salvar | um commit no repositório; o site público não muda e não é gerado novamente |
| Publicá-lo | a Vercel gera o site; alguns minutos depois, o post está no ar |
| Enviar uma imagem na biblioteca de mídia | a imagem aparece lá, em AVIF |
| Pesquisar na administração | encontra posts publicados e rascunhos |

## Parte 8 (opcional): Um domínio próprio

1. Registre um domínio em um serviço de registro à sua escolha.
2. No projeto da Vercel: “Settings” → “Domains” → adicione o domínio. A Vercel mostra os registros DNS que você deve informar no serviço de registro.
3. Quando o domínio responder, informe-o como endereço do blog nas configurações da administração.
4. Remova o endereço `.vercel.app` de “Domains” se não quiser que o blog seja acessível por dois endereços.

A administração acompanha a mudança: ela fica em `/admin/` no novo endereço. Se ela mesma criou o seu GitHub App, a tela de login de lá mostra onde informar o novo endereço no GitHub. Caso contrário, nada muda no App.

## Como manter o blog atualizado

- **Atualizações automáticas:** um workflow no GitHub (`.github/workflows/update.yml`) verifica todos os dias. Uma nova versão do software ou uma falha de segurança corrigida é adotada na hora, e todo o resto, às segundas-feiras, e somente se ainda for possível gerar o blog com ela. Se uma atualização falhar, uma issue no repositório do blog avisa. Em um repositório público, o GitHub desativa o workflow após 60 dias sem atividade; “Actions” → “Update” → “Enable workflow” o ativa de novo.
- **Nova versão do software:** a administração percebe sozinha. Quem está conectado vê um aviso com um botão; o botão atualiza a versão no `package.json` do seu blog, e esse commit gera novamente o site público e a administração com ela. Manualmente, é `npm install nuxt-gitpress@latest` na pasta do seu blog e depois commit e push.
- **Quando você parar de escrever:** no `package.json` do seu blog, mude `"build"` para `"gitpress generate"` e, em `vercel.json`, acrescente `"outputDirectory": ".output/public"`. O site público continua sem a administração, e não sobra nenhum servidor que possa ficar desatualizado.
- **Trabalhar localmente:** `git pull` e depois `npm install`, para que o seu computador tenha a versão do software que o repositório indica. Para fazer login localmente, copie `.env.example` para `.env` e preencha-o.
- **Um visual próprio:** copie a pasta `node_modules/nuxt-gitpress/themes/twenty-twenty-four` para o seu blog como `theme/` e indique-a em `nuxt.config.ts` (o comentário que está lá explica como). Em `theme/app/assets/css/main.css`, mude a linha `@source "../../../../../layers";` para `@source "../../../../node_modules/nuxt-gitpress/layers";`: ela diz à folha de estilos onde estão os componentes do software. A seção “Creating a theme” do README lista o que um tema fornece.

## Quando algo dá errado

| O que você vê | Causa |
|---|---|
| `npm run dev` diz que “gitpress” não foi encontrado | `npm install` não foi executado na pasta do blog |
| A administração diz que nenhum repositório está configurado, ou o build para com “No repository to save to” | o projeto na Vercel não está conectado ao repositório (“Settings” → “Git”), ou o build foi feito antes disso; conecte-o e faça o deploy de novo |
| “Fazer login com o GitHub” falha na hora | “Enable Device Flow” está desativado no GitHub App, ou `NUXT_OAUTH_GITHUB_CLIENT_ID` está faltando ou incorreto. Depois de alterar uma variável, faça o deploy de novo |
| O login pede que você permita o acesso ao repositório | o GitHub App não está instalado no repositório do blog, ou a conta não tem permissão de escrita nele |
| Todos precisam fazer login de novo depois de um build | a Vercel esvaziou o cache de build; veja “Continuar conectado” na parte 6 |
| Os posts não carregam na administração depois que `trailingSlash` foi acrescentado a `vercel.json` | remova-o: ele também redireciona as solicitações que a administração envia ao GitHub |
| Uma imagem recém-enviada responde com 404 no site público | ela entra no ar com o próximo build, ou seja, quando algo publicado a usar |
| A pesquisa da administração diz que o índice não está disponível | `url` em `settings.yml` está vazio ou incorreto, ou o site público não foi gerado desde então |

## Blogs com dois projetos

Nos blogs criados anteriormente, a administração é um segundo projeto na Vercel com endereço próprio, e o GitHub App tem um client secret. Um blog assim continua funcionando como está, inclusive com as atualizações. Não é preciso mudar nada.
