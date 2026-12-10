## Version 1.50.1 (fork: últimos restos da V1)

Requer Foundry VTT 14. Limpeza do que sobrava do formato antigo depois da 1.50.0; nada muda no uso nem na aparência, e as fichas existentes continuam como estão.

- As fichas são registradas por `DocumentSheetConfig.registerSheet`, não mais pelas coleções globais `Actors` e `Items`.
- Arrastar e soltar nas fichas de personagem, de poder e de Individualidade usa `foundry.applications.ux.TextEditor`, sem a global antiga.
- As fichas abrem com `render({ force: true })`, a forma da ApplicationV2.
- Mensagens de chat usam só `ChatMessage.applyMode`; o caminho para versões do Foundry anteriores à 14 saiu.

## Version 1.50.0 (fork: fichas e diálogos em ApplicationV2)

Requer Foundry VTT 14. As fichas de personagem, veículo e QG, as fichas de item e todos os diálogos do sistema saíram do formato antigo de janela (Application V1, que o Foundry retira na versão 16) para o ApplicationV2. A aparência e o uso continuam os mesmos, e os avisos de "V1 Application framework is deprecated" somem do console.

### O que muda no uso
- O lápis de editar a descrição agora responde ao clique em toda a sua área.
- No editor de texto aberto, os botões que não cabem na barra ficam recolhidos num menu, em vez de cortados (o de salvar inclusive).
- O editor de ataque abre no topo, com o nome à vista.
- Apertar um botão da barra de título não arrasta mais a janela.

### Fichas que já existem
- Nada precisa ser refeito: personagens, veículos, QGs e itens guardam os mesmos dados e abrem na janela nova.
- Ao abrir o mundo, a migração apaga a escolha de ficha que aponte para uma ficha que não existe mais; o documento volta à ficha do sistema.

### Para quem faz módulos e macros
- Os ganchos das fichas V1 (`renderActorSheet`, `renderItemSheet`) não são mais chamados; use os da V2 (`renderActorSheetV2`, `renderItemSheetV2`, ou o do nome da classe, como `renderPersonnageActorSheet`). O `html` recebido é um elemento do DOM, não jQuery.
- Os diálogos do sistema são `DialogV2`.

## Version 1.49.0 (fork: combate que se resolve sozinho, contadores de Individualidade e revisão geral)

Requer Foundry VTT 14. Depois de atualizar, feche e abra o Foundry: o sistema passou a usar socket (o jogador pede ao mestre para marcar um cartão como resolvido).

### Combate
- **Correção de regra:** os graus de falha voltam a seguir a tabela de Testes Graduados do Livro Base: falhar por 1 a 5 é um grau, por 6 a 10 são dois, por 11 a 15 são três. A 1.47.0 contava um grau a mais para quem falhava por exatamente 5, 10 ou 15, e estava errada.
- O salvamento falho aplica sozinho o que o ataque causa: a lesão, as condições do grau e, na aflição, a troca das condições do grau anterior pelas do novo. O cartão diz o que aconteceu ("Tonto · até o fim do próximo turno · −1 em Resistência").
- Tonto por dano sai sozinho no fim do próximo turno do alvo. Abatido que é abatido de novo fica incapacitado. Capanga que falha sofre o pior grau, e capanga não faz crítico em quem não é capanga (etiqueta Capanga na faixa da ficha, no modo Editar).
- Aflição: no fim de cada turno do alvo, o chat traz o teste para ele se livrar (1º e 2º graus), com a resistência e a CD certas; se passar, as condições saem. Efeito resistido por Esquiva usa Fortitude para se livrar. No editor do ataque dá para escolher a resistência ou "sem teste" (agarrões e amarras).
- Acerto: 1 natural erra e 20 natural acerta. Crítico só quando o total alcança a defesa; dado na margem de ameaça que não alcança a defesa erra. O ajuste digitado com Alt não conta como dado.
- Impenetrável: nova graduação na Resistência (modo Editar, ou pelos modificadores de um poder). Efeito de graduação até a metade dela não passa, e o cartão avisa sem rolar. O Penetrante do ataque atravessa: o alvo resiste contra a graduação penetrante.
- Um ataque pode crescer com as lesões de quem ataca ou com um contador da Individualidade, com teto, e pode cobrar uma condição de quem usa (vulnerável enquanto rege os fios, por exemplo), que sai no início do turno seguinte. Tudo no editor do ataque.
- Manobras (Ataque Poderoso, Ataque Defensivo...) não entram mais no efeito de ataques sem teste de ataque.
- Botão de salvamento já rolado fica marcado para todos (tracejado, com um visto) e não rola de novo por engano; com Shift rola de propósito. Só o dono do alvo vê o botão.
- Alvo em outra cena e veículo ou QG como alvo: o cartão acha o token onde ele estiver e só oferece a resistência que o alvo tem.
- Fechar a janela do ajuste (Alt) cancela a rolagem, em vez de rolar sem ajuste.
- Poderes de um mesmo grupo ligam e desligam juntos (campo Grupo de ativação na ficha do poder).
- Na aflição Cumulativa, o cartão mostra o grau da rolagem e a nota diz a que grau a soma levou.

### Individualidades
- Contadores por estágio (marcas, cargas, usos por dia): aparecem no cartão da Individualidade com − e +, as marcas desenhadas e um aviso no chat ao chegar ao máximo. Em macro: `game.mm3.quirk.contador(ator, "chave", 1)`.
- O que continua de um estágio para o outro, ou entre a forma e o estágio, mantém o id: as macros da barra seguem valendo depois de evoluir. Vale também para fichas criadas em versões anteriores.
- Botão **Atualizar** na ficha da Individualidade do personagem: traz os estágios do item do mundo (ou do compêndio) de mesmo nome e reaplica o estágio atual, sem perder o estágio, os contadores nem as macros.
- Trocar de estágio ou de forma não deixa a ficha pela metade se algo falhar (o conteúdo anterior volta), e dois cliques seguidos não aplicam em dobro. O NP e os PP que a forma soma ficam anotados e são devolvidos certos mesmo que o estágio seja editado com a forma solta.
- Dark Shadow: contador "Luz forte (fontes)" que enfraquece os ataques, guarda do Breu com Resistência Impenetrável e garras Penetrantes.

### Ficha
- Cada ataque mostra em selos o que tem de especial (com o que cresce, Penetrante, o que cobra de quem usa), e o efeito já vem somado.
- Arrastar um ataque sobre outro troca as duas posições sem misturar os campos, e não aceita linha de outra ficha.
- Apagar a perícia de combate ligada a um ataque mantém o bônus do ataque, sem vínculo quebrado.
- Altura e peso em texto livre ficam como foram digitados.
- QG novo nasce com o tamanho Pequeno (antes a ficha mostrava um tamanho que não valia).

### Barra de macros
- Duas gravações seguidas na barra não se perdem mais.
- Rolagem do sistema posta na barra por um jogador é aprovada sozinha pelo mestre conectado, e as macros da barra passam ao jogador que vira dono do personagem.
- Macro de ataque ou de personagem apagado avisa, em vez de quebrar.

### Importar fichas
- Texto colado: vantagem sem número entra com uma graduação (antes, zero), o ataque vem com efeito, tipo e crítico, e um texto que não é ficha não deixa personagem pela metade.

### Por dentro
- Saem os avisos de obsolescência de apagar campo com "-=" (entram os operadores de dados do Foundry 14) e as gravações feitas durante a preparação dos dados, que davam erro com jogador conectado.
- Modificadores de poder ligam e desligam junto com o poder sem gravar nada, e item copiado entre fichas leva os bônus por graduação.
- A migração 1.49.0 marca as variantes dos modificadores antigos.
- `npm run check` confere sintaxe, textos de idioma usados no código, caminhos de arquivo, versão contra migração e se o CSS está em dia.
- Continua pendente: as fichas ainda usam a estrutura de janelas antiga do Foundry (aviso no console; ela sai na versão 16).

## Version 1.48.0 (fork: arquivo de herói, visual novo da ficha, do chat e da barra)

### Ficha
- Visual refeito: sai o quadrinho de contorno grosso e sombra dura, entra um arquivo de herói limpo. Papel claro, cartões brancos de fio fino, títulos e números em itálico condensado (fonte Barlow Condensed, embutida) e a marca `//` na cor do herói. A cor do personagem continua mandando na faixa, nos realces e na aba ativa.
- Faixa do herói: retrato num medalhão com retícula e o NP numa etiqueta. Retrato de fundo transparente (busto recortado) sai da moldura e fica solto na frente do medalhão, da altura da faixa.
- Pontos Heroicos e Lesões ganharam − e +: um clique gasta ou anota, sem digitar. Lesão anotada deixa o contador vermelho.
- Habilidades em duas colunas e defesas em linhas compactas: tudo cabe na lateral sem rolar. As explicações de cada uma ficam na dica ao passar o mouse.
- Condições na lateral: mostra as condições que estão valendo (as mesmas do token), tira com um clique e marca outra pelo +, sem ir ao token.
- Ataques mais baixos e leves: botão Rolar na cor do tipo (dano, aflição, efeito) e o caminho para acertar → efeito → resistência numa faixa só.
- Perícias em lista, cada uma com o seu ícone; no modo Editar a lista vira uma coluna, com espaço para os campos.
- Poderes: tipo num selo colorido, graduação num aro, interruptor de ligado e desligado. Itens que vêm da Individualidade levam só um selo, com a origem na dica.
- Cartão da Individualidade redesenhado: emblema, trilha dos cinco estágios com os próximos trancados, e o cartão anoitece com a forma solta.
- Clicar na Iniciativa rola a iniciativa no combate ativo (Shift rola de novo). Clicar em Manobras abre o painel.
- O modo Editar fica marcado por uma fita listrada embaixo da faixa.
- A ficha não volta mais para o topo a cada valor alterado, e o campo em que o cursor estava continua com o foco: dá para preencher com Tab.
- O detalhe dos Pontos de Poder e a lista de condições fecham ao clicar fora ou com Esc, e continuam abertos enquanto você mexe neles.
- Fichas de veículo, QG, poder, vantagem, equipamento, modificador e Individualidade, diálogos e ficha limitada no mesmo visual.

### Chat
- Os cartões agora assentam direto na mensagem de pergaminho do Foundry, com a letra, as caixas e os botões dele. Do sistema ficam o retrato de quem rolou (o token, se tiver arte própria), um fio na cor do herói, o título e o total em destaque.
- Clicar no cartão abre e fecha o detalhe dos dados, como nas rolagens nativas.
- Crítico acende a caixa do total na cor do herói. Mensagens antigas ganham o visual novo sem precisar rolar de novo.

### Barra de macros
- Voltou a ter a cara da barra nativa do Foundry: espaços escuros, número do atalho no canto, botões de som, menu, páginas, trava e limpar nos lugares de sempre. Acompanha o tema claro ou escuro da interface.
- Continuam do sistema a barra por personagem, o retrato do herói (abre a ficha) e o nome de cada macro. A cor do herói aparece no contorno do retrato e nos números dos espaços ocupados.
- Rolagem de habilidade, defesa ou perícia arrastada sem imagem mostra o ícone do que rola, em vez do dado genérico.
- O ícone do dado perdeu o fundo preto.

## Version 1.47.0 (fork: aflições, críticos e condições)

### Combate
- Aflição com o extra Cumulativa soma os graus de falha: dois salvamentos falhos de 1 grau levam à condição do 2º grau, e assim até o 3º. A conta fica no alvo, por atacante e ataque, e recomeça quando ele se livra da condição. O cartão do salvamento mostra o grau somado.
- Graus de falha seguem a regra: falhar por 5 já são dois graus (antes, falhar por exatamente 5, 10 ou 15 dava um grau a menos).
- Acerto crítico soma +5 na CD do efeito.
- Multiataque soma +2 na CD com dois graus de sucesso no ataque e +5 com três ou mais.
- Na área, a Esquiva bem-sucedida corta pela metade a graduação já com o ajuste das manobras.
- Nova condição Quirk anulada, para efeitos de Anular.

### Correções
- O ajuste de efeito de um ataque entrava duas vezes quando ele tinha habilidade e poder ligados.
- Tirar uma condição combinada (Amarrado, Restrito...) apagava também a condição de mesmo tipo aplicada direto por outro efeito. Agora sai só o que a combinada criou.
- Com mestre e jogador conectados, as condições de uma condição combinada podiam ser criadas em dobro.

## Version 1.46.0 (fork: barra de macros por personagem)

### Barra de macros
- Cada personagem tem a própria barra, guardada na ficha.
  - Jogador: vê sempre a barra do personagem dele, selecione o token que for. Sem personagem definido, continua com a barra pessoal do Foundry.
  - Mestre: vê a barra do token selecionado, seja PdM ou personagem de jogador. Sem token selecionado, a barra fica vazia com o aviso "Selecione um token para ver a barra dele".
- Mestre e jogador veem a mesma barra de um personagem de jogador. Macro que o mestre põe ali passa a ser visível e editável pelos donos do personagem.
- Clicar num espaço vazio cria uma macro nova já naquele espaço da barra do personagem; Limpar tira as macros só da barra mostrada.
- As macros que estavam na barra pessoal de cada usuário continuam guardadas, mas não aparecem para quem tem personagem: arraste as rolagens de novo para a barra do personagem.

### Macros das fichas
- A macro de um ataque arrastado da ficha nasce com a imagem do poder ligado ao ataque, em vez do dado.

### Correções
- Arrastar uma macro de um espaço para outro, ou soltar uma macro do diretório na barra, criava uma macro quebrada. Agora só as rolagens das fichas viram macro nova; o resto segue o caminho do Foundry.

## Version 1.45.0 (fork: barra de macros e condições animadas)

### Barra de macros
- A barra de macros do Foundry ganhou o visual da ficha de herói: painel de papel pontilhado com contorno de tinta, espaços em quadrinhos escuros com o nome da macro embaixo e o número do atalho numa etiqueta inclinada no canto.
- A barra fica na cor da ficha do herói: o token selecionado que você controla ou, sem ele, o seu personagem. Troca na hora ao mudar de token ou ao mudar a cor de destaque nas opções da ficha.
- Retrato do herói à esquerda, que abre (ou fecha) a ficha dele.
- Ao clicar numa macro, o quadrinho dá um pulo com linhas de ação.
- Tudo o que a barra do Foundry fazia continua: arrastar e soltar, menu do botão direito, atalhos 1–0, páginas, travar, limpar, som e menu do jogo. Com a barra travada, as etiquetas dos números ficam em tinta.

### Condições
- Ícones novos para as 29 condições: desenho branco sobre um quadrado na cor da gravidade (laranja: atrapalha; vermelho: grave; vinho: fora de combate; roxo: mente; azul: sentidos). Aparecem no token, no HUD e nos efeitos. Condições já aplicadas nos atores passam a mostrar o ícone novo sem precisar refazer.
- No lugar do texto "+(Tonto)" que subia na tela, o ícone aparece sobre o token num medalhão com anel na cor do grupo, dá uma volta e pousa no canto do token; ao sair, sobe girando e some. Condições que chegam juntas saem uma de cada vez.
- Nova opção de cliente "Animar condições nos tokens" (ligada): desligada, volta o texto do Foundry. No modo de desempenho Baixo do canvas o texto também volta, e com "reduzir movimento" no sistema é só um anel piscando.

### Correções
- Condições aplicadas pelo próprio sistema (falha no teste de dano, condições que vêm junto com outras, como Adormecido) agora aparecem no token com ícone. Antes eram criadas sem imagem e sem mostrar ícone.

### Ferramentas
- Gerador dos ícones das condições (`tools/icones-condicoes.mjs`); créditos dos desenhos em `assets/conditions/CREDITOS.txt` (game-icons.net, CC BY 3.0, e sistema Eternia).

## Version 1.44.0 (fork: individualidades em estágios)

### Novo tipo de item: Individualidade
- Uma individualidade guarda 5 estágios, um por arco da história. Cada estágio tem nome, arco, NP, um resumo, o que dá ao personagem (poderes, vantagens, equipamentos e ataques) e, se houver, uma forma especial com bônus de NP e PP.
- Arrastar para a ficha de um personagem (PJ ou PdM) cria a individualidade e aplica o estágio 1. Uma caixa pergunta se o NP e os PP sobem para os do estágio.
- Cartão na aba Poderes: trilha dos 5 estágios, arco atual e o resumo. O mestre tem os botões Evoluir e Voltar; ao evoluir, tudo o que veio da individualidade é trocado pelo conteúdo do novo estágio, e o NP e os PP sobem (ao voltar, descem). Os poderes e vantagens que vieram dela ganham uma etiqueta "Dark Shadow · E2".
- Forma especial (como o Breu): o botão Soltar troca o conteúdo pelo da forma e soma o NP e os PP dela; Recolher desfaz. Com a forma solta, o cartão escurece.
- As perícias de combate dos ataques são criadas com graduação 0 se o personagem não as tiver; as graduações que o jogador comprou ficam de um estágio para o outro.
- Apagar a individualidade tira da ficha tudo o que veio dela.
- Ficha da individualidade com uma aba de estágios: edite nome, arco, NP e resumo de cada um e solte poderes, vantagens e equipamentos na área do estágio ou da forma. Numa ficha de personagem, o mestre pode reaplicar o estágio atual depois de editar.

### Compêndio "Individualidades (PT-BR)"
- Dark Shadow refeita nesse formato: um item com os 5 estágios (NP 8 a 12) e o Breu de cada estágio (+4 NP, +60 PP). Os Breus dos estágios 2, 3 e 4 são novos: garras de 13 a 15, Garra que Derruba Florestas até o estágio 3 e Ragnarök a partir do 4.
- As sete fichas-modelo de Dark Shadow saíram do compêndio de personagens: no lugar delas, crie o personagem e arraste a individualidade.

### Ferramentas
- Gerador de individualidades (`tools/fichas/individualidade.mjs`), que confere o NP de cada estágio e se a forma cabe nos PP que soma.

## Version 1.43.1 (fork: sempre no tema claro)

### Aparência
- Modo escuro desligado de vez: fichas, editores, diálogos e cartões do chat ficam sempre no tema claro, mesmo com a interface do Foundry no modo escuro. A opção "Tema das fichas" saiu das configurações.

## Version 1.43.0 (fork: Dark Shadow no compêndio)

### Compêndio "Personagens (PT-BR)"
- Dark Shadow, a individualidade de Fumikage Tokoyami (My Hero Academia), montada como quirk de PJ: cinco fichas-modelo, uma por estágio de evolução, com os números conferidos (PP e tetos de NP).
  - Estágio 1, Ingresso (NP 8): Garras da Sombra, Mãos que Agarram, Guarda Ativa, Guarda Sombria, Sombra que Escala, Sombra Viva.
  - Estágio 2, Supermovimentos (NP 9): Black Ankh (liga e desliga na ficha), Braços do Breu Oculto, Garras do Black Ankh.
  - Estágio 3, Asas de Hawks (NP 10): Black Fallen Angel; a sombra perde o Alcance Diminuído.
  - Estágio 4, Ragnarök (NP 11) e Estágio 5, Tsukuyomi (NP 12): Breu controlado e Womb.
- Duas formas do Breu (vantagem Retenção, +4 NP por um encontro): o descontrole do estágio 1 (NP 12) e o Ragnarök do estágio 5 (NP 16), com Fleeting Blow.
- Cada ficha explica as regras de mesa da luz forte e do breu, os truques do cânone (Sabbath, Total Release, Light of Baldur) e as fontes.
- Vantagem Retenção (Academia Heroica) no catálogo de vantagens.

### Ferramentas
- O gerador de fichas aceita poderes que começam desligados (`ativo: false`), com os efeitos ativos já desligados.

## Version 1.42.0 (fork: ficha de herói)

### Ficha de personagem refeita no estilo herói de mangá
- Faixa do herói no topo, na cor de destaque do personagem (amarelo por padrão), com linhas de velocidade, retrato inclinado, selo do NP, estrela de Pontos Heroicos, contador de Lesões e medidor de Pontos de Poder com o detalhamento dos gastos.
- Painéis com contorno de tinta e sombra dura, números em caixas pretas inclinadas e títulos em legenda de mangá. Tema escuro "patrulha noturna" em azul-marinho.
- Modos Jogar e Editar: em jogo a ficha esconde os campos de montagem (base, diversos, graduações). Personagem novo abre em Editar.
- Dicas para iniciantes (botão "Dicas"): cada habilidade, defesa, perícia, manobra e aba explica em uma linha para que serve.
- Habilidades e defesas com ícone e cor próprios; Esquiva e Aparar mostram a CD que o inimigo precisa tirar.
- Nova aba Combate: Iniciativa, Velocidade e Manobras em destaque e cada ataque como um caminho "para acertar → efeito → o alvo resiste com (CD)", já com a CD calculada e o aviso de área.
- Nova aba Perícias, em duas colunas, com as perícias sem graduação apagadas.
- Poderes em cartões: tipo, graduação e custo à vista; ação, alcance e duração com ícone e explicação; ao abrir, "Como funciona", em qual ataque o poder entra, extras e falhas separados e a conta do custo.
- Vantagens e equipamentos em cartões com prévia da descrição.
- Perfil com "Análise de Herói", um gráfico das oito habilidades.
- Cartões de rolagem no chat e moldura das demais janelas no mesmo estilo.
### Editores de item, veículo, QG e chat no mesmo estilo
- Editor de poder refeito: faixa na cor do herói com tipo, graduação e custo; "Tipo de efeito" em três cartões que explicam Padrão, Alternativo e Dinâmico; tipo, ação, alcance e duração com ícone e a explicação da escolha atual; o custo em blocos (graduações × PP por graduação + fixo = total) com uma linha de ajuda em cada campo; extras (verde) e falhas (vermelho) separados.
- Vantagem, equipamento e modificador com a mesma faixa e explicações curtas; a aba de modificadores explica os bônus automáticos e as variantes.
- Fichas de veículo e QG com o layout da ficha de personagem: faixa, atributos com ícone e dica, aba Combate com os ataques em "caminho", manobras, velocidade e características, poderes em cartões.
- Cartões do chat redesenhados: faixa de título na cor do personagem que rolou, total em caixa preta, veredito em faixa ("O ataque acerta!", "Falha!"), selo de crítico, CDs de resistência em linhas e botão de resistência já com a CD. Teste de poder com a cor do tipo, ícones de ação, alcance e duração e o resumo do efeito.

## Version 1.41.0 (fork: ficha neutra)

Primeira versão do fork. As regras e a automação continuam as do sistema original; mudam a aparência, a organização da ficha e uma série de correções.

### Aparência
- Novo visual neutro para todas as janelas do sistema: fichas de personagem, veículo e QG, fichas de item, diálogos e cartões de rolagem no chat.
- Barra lateral fixa com retrato, nível de poder, pontos de poder, habilidades e defesas.
- Abas reorganizadas: Principal, Poderes, Vantagens & Equipamentos, Perfil e Opções. A importação do Hero Lab passou para Opções.
- Poderes em lista, com arranjos e efeitos ligados agrupados e o custo real de cada um.
- Tema claro e escuro (configuração "Tema das fichas"; o automático segue o Foundry).
- Cor de destaque por usuário (configurações) e por ficha (aba Opções).
- Seções recolhíveis lembram se estavam abertas, por ficha.
- Fonte Inter embutida. As fontes do Google usadas em Acessibilidade só são baixadas quando escolhidas.
- O logotipo, as faixas ilustradas, o vídeo de pausa e a cor do menu lateral passaram a ser opcionais e vêm desligados.

### Compêndios
- "Personagens (PT-BR)": Tamaki Amajiki (NP 10), Satoru Gojo (NP 16) e Reinhard van Astrea (NP 20).
- "Vantagens (PT-BR)": 34 vantagens com lembretes de mesa.
- Gerador de fichas em `tools/fichas`, com conferência automática da soma de pontos.

### Correções
- Rolagens pela ficha e por macros falhavam com o canvas desativado ou sem cena ativa.
- Ataque rolado sem alvo não mostrava a CD do salvamento (o cálculo resultava em valor inválido).
- Ataques sem rolagem (área e percepção) com alvo usavam a graduação errada na CD quando não estavam ligados a um poder; efeitos de área agora pedem primeiro a Esquiva.
- Um 20 natural no salvamento não era reconhecido.
- A linha "Condições" das manobras não entrava no total de ataque, defesa e efeito, e "Redefinir manobras" não zerava a defesa.
- Custo dos poderes de veículos e QGs: a soma considerava apenas o último poder.
- Um efeito dinâmico principal era contado como 2 PP em vez do custo cheio.
- Excluir um poder não removia a graduação dinâmica guardada na ficha.
- A migração falhava em veículos e QGs e se repetia a cada carregamento quando o sistema rodava direto do repositório.
- Reordenar ataques, complicações e perícias só funcionava soltando exatamente sobre o ícone; agora vale a linha toda. Perícias livres também podem ser reordenadas.
- Arrastar a rolagem de um poder para a barra de macros criava um atalho do item em vez da rolagem, e a macro de poder falhava ao ser executada.
- Altura e peso eram preenchidos com 1,80 m e 90 kg em toda ficha nova.
- O detalhamento dos pontos de poder fechava sozinho a cada edição.
- Mensagens de depuração deixadas no console a cada cálculo da ficha.
- Ícone padrão do QG não carregava em servidores Linux (diferença de maiúsculas no nome do arquivo).
- Traduções: chaves ausentes na janela de importação (inglês, espanhol, italiano, português), "Arranjo" em italiano e vários termos do português alinhados ao Livro Base.

### Compatibilidade
- Atalhos globais que o Foundry remove na versão 15 (`ActorSheet`, `ItemSheet`, `renderTemplate`, `Dialog` e outros) foram trocados pelos caminhos atuais; o gancho de mensagens do chat e a criação de mensagens usam a API nova.
- As fichas ainda usam a estrutura de aplicativos V1, que o Foundry mantém até a versão 16.

## Version 1.40.8
### Bugfix
- Correction d'un bug suite à une mise à jour récente de FoundryVTT, qui pouvait cesser de faire les calculs de la fiche.
- Correction d'un bug potentiel avec TokenHUD.

## Version 1.40.7
### Bugfix
- Correction de la mise en page des compétences
- Correction d'un bug empêchant de faire les jets de dés en FoundryV14.

## Version 1.40.6
### Bugfix
- Correction de la mise en page dans le QG, qui ne permettait pas d'écrire les particularités !

## Version 1.40.5
### Bugfix
- Correction de quelques traductions qui avaient disparus.

## Version 1.40.4
### Bugfix
- Correction de plusieurs bugs résiduels sous Foundry V14.

## Version 1.40.3
### Bugfix
- Correction d'un bug avec l'édition des attaques (encore).

## Version 1.40.2
### Bugfix
- Correction d'un bug avec l'édition des attaques.

## Version 1.40.1
### Bugfix
- Correction d'un message d'erreur qui pouvait apparaitre dans certains cas.

## Version 1.40.0
### Améliorations
- Compatibilité avec la V14.

### Bugfix
- Correction d'un problème de variantes pour les pouvoirs / talents.

## Version 1.39.13
### Bugfix
- Correction d'un bug empêchant de lier les compétences aux attaques.

## Version 1.39.12
### Bugfix
- Correction des boutons déplier tout / replier tout qui étaient inversés.
- Correction du système de mesure (impérial / métrique)

## Version 1.39.11
### Bugfix
- Hotfix suite à la dernière mise à jour :
Correction d'un oubli pour éviter que certains nombres ne deviennent négatif alors qu'ils ne le devraient pas.

## Version 1.39.10
### Bugfix
- Correction de problèmes avec les compétences personnalisées.
- Correction du calcul des effets alternatifs dynamiques.

## Version 1.39.9
### Bugfix
- Correction d'un bug sur le calcul des défenses sur les attaques de zone.
- Correction d'un bug d'édition des attaques contenant afflictions & dégâts.
- Correction d'un bug visuel sur l'icône de pause.

## Version 1.39.8
### Bugfix
- Correction d'un bug ne prenant pas en compte la vulnérabilité et le sans défense.

## Version 1.39.7
### Bugfix
- Correction d'un bug n'affichant plus le nom du bouton avec les attaques de zone.

## Version 1.39.6
### Bugfix
- Correction d'un bug ne prenant pas correctement le modificateur d'esquive pour les attaques de zone.

## Version 1.39.5
### Bugfix
- Correction d'un bug de mise en page sur les attaques sans critique.

## Version 1.39.4
### Bugfix
- Correction d'un bug avec l'édition des attaques.

## Version 1.39.3
### Bugfix
- Correction d'un problème ne prenant plus en compte les modificateurs sur la V12 de Foundry.

## Version 1.39.2
### Bugfix
- Correction de problèmes de mises en page & de fonctionnalités suite à la mise à jour V13.

## Version 1.39.1
### Bugfix
- Correction de problèmes de mises en page & de fonctionnalités suite à la mise à jour V13.

## Version 1.39.0
### Améliorations
- Compatibilité V13.

## Version 1.38.3
### Bugfix
- Correction d'un bug pouvant empêcher d'éditer les attaques.

## Version 1.38.2
### Bugfix
- Correction de bugs avec l'import.

## Version 1.38.1
### Bugfix
- Correction d'un oubli dans les traductions non-francophones du système.

## Version 1.38.0
### Améliorations
- Ajout des dégâts cumulatif de Valiant, activable dans les options.
Cela signifie que chaque degré de réussite supplémentaire ne se contentera pas d'infliger les dégâts indiqués par celui-ci, mais l'additionnera aux degrés de réussites inférieurs.

## Version 1.37.0
### Améliorations
- Ajout de l'initiative dans les modificateurs.
- Ajout d'un intitulé pour chaque modificateur, afin de rendre le tout plus clair.
- Ajout des attaques vs Volonté, Vigueur et Robustesse.

### Bugfix
- Correction d'un bug affichant échec sur une jet faisant pile le DD.

## Version 1.36.9
### Bugfix
- Correction d'un bug d'affichage sur le PP/Rang des pouvoirs

## Version 1.36.8
### Bugfix
- Correction d'un bug empêchant le fonctionnement normal des attaques contre les véhicules.

## Version 1.36.7
### Bugfix
- Correction d'un bug empêchant les jets d'attaques dans certains cas.

## Version 1.36.6
### Bugfix
- Correction d'un bug affichant des erreurs lorsqu'une attaque était liée a un pouvoir n'existant plus.

## Version 1.36.5
### Bugfix
- Correction d'un bug de migration que je n'avais pas vu jusqu'à présent.
- Correction d'un bug d'affichage, qui n'affichait pas correctement le "/ rangs" dans les modificateurs.

## Version 1.36.4
### Bugfix
- Correction d'un bug dans les modificateurs pour les talents.

## Version 1.36.3
### Bugfix
- Correction d'un bug dans la localisation italienne.

## Version 1.36.2
### Bugfix
- Correction d'un bug avec de compatibilité avec d'anciennes versions de personnages.
- Correction d'un bug affichant des erreurs avec les modificateurs.
- Correction d'un bug empêchant les jets de dés dans certains cas.

## Version 1.36.1
### Bugfix
- Correction du calcul sur les jets de défense contre les attaques de zone.

## Version 1.36
### Améliorations
- Ajout d'un hook sur les jets de pouvoirs

## Version 1.35.4
### Bugfix
- Correction d'un bug rare d'importation depuis les portfolios et d'une erreur de calcul des PP.

## Version 1.35.3
### Bugfix
- Correction d'un bug empêchant les jets de compétence.

## Version 1.35.2
### Bugfix
- Correction de plusieurs problèmes sur les importations de portfolio.

## Version 1.35.1
### Bugfix
- Correction du hook.

## Version 1.35.0
### Améliorations
- Ajout d'un hook pour les attaques.

## Version 1.34.3
### Bugfix
- Correction d'un bug empêchant le fonctionnement des attaques sans jet d'attaque.

## Version 1.34.2
### Bugfix
- Correction d'un bug ne mettant pas le bon jet de sauvegarde lors d'une attaque de type affliction.

## Version 1.34.1
### Bugfix
- Correction du calcul du coût lors de l'importation d'un personnage de Hero Lab.

## Version 1.34.0
### Améliorations
- Amélioration des attaques. Auparavant, lier une caractéristique et un pouvoir à une attaque faisait que l'effet ne prenait en compte que la caractéristique. Dorénavant, ça provoque l'addition de la caractéristique et du pouvoir pour le rang de l'effet.

### Bugfix
- Corrections d'un bug dans la liaison des pouvoirs des véhicules et des QG.
- Correction d'un bug avec les attaques sur les véhicules et les QG. Les calculs n'étaient pas correctement effecté.

## Version 1.33.8
### Bugfix
- Corrections d'un bug avec l'import des builds de Jab.
- Correction du fonctionnement des limites des stratégies suite à la dernière mise à jour, et changement dans leur fonctionnement.
- Correction des attaques qui ne se faisaient que vs Parade, quel que soit le paramétrage.
Fini le bouton "Enregistrer les modificateurs des stratégies", à présent, les changements sont fait en direct et il est plus facile de voir les limites réelles actuelle, modifiée par les talents et les pouvoirs, dans un but de clarté.
Il s'agit d'un oubli de la dernière mise à jour. Ce devait déjà être ainsi depuis cell-ci, mais il manquait des morceaux que j'avais oublié de modifier.

## Version 1.33.6
### Bugfix
- Corrections d'un bug (encore) avec les jets d'attaques et l'édition des attaques.

## Version 1.33.5
### Bugfix
- Corrections d'un bug avec les jets d'attaques.

## Version 1.33.4
### Bugfix
- Corrections d'un bug avec les modificateurs concernant les compétences de combat au contact / distance et l'expertise.

## Version 1.33.3
### Bugfix
- Corrections du compte des PP.
- Correction d'un problème avec les caractéristiques absentes.

## Version 1.33.2
### Bugfix
- Corrections de la gestion des diagonales intégrée au système.
Celle-ci est désactivée en V12, vu qu'il y a une version incluse d'office dans cette version de Foundry, et que ça créait un bug avec le Drag Ruler.

## Version 1.33.1
### Bugfix
- Corrections d'un bug empêchant le fonctionnement du système.

## Version 1.33.0
### Améliorations
- Passage du fonctionnement par template au fonctionnement par modèle de donnée, plus facile à maintenir et à améliorer.
- Ajout de la possibilité de lier une attaque à une caractéristique. L'attaque prendra donc comme rang d'effet le total de la caractéristique.
- Dorénavant, lorsqu'un état combiné est retiré, cela retire aussi tous les états qui sont liés.
- Refonte complet de la fenêtre d'édition des attaques, pour plus de clareté.
- Ajout de la gestion des états liés aux attaques de type dégâts. Il est dorénavant possible de modifier les états que chaque niveau de marge d'échec donne.
- Ajout de la possibilité d'ajouter des dégâts sur les attaques de type affliction. Etant donné que j'ai rationnalisé le fonctionnement, les dégâts deviennent disponible pour les afflictions.
- Les dégâts comme les afflictions fonctionnent à présent sur un maximum de 4 niveaux de marge d'échec, au lieu de seulement 3.

Étant donné qu'il s'agit d'une grosse mise à jour du fonctionnement global, il est probable que des bugs surviennent. Si cela n'affecte que les attaques (par exemple une attaque qui ne fonctionne plus, ou qui ne s'ouvre plus), le plus simple sera sans doute de la supprimer pour la recréer. Faites bien attention à tout sauvegarder avant la mise à jour, au cas où des problèmes plus grave surviendraient.

## Version 1.32.10
### Bugfix
- Corrections d'un bug avec la supression de variantes.

## Version 1.32.9
### Bugfix
- Corrections d'un bug pouvant détruire les effets enregistrés sur les pouvoirs dans de rares cas, due aux états.
J'ai mis en place une tentative de correction pour tous les acteurs, pour ceux qui sont affectés par le problème, en espérant que ça fonctionne correctement.

## Version 1.32.8
### Bugfix
- Corrections d'un bug empêchant l'enregistrement des modificateurs de pouvoirs dans certains cas..

## Version 1.32.7
### Bugfix
- Corrections d'une boucle infinie arrivant dans certains cas.
- Réintégration d'une partie des correctifs précédemment retirés.

## Version 1.32.6
### Bugfix
- Retour sur une partie des changements de la V1.32.3 et V1.32.2 qui semblaient causer des ralentissement.

## Version 1.32.5
### Bugfix
- Correction de divers bugs mineurs.

## Version 1.32.3
### Bugfix
- Correction de divers bugs sur les effets.

## Version 1.32.2
### Bugfix
- Correction d'un bug dans la gestion des effets.

## Version 1.32.1
### Bugfix
- Correction d'un bug d'arrondi dans le calcul des degrés d'échecs.

## Version 1.32.0
### Améliorations
- Amélioration de la gestion des modificateurs, afin que ce soit le nom du variant qui s'affiche lorsqu'il est activé.

### Bugfix
- Correction d'un bug rare avec la gestion des modificateurs, dans la numérotation des variants.
- Correction d'un bug lors du changement de variant tandis que le pouvoir est actif.
- Correction de compatibilité (uniquement pour la mise en page) avec d'autres modules existants.

## Version 1.31.0
### Améliorations
- Ajout de la compatibilité avec la V12.

## Version 1.30.10
### Bugfix
- Correction d'un bug rare avec la gestion des dégâts.

## Version 1.30.9
### Bugfix
- Correction d'un bug empêchant l'ouverture de l'éditeur d'attaque en V10.
- Correction d'une erreur de la console n'impactant pas le jeu.
- Correction de problèmes de traductions.

## Version 1.30.8
### Bugfix
- Correction d'un bug dans le gestion des modificateurs, en conjonction avec Token Action HUD.

## Version 1.30.7
### Bugfix
- Correction d'un bug dans le calcul des malus en défense des stratégies.

## Version 1.30.6
### Bugfix
- Correction d'un bug rare avec les afflictions, pouvant entraîner une erreur dans leur gestion.
- Correction d'un bug rare dans la prise en charge des traductions des effets.

## Version 1.30.5
### Bugfix
- Corrections d'un bug empêchant d'ouvrir les attaques sur des tokens non lié aux acteurs.

## Version 1.30.4
### Bugfix
- Corrections d'un bug avec le nouveau système de modificateur, qui pouvait afficher des erreurs aux joueurs.

## Version 1.30.3
### Bugfix
- Corrections d'un bug avec l'import des builds de Jab [#65](https://github.com/Zakarik/foundry-mm3/pull/65#issue-2165021091)

## Version 1.30.2
### Bugfix
- Corrections d'un bug avec le nouveau système de modificateur, qui n'activait pas / ne désactivait pas correctement les pouvoirs.

## Version 1.30.1
### Bugfix
- Corrections de la traduction italienne.

## Version 1.30.0
### Améliorations
- Ajout d'un onglet "Modificateurs" pour les pouvoirs et les talents, permettant de rentrer des modificateurs.
Les modificateurs des talents sont toujours appliqués, ceux des pouvoirs sont activable. Il est aussi possible de mettre plusieurs variantes d'effets pour le spouvoirs.
- Amélioration de l'affichage des stratégies, pour les rendre plus simples à utiliser.
- Ajout d'un bouton permettant l'import des builds de Jabs
- Ajout de la possibilité de régler les attaques comme étant des effets de zone, ce qui rajoutera un jet d'esquive à faire avant le jet de robustesse, et divisera le rang d'effet si le jet d'esquive est réussi.

### Bugfix
- Correction des valeurs de défense des véhicules selon les tailles.

## Version 1.29.1
### Bugfix
- Correction d'un bug rare pouvant bloquer l'importation de personnages.

## Version 1.29.0
### Améliorations
- Amélioration de l'importation du Portfolio. Il est en mesure de gérer également l'importation des personnages unique, en plus de gérer l'importation des groupes de personnages.

### Bugfix
- Correction d'un bug qui causait l'apparition du bouton d'importation pour les PJ également.
- Correction d'un bug qui causait l'apparition de messages d'erreurs lors de l'application des effets, ou lors de l'importation.
- Correction d'un bug qui n'attribuait pas le nom correct aux tokens de personnages importés d'un portfolio.

## Version 1.28.0
### Améliorations
- Ajout d'un bouton en bas de la fenêtre des acteurs, permettant d'importer un portfolio d'Hero Lab en une fois.
Adapté depuis une proposition de thomasjeffreyandersontwin [#60](https://github.com/Zakarik/foundry-mm3/pull/60) [#61](https://github.com/Zakarik/foundry-mm3/pull/61), merci à lui.

## Version 1.27.2
### Bugfix
- Correction d'un bug rare d'importation, pouvant survenir si les noms des pouvoirs contenait des ".".

## Version 1.27.1
### Bugfix
- Correction de la traduction portuguaise et anglaise.

## Version 1.27.0
### Améliorations
- Ajout de plusieurs autres méthodes de calcul pour les distances en diagonal (Manhattan et Pathfinder/3.5), à sélectionner dans les options. [#55](https://github.com/Zakarik/foundry-mm3/pull/55)

## Version 1.26.10
### Bugfix
- Correction d'un bug empêchant d'accéder au menu de contexte du tchat des anciens jets dans certains cas.

## Version 1.26.9
### Bugfix
- Correction d'un bug avec les macros de personnage, qui ne pouvait ne pas fonctionner dans le cas d'une expertise, d'un combat au contact ou à distance.
- Correction d'un bug qui empêchait la création de macro pour les véhicules.

## Version 1.26.8
### Bugfix
- Correction d'un bug avec les attaques de type "affliction", ne prenant pas en compte la défense correctement.

## Version 1.26.7
### Bugfix
- Correction d'un oubli de changement de version... !

## Version 1.26.6
### Bugfix
- Correction de la boîte de texte "Pouvoir principal" manquante pour les pouvoirs alternatifs.
- Correction de deux bugs d'importation depuis Hero Lab, pouvant empêcher l'importation d'arriver à son terme dans de rares cas.
- Changement de la valeur de distance de base de la grille de 5m à 1.5m.

## Version 1.26.5
### Bugfix
- Correction d'un bug avec les macros de jets qui prenaient l'utilisateur au lieu de l'acteur pour les messages.

## Version 1.26.4
### Bugfix
- Correction d'un bug empêchant l'édition des attaques sur les véhicules et les QG.

## Version 1.26.3
### Bugfix
- Correction d'un bug dans les jets de résistance, dans le cas d'une attaque sans jet d'attaque.

## Version 1.26.2
### Bugfix
- Correction d'un bug de mise en page sur le pied de page des fiches d'acteurs (dans les astuces). (Oui, encore)
- Correction d'un bug de mise en page dans les talents et des modificateurs.

## Version 1.26.1
### Bugfix
- Correction d'un bug de mise en page sur le pied de page des fiches d'acteurs (dans les astuces).
- Correction de la traduction anglaise.
- Correction d'un problème avec GM Notes.

## Version 1.26.0
### Améliorations
- Ajout de la possibilité de détailler les effets principaux à part, dans les pouvoirs.
Sera affiché en dessous du nom du pouvoir dans la liste.
- Ajout de deux boutons replier tout / déplier tout.
- Ajout d'une séparation dans les pouvoirs, pour mieux distinguer les éventails de pouvoirs.
- Ajout de la possibilité de sélectionner plusieurs cibles lors d'un jet d'attaque. Un jet sera fait pour chacune des cibles.
- Ajout d'une fenêtre de paramétrage des attaques, permettant de définir si celles-ci sont liées à une compétence, à un pouvoir, un éventuel modificateur d'attaque ou d'effet, ou tout autre paramètre de l'attaque, de manière beaucoup plus simple que la précédente façon de faire.
- Ajout de la possibilité de paramétrer les attaques avec trois types différents "Dégâts", pour toutes les attaques provoquant des dégâts, "Affliction", pour toutes les attaques provoquant des afflictions, et "Autre" pour tous le reste. Les dégâts et les afflictions seront automatiquement appliqués selon le résultat de la cible.
- Amélioration de l'aspect visuel de certains boutons, pour que ce soit davantage adapté aux daltoniens.
- Ajout d'astuces en bas des fiches.
- Ajout d'une fenêtre permettant de rentrer un modificateur pour les jets (en maintenant alt appuyé lors du clic sur un bouton).
- Modification des imports depuis Hero Lab pour prendre en compte les modifications sur les attaques.
**Attention :** Pensez toujours à vérifier les attaques, toutes les données peuvent ne pas s'être mise en place, car tout n'est pas récupérable, et certaines choses peuvent mal avoir été lues.
- Modification du HUD des tokens (Pas Token Action HUD, mais bien le HUD des tokens de Foundry) pour transformer la barre paramétrée sur "blessure" en type "number", ce qui permet de modifier la valeur avec les flèches haut et bas du clavier directement.
**Attention :** Il est toujours nécessaire de valider avec la touche enter.
- Ajout d'une icône par défaut aux capacités n'en disposant pas (caractéristiques, compétences, ...) lors du drag & drop en barre de macro.
- Ajout d'un indicateur pour savoir la cible d'une attaque lors d'un jet.

### Bugfix
- Correction d'un bug d'affichage dans les attaques.
- Correction d'un bug empêchant le drag & drop des items depuis le menu latéral sur les QG.
- Retrait des vitesses de course et de natation des véhicules qui ne servent à rien.
- Correction d'un bug n'affichant pas les icônes des macros lors du drag & drop dans la barre de macro.

## Version 1.25.7
### Bugfix
- Correction d'un bug de calcul des vitesse.

## Version 1.25.6
### Bugfix
- Correction d'un bug rare d'importation d'Hero Lab.

## Version 1.25.5
### Bugfix
- Correction d'un bug de duplication des pouvoirs suite à la mise à jour 1.25.3.

## Version 1.25.4
### Bugfix
- Correction d'un bug pouvant créer des compétences "fantômes".
Si des compétences comme ça sont créées, il est possible de les supprimer à la main, comme des compétences ajoutées, pour éviter de tout bloquer.

## Version 1.25.3
### Bugfix
- Correction d'un bug pouvant causer le plantage d'un personnage.

## Version 1.25.2
### Bugfix
- Ajout du status "Handicapé", qui avait été oublié.
- Ajout du status "Ralenti" lorsque "Fatigué" est appliqué, qui avait été oublié.

## Version 1.25.1
### Bugfix
- Correction d'un bug empêchant le drag & drop dans certains cas.
- Correction de certaines traductions.

## Version 1.25.0
### Améliorations
- Ajout de titres pour les différentes sections de la fiche, pour plus de clarté.
- Ajout automatique des états liés à un état combiné, lorsque ledit état est ajouté à un token.

### Bugfix
- Correction de traductions absentes.
- Amélioration de certaines traductions.

## Version 1.24.0
### Améliorations
- Remplacement du status de "mort" dans le combat tracker par le status "neutralisé", étant plus en phase avec MnM.

## Version 1.23.0
### Améliorations
- Ajout de la possibilité de mettre en modificateur pour le jet de robustesse fait en réponse à une attaque (via le bouton apparaissant dans le tchat) en maintenant la touche shift enfoncée lors du clique.
- Ajout du choix du système de mesure dans les options du système, afin de pouvoir sélectionner entre impérial et métrique. Il est également actif pour les importations depuis HeroLab dorénavant. Par défaut, c'est sur métrique.

### Bugfix
- Correction de traductions absentes.
- Correction de soucis de glisser-déposer pour réorganiser certains éléments, lors qu'il y a des champs de texte à l'intérieur de ceux-ci. Pour régler le problème, j'ai déporté le fait de pouvoir glisser-déposer sur une double flèche à chaque fois que c'était nécessaire.
- Correction de certains cas où les limites des stratégies n'étaient pas correctement prises en compte.

## Version 1.22.0
### Améliorations
- Améliorations des images d'en-tête.
- Ajout d'un encart permettant de gérer la vitesse des personnages/véhicules/QG, avec calcul automatique de la vitesse de déplacement par round et en km/h (désactivable dans les options pour mettre des valeurs personnalisées), et avec intégration de Drag Ruler (qui prend la valeur par round).
- Ajout des limitations des stratégies, afin de ne pas dépasser lesdites limites dans le feu de l'action. Il est possible de modifier les limites dans les options des fiches, mais elles ne sont accessibles qu'aux joueurs de confiance et au MJ.
- Ajout d'un bouton pour remettre à zéro les stratégies en un clique.
- Ajout d'un encart demandant un modificateur pour les tests d'effets. Cet encart apparait lors de l'envoi du pouvoir dans le tchat, à condition que la touche "shift" soit maintenue lors du clique.
- Ajout du type de pouvoir dans la liste sur les fiches, à gauche du coût.
- Amélioration des différences visuels entre les jets publiques, privés et aveugles, en modifiant la couleur desdits jets.
- Ajout d'une fenêtre de confirmation de suppression lors des... suppressions sur les fiches.
- Ajout de la possibilité de réorganiser les différentes listes par glisser-déposer (attaques, avantages, pouvoirs, etc.)

### Bugfix
- Corrections d'un bug qui envoyait le pouvoir principal dans le tchat lors d'un jet, plutôt que le pouvoir secondaire (dans le cadre d'un pouvoir lié à un autre)
- Correction d'un bug pouvant ne pas prendre en compte le glisser-déposer des modificateurs de pouvoir sur les pouvoirs.

## Version 1.21.2
### Bugfix
- Corrections de bug rare sur certaines importations.

## Version 1.21.1
### Bugfix
- Corrections de problèmes des nouvelles bannières disparaissant dans certains cas.

## Version 1.21.0
### Améliorations
- Ajout de nombreuses polices d'écritures à la liste des polices possibles.
- Ajout d'images thématiques en haut de chaque onglet de l'interface utilisateur à droite.
- Ajout de la prise en compte en jeu des états "Vulnérable" et "Sans défense" pour les personnages, c'est à dire que les défenses seront recalculées en tenant compte de ces états.
- Mise à jour de l'icône "Sans défense".

### Bugfix
- Correction de bugs où la couleur choisie l'interface utilisateur pouvait ne pas s'afficher correctement.

## Version 1.20.1
### Bugfix
- Correction d'un bug suite à la dernière mise à jour.

## Version 1.20.0
### Améliorations
- Ajout d'une police d'écriture "Arial Narrow" parmi les options de polices de caractères.
- Ajout de la possibilité, pour le MJ, de forcer une police de caractère sur l'ensemble du système.

## Version 1.19.0
### Améliorations
- Ajout de la possibilité de remettre l'icône de pause par défaut, pour ceux qui le souhaitent.

## Version 1.18.0
### Améliorations
- Ajout de la possibilité d'ajouter des compétences personnalisées.
- Ajout de la possibilité de modifier l'icône de pause dans les options (Chaque joueur peut choisir son icône préféré).
- Ajout de la possibilité de modifier les couleurs du menu dans les options. Indépendant par joueur, encore une fois.

## Version 1.17.1
### Bugfix
- Correction d'un bug lié à la gestion des fichiers .svg, servant pour les icônes, de Firefox.

## Version 1.17.0
### Améliorations
- Prise en charge de l'importation des véhicules et QG (il est uniquement nécessaire d'importer le personnage, les véhicules et QG liés seront importés avec). La seule limite est tous ce qui est "features" qui ne peut être importé, car ne figurant pas dans le fichier.

### Bugfix
- Correction de l'oubli d'ajout du coût des pouvoirs pour les QG.

## Version 1.16.0
### Améliorations
- Ajout des pouvoirs pour les QG.
- Ajout des attaques et des stratégies sur les Véhicules et les QG.
- Changement de l'onglet d'ouverture par défaut pour les véhicules

## Version 1.15.3
### Bugfix
- Correction de la traduction italienne.

## Version 1.15.2
### Bugfix
- Correction d'un bug d'importation.

## Version 1.15.1
### Bugfix
- Correction de la traduction italienne.

## Version 1.15.0
### Améliorations
- Ajout d'une fenêtre pour rentrer un degré de difficulté lors d'un jet de caractéristique / compétence / défense.
- Ajout d'un paramètre en lien avec ça, permettant de définir comment cette fenêtre apparait. Soit par shift + clic gauche, soit par clic gauche simple.
- Ajout de la possibilité d'envoyer les talents et les équipements dans le tchat.
- Ajout de la possibilité de réduire les complications, talents et équipements, de la même façon que les pouvoirs.
- Ajout de la gestion des caractéristiques absentes (y compris lors de l'importation).
- Il m'a été rapporté que dans le cas de texte long (par exemple les motivations), certains pouvaient avoir du mal à lire le texte. J'ai donc ajouté une option d'accessibilité permettant de changer la police d'écriture de ces textes, pour des polices plus standards.
- Lors de l'ouverture d'une fiche de personnage, l'onglet par défaut est "Caractéristiques et Compétences" dorénavant.

## Version 1.14.1
### Bugfix
- Correction d'un bug rare sur l'importeur qui empêchais l'importation.

## Version 1.14.0
### Améliorations
- Ajout du décompte des degrés de succès pour les attaques ciblées.
- Les États seront dorénavant classés par ordre alphabétique.

## Version 1.13.0
### Améliorations
- Ajout de la traduction italienne.

### Bugfix
- Correction de problèmes de traduction en anglais, espagnole et portugais.

## Version 1.12.1
### Bugfix
- Correction d'un bug suite à la mise à jour permettant de définir le DD de défense.

## Version 1.12.0
### Améliorations
- Dorénavant, l'importation depuis Hero Lab convertira automatiquement la taille et le poids au système métrique SI le système n'est pas en anglais, sinon ça reste au système impérial.

## Version 1.11.0
### Améliorations
- Amélioration de la description des pouvoirs importés via Hero Lab.

## Version 1.10.0
### Améliorations
- Ajout d'une possibilité de définir le DD de défense (Esquive ou Parade) contre lequel l'attaque est opposé, quel que soit le type d'attaque.

## Version 1.9.2
### Bugfix
- Correction d'un problème empêchant l'importation dans certains cas.

## Version 1.9.1
### Bugfix
- Diminution de taille de la police d'écriture des boutons de compétences, pour une meilleure compatibilité avec toutes les langues.
- Correction d'un problème rare dans le décompte des points lors de l'import depuis Hero Lab.

## Version 1.9.0
### Améliorations
- Ajout de la traduction espagnole.

### Bugfix
- Corrections de traductions portugaise.

## Version 1.8.7
### Bugfix
- Corrections de traductions anglaise / portugaiss.

## Version 1.8.6
### Bugfix
- Corrections de traductions.

## Version 1.8.5
### Bugfix
- Correction d'un bug sur la gestion de la taille des QG.
- Correction de problèmes de traductions en anglais et portugais.

## Version 1.8.4
### Bugfix
- Nouvelle correction de l'importation des pouvoirs, afin d'ajouter dans la description de ceux-ci les modificateurs de traits.

## Version 1.8.3
### Bugfix
- Nouvelle correction de l'importation des éventails de pouvoirs.

## Version 1.8.2
### Bugfix
- Correction de la gestion l'importation des éventails de pouvoirs.

## Version 1.8.1
### Bugfix
- Correction de problèmes dans le système d'importation.

## Version 1.8
### Améliorations
- Ajout d'un onglet pour gérer l'importation de personnages depuis Hero Lab. Certains détails ne sont pas totalement importés, ou pas totalement optimisé, dus aux limitations du format de Hero Lab. Veuillez vous référer au wiki nouvellement créé sur le Github pour plus d'informations.

## Version 1.7.1
### Bugfix
- Correction d'une faute d'orthographe.

## Version 1.7
### Améliorations
- Amélioration de clarification des attaques en ajoutant un nom à chacune des cases.
- Amélioration de clarification des pouvoirs, en déployant, par défaut, l'ensemble de la colonne "coût".
Maintenant, il est nécessaire de cliquer pour fermer, et non plus cliquer pour ouvrir.

### Bugfix
- Correction d'un bug avec le module "Token Magic FX".

## Version 1.6.1
### Bugfix
- Correction de typo / erreurs dans la traduction portugaise.

## Version 1.6
### Améliorations
- Ajout de la traduction portugaise !

### Bugfix
- Correction des images dont le lien était cassé lors de la création des objets à même la fiche de personnage.

## Version 1.5
### Améliorations
- Ajout de la traduction anglaise !

## Version 1.4.5
### Bugfix
- Correction de typographie.
- Ajout d'un état manquant.

## Version 1.4.4
### Bugfix
- Correction de typographie.
- Ajout du drag & drop des macros de défense qui avait été oublié !

## Version 1.4.3
### Bugfix
- Quelques corrections de mises en page.
- Correction du jet de pouvoir qui n'affichait pas les informations du pouvoir.
- Correction pour faire en sorte que seul les informations rentrées s'affichent, afin de ne pas surcharger le jet.

## Version 1.4.2
### Bugfix
- Quelques corrections de mises en page.
- Correction dans certains calculs des pouvoirs alternatifs / dynamiques.

## Version 1.4.1
### Bugfix
- Correction d'un oubli suite à la dernière mise à jour permettant aussi de sélectionner la défense passive contre laquelle le jet d'attaque est opposé !

## Version 1.4.0
### Améliorations
- Âjout d'un bouton sur la droite des attaques permettant d'entrer dans les paramètres avances.
Ceux-ci permettant de définir qu'une attaque n'a pas de jet d'attaque (par ex. si la portée est "Perception"). Dans ce cas, la fenêtre apparaitra dans le tchat pour indiquer le DD de la défense ou pour afficher le bouton permettant de faire le jet de défense.

Il est aussi possible de définir la base du jet de défense. Pour un jet de défense de Robustesse, le Standard est 15 + rang d'effet et pour les autres, c'est 10 + rang d'effet. Dans de rares cas, cette base peut être modifiée, et c'est ainsi possible grâce à ça. A noter que lorsque vous sélectionnez une autre défense, les modifications faites à cette base sont remise à zéro pour correspondre au standard de la défense sélectionnée.

- Ajout de la possibilité d'ajouter manuellement une attaque.
En plus des paramètres avancés susmentionnés, il sera possible de définir le nom de cette attaque dans les paramètres avancés.
Il sera aussi possible de définir son total d'attaque librement.

- Ajout de la possibilité de drag & drop les différents boutons de jets dans la barre de macro.
- Uniformisation de l'affichage des boutons "Ajouter" sur la fiche.

### Bugfix
- Correction d'un problème avec les textarea de la fiche, qui ajoutait des indentations dans certains cas.

## Version 1.3.0
### Bugfix
- Correction d'un problème de traduction dans les status.

## Version 1.3.0
### Bugfix
- Correction encore de quelques critiques non pris en compte.

### Améliorations
- Ajout du logo de Mutants & Masterminds en haut à gauche, à la place de celui de Foundry.

## Version 1.2.6
### Bugfix
- Correction de critiques qui n'étaient pas pris en compte.

## Version 1.2.5
### Bugfix
- Correction d'un problème de mise en page dans les pouvoirs.
- Correction d'un bug dans le comptage du total des scores d'attaques.

## Version 1.2.4
### Bugfix
- Correction de l'affichage des noms de pouvoirs trop long.
Ils seront à présent coupé pour éviter tout débordement.
Leur taille a également été réduite pour améliorer ça.

## Version 1.2.3
### Bugfix
- Correction d'un bug sur les pouvoirs alternatifs/dynamiques empêchant de choisir un pouvoir principal.

## Version 1.2.2
### Bugfix
- Correction d'un bug sur les pouvoirs alternatifs.

## Version 1.2.1
### Bugfix
- Correction d'un bug sur le glisser - déposé des modificateurs.

## Version 1.2
### Bugfix
- Correction d'un bug sur le décompte des PP des compétences.

### Améliorations
- Ajout des fiches limitées pour les QG, Véhicules et Personnages.

## Version 1.1
### Bugfix
- Correction d'un bug sur l'initiative

### Améliorations
- Amélioration du design des jets d'initiatives.
- Ajout des images personnalisables pour tous les objets et acteurs.
- Redimensionnement de la taille à l'ouverture des fenêtres.
- Modifications des statuts pour qu'ils correspondent à ceux de Mutants & Masterminds.

## Version 1.0
Sortie officielle de la fiche Mutants & Masterminds 3E
