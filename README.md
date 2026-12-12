# Leben in Deutschland Trainer

Aplicativo web local e standalone para estudar as questões do teste **Leben in Deutschland / Einbürgerungstest**, com as questões específicas da Baviera. A interface principal está em alemão e oferece traduções opcionais em português.

O projeto não depende de banco de dados, cookies ou instalação de bibliotecas. O build mantém o arquivo HTML standalone e também gera uma versão instalável como web app (PWA), adequada para adicionar à Tela de Início do iPhone. A versão PWA funciona offline depois da primeira visita.

## Como abrir no VS Code

No Terminal:

```bash
cd /path/to/leben-in-deutschland-trainer
code .
```

Também é possível abrir o VS Code e selecionar **File → Open Folder…**, escolhendo esta pasta.

## Executar e desenvolver

Requisitos:

- Node.js 20 ou mais recente;
- Python 3 apenas para o servidor local de desenvolvimento.

Comandos:

```bash
npm run build
npm run dev
npm run check
```

- `npm run build`: gera `dist/index.html` e atualiza o HTML distribuível em `releases/`.
- `npm run dev`: faz o build e inicia uma prévia em `http://localhost:8765`.
- `npm run check`: verifica a sintaxe JavaScript e executa um build completo.

## Instalar no iPhone

O build também gera o pacote PWA completo em `dist/`: página, manifesto, ícones e service worker. Para instalar no iPhone:

1. Publique o conteúdo de `dist/` em um endereço HTTPS (por exemplo, GitHub Pages ou outro host estático).
2. Abra esse endereço no Safari do iPhone e aguarde a página carregar uma vez com internet.
3. Toque em **Compartilhar → Adicionar à Tela de Início** e confirme.
4. Abra **LiD Trainer** pela nova tela inicial. O app e as questões ficam disponíveis offline; o progresso continua salvo no armazenamento local do Safari.

O servidor local de desenvolvimento usa HTTP e serve para prévia, mas a instalação no iPhone requer que a versão publicada esteja em HTTPS. O HTML em `releases/` continua sendo a versão standalone para abrir diretamente em um navegador.

### Publicar com GitHub Pages

O workflow [deploy-pages.yml](./.github/workflows/deploy-pages.yml) compila e publica `dist/` no GitHub Pages a cada push para `main`.

1. Envie o projeto para um repositório GitHub e, em **Settings → Pages**, escolha **GitHub Actions** como fonte de publicação.
2. Faça push para `main` ou execute **Deploy GitHub Pages** em **Actions → Run workflow**.
3. Quando o workflow terminar, abra o endereço mostrado na implantação do ambiente `github-pages` (para um repositório comum, normalmente `https://<usuário>.github.io/<repositório>/`).
4. No iPhone, abra o endereço no Safari e use **Compartilhar → Adicionar à Tela de Início**.

O workflow compila a versão web durante a publicação; não é necessário versionar o conteúdo gerado em `dist/`.

No VS Code, as mesmas ações estão disponíveis em **Terminal → Run Task…**.

## Estrutura do projeto

```text
leben-in-deutschland-trainer/
├── .vscode/                 Configurações e tarefas do VS Code
├── source/
│   ├── index.html           Estrutura da interface
│   ├── styles.css           Design responsivo e temas
│   ├── app.js               Estado, navegação e lógica adaptativa
│   └── questions.js         Banco completo de 310 questões
│   └── sw.js                Cache offline da versão PWA
├── scripts/
│   └── build-standalone.mjs Gerador do arquivo HTML independente
├── dist/
│   ├── index.html           App pronto para hospedagem estática
│   ├── manifest.webmanifest Metadados de instalação
│   ├── sw.js                Cache offline
│   └── icon-*.png           Ícones PWA e iPhone
├── releases/
│   └── leben-in-deutschland-trainer.html
├── package.json
└── README.md
```

`dist/index.html` e o arquivo de `releases/` são gerados. As alterações devem ser feitas nos arquivos de `source/` e depois compiladas com `npm run build`.

## Funcionalidades atuais

### Banco de questões

- 310 questões: 300 questões gerais e 10 questões da Baviera;
- texto original em alemão;
- tradução da pergunta e de cada resposta em português;
- suporte às questões oficiais que contêm imagens;
- alternativas exibidas em ordem aleatória a cada nova apresentação da questão.

### Sessão de estudo

- uma questão por tela;
- botões para voltar e avançar no histórico da sessão;
- possibilidade de pular uma questão;
- tradução oculta por padrão;
- um único botão mostra ou esconde simultaneamente a tradução da pergunta e das respostas;
- ao responder incorretamente, a alternativa selecionada fica marcada como errada e a resposta correta é indicada;
- sequência atual de acertos e taxa geral de acerto.

### Seleção adaptativa

A próxima questão não é escolhida com probabilidade uniforme. A função `weightedPick()` em `source/app.js` aplica as seguintes regras:

1. Questões ainda não vistas têm prioridade muito alta.
2. Questões mostradas recentemente são temporariamente evitadas para reduzir repetições.
3. Uma resposta errada zera a sequência correta da questão e aumenta bastante sua prioridade.
4. Um acerto consecutivo reduz a prioridade moderadamente.
5. Depois de dois acertos consecutivos, a questão recebe peso muito baixo.
6. Se a questão voltar a ser respondida incorretamente, ela retorna imediatamente ao grupo prioritário.

Cada questão mantém:

- `ok`: total de acertos;
- `bad`: total de erros;
- `run`: quantidade atual de acertos consecutivos.

### Questões HARD

- cada questão pode ser marcada ou desmarcada como **HARD**;
- o botão no cabeçalho mostra a quantidade de questões difíceis;
- uma janela apresenta a lista completa das questões marcadas;
- questões podem ser removidas diretamente da lista;
- a sessão especial **HARD** seleciona somente questões dessa lista;
- as respostas da sessão HARD também atualizam as estatísticas normais.

### Estatísticas

- total de respostas;
- percentual geral de acertos;
- quantidade de questões vistas entre as 310 disponíveis;
- histograma horizontal com todas as questões no eixo X;
- barras verdes para acertos e vermelhas para erros;
- lista detalhada com acertos e erros por questão;
- opção de zerar estatísticas e histórico sem apagar a lista HARD.

### Tema e acessibilidade

- tema claro e escuro;
- interface responsiva para desktop e celular;
- feedback de resposta anunciado por `aria-live`;
- estados semânticos para tradução expandida e marcação HARD.

## Persistência dos dados

O aplicativo usa `localStorage`, não cookies. A chave atual é:

```text
lid-trainer-v2-full-310
```

O objeto salvo contém aproximadamente:

```js
{
  stats: {},
  history: [],
  cursor: -1,
  streak: 0,
  theme: "light",
  hard: [],
  mode: "all"
}
```

Como o armazenamento pertence ao navegador e à origem do arquivo, abrir o HTML de outra pasta, usar outro navegador, navegar em modo privado ou limpar os dados do navegador pode criar um progresso separado. Não altere a chave sem implementar uma migração, pois isso faria o progresso existente parecer perdido.

## Contexto para desenvolvimento futuro

### Decisões importantes

- O produto deve continuar funcionando **offline e localmente**.
- O artefato principal deve permanecer um único HTML standalone.
- Não introduza backend, conta de usuário ou sincronização externa sem uma decisão explícita.
- Traduções ficam ocultas por padrão.
- A ordem das quatro respostas deve continuar aleatória.
- O número exibido é o ID oficial da questão dentro do catálogo de 310, não a posição sequencial da sessão.
- A lista HARD e as estatísticas devem sobreviver a atualizações compatíveis do aplicativo.

### Banco de perguntas

`source/questions.js` é o banco completo usado pelo build. Cada item possui esta forma:

```js
{
  id: 1,
  de: "Pergunta em alemão",
  pt: "Tradução em português",
  answers: [
    ["Resposta em alemão", "Tradução em português"]
  ],
  correct: 0,
  category: "Geral",
  image: null
}
```

`correct` é o índice da resposta correta na ordem original, de 0 a 3. A ordem visual aleatória fica registrada em cada entrada do histórico para que, ao voltar, a questão mantenha a mesma disposição.

As imagens das questões 21, 55, 70, 130, 176, 181, 187, 209, 216, 226 e 235, além das questões da Baviera 301 e 310, vêm do catálogo de perguntas de [Einbürgerungstest-online.de](https://www.einbuergerungstest-online.de/fragen). Os arquivos ficam em `source/images/` e o build os incorpora ao HTML para manter o uso offline. As questões bávaras 301 e 310 correspondem às questões 311 e 318 do catálogo da fonte.

### Particularidade do build atual

O início de `source/app.js` ainda contém um pequeno conjunto legado de questões usado durante o primeiro protótipo. O script de build remove esse bloco e injeta `source/questions.js`, que contém as 310 questões. Portanto, para testar o aplicativo completo, use sempre `npm run build` ou `npm run dev`; não abra `source/index.html` diretamente.

Uma refatoração futura recomendada é retirar completamente o conjunto legado de `app.js`, carregar `questions.js` explicitamente no modo de desenvolvimento e conservar a injeção apenas no build standalone.

### Cuidados ao alterar a seleção adaptativa

- Evite permitir a mesma questão duas vezes consecutivas quando houver alternativas no conjunto ativo.
- Em conjuntos pequenos, como uma lista HARD com uma única questão, a repetição é inevitável e deve continuar funcionando.
- Questões não vistas devem permanecer prioritárias no modo geral.
- Dois acertos consecutivos devem reduzir fortemente a prioridade, mas não excluir permanentemente a questão.
- Uma resposta errada deve definir `run = 0` e recolocar a questão em alta prioridade.
- Teste separadamente o modo geral e o modo HARD após qualquer mudança.

### Melhorias futuras possíveis

- exportar e importar progresso em JSON;
- simulação oficial com 33 questões e limite de 60 minutos;
- filtros por categoria, questões vistas e desempenho;
- pesquisa pelo número ou texto da questão;
- testes automatizados para pesos adaptativos e migração do `localStorage`;
- remoção do banco legado embutido em `app.js`;
- formatação modular do JavaScript, atualmente compactado em várias funções de linha única.

## Verificação antes de distribuir

Execute:

```bash
npm run check
```

Depois confirme no navegador:

1. O cabeçalho mostra uma questão entre 1 e 310.
2. As respostas aparecem em ordem aleatória.
3. Mostrar tradução revela pergunta e respostas.
4. Uma resposta errada revela a correta.
5. Marcar HARD atualiza o contador e a lista.
6. A sessão HARD contém apenas itens marcados.
7. Recarregar a página preserva progresso, tema e lista HARD.
8. O painel de estatísticas desenha o histograma completo.

## Licença e conteúdo

Antes de publicar ou redistribuir o aplicativo fora do uso pessoal, revise as licenças e as condições aplicáveis às fontes das questões, traduções e imagens oficiais. O projeto foi estruturado principalmente para estudo local e desenvolvimento pessoal.
