# SAV — Documento original de requisitos

Transcrição textual do PDF `requirements.pdf`, organizada por página. As tabelas mantêm a disposição textual extraída do original. As restrições e prioridades originais foram preservadas; as decisões técnicas posteriores devem ser registradas separadamente. Em caso de dúvida, consulte o PDF.

## Página 1

```text
  Sistema de Agendamento de Vacinação (SAV)
     Disciplina: Engenharia de Software
     Equipe: 
     Professor(a): Pedro Lucas Luz Costa
     Data: 18/11/2026


1. Introdução

           O Sistema de Agendamento de Vacinação (SAV) é um protótipo desenvolvido para a
           disciplina de Engenharia de Software. A proposta é mostrar como a tecnologia pode
           facilitar a organização e o acesso às campanhas de vacinação. Por meio de uma aplicação
           web simples, que funciona diretamente no navegador, a população pode consultar as
           campanhas disponíveis e realizar agendamentos. Já as equipes de saúde podem organizar
           as campanhas, cadastrar unidades, controlar as vagas e acompanhar os atendimentos e
           alguns indicadores básicos.

           O objetivo do SAV é tornar o processo de agendamento de vacinação mais organizado e
           acessível, reduzindo as dificuldades causadas pelo atendimento por ordem de chegada e
           pelo controle manual de vagas. O sistema foi desenvolvido com HTML, CSS e JavaScript.
           Além disso, o projeto permite colocar em prática os conhecimentos de Engenharia de
           Software, principalmente no levantamento de requisitos e na modelagem de casos de uso.


2. Descrição Geral
                   O sistema cobre o ciclo básico de uma campanha: o gestor cria a campanha, cadastra
           as unidades e define as vagas; o cidadão consulta as campanhas, agenda, reagenda ou
           cancela; o profissional de saúde consulta a agenda da unidade e registra o comparecimento;
           e o gestor acompanha indicadores simples. O usuário escolhe um perfil(Cidadão,
           Profissional de Saúde ou Gestor de Saúde) na tela inicial, e o sistema exibe as
           funcionalidades correspondentes.

                    Todos os dados (cidadãos, campanhas, unidades, vagas e agendamentos) são
           fictícios e gravados no localStorage do navegador. Cada navegador possui a sua própria
           cópia dos dados, e as vagas são controladas localmente, sem comunicação com servidor.

2.1 Objetivo
               ● Permitir o agendamento, o reagendamento e o cancelamento de vacinação em uma
                  interface web simples;
```

## Página 2

```text
              ● Garantir que somente cidadãos dentro da faixa etária da campanha ocupem as
                 vagas;
              ● Evitar excesso de reservas e agendamentos duplicados, controlando as vagas por
                 campanha, unidade, data e horário;
              ● Permitir que o profissional registre o comparecimento e que o gestor acompanhe
                 indicadores simples;
              ● Demonstrar as funcionalidades de cada ator por meio da seleção de perfil;

2.2 Premissas e restrições
              ● O sistema usa somente HTML, CSS e JavaScript e é executado no navegador;
              ● Os dados ficam no localStorage do navegador, ou seja,                         limpar os dados do
                 navegador apaga as informações;
              ● Os parâmetros numéricos (como o prazo mínimo de 2 horas para cancelar ou
                 reagendar), definidos como constantes no código;
              ● Prioridades: Alta (indispensável para a primeira versão), Média (deve entrar assim
                 que possível) e Baixa (pode ficar para versões futuras);
              ● Fora do escopo desta versão: autenticação real, recuperação de senha,
                 gerenciamento de usuários, cadastro de dependentes, lista de espera, QR Code,
                 notificações por e-mail ou SMS, carteira de vacinação digital, controle de estoque,
                 registro de eventos adversos, integração com a RNDS, auditoria avançada e
                 exportação de relatórios.


3. Requisitos Funcionais

3.1 Acesso, cadastro e dados de demonstração
      ID     Nome do Requisito            Descrição                                                           Prioridade

      RF01   Cadastro Básico de Cidadão   O sistema deverá permitir o cadastro básico de cidadãos com nome,   Alta
                                          CPF, data de nascimento e telefone (opcional), gravando-os no
                                          armazenamento local.

      RF02   Seleção Demonstrativa de     O sistema deverá exibir uma tela de seleção de perfil (Cidadão,     Alta
             Perfil                       Profissional de Saúde ou Gestor de Saúde) e apresentar apenas as
                                          funcionalidades do perfil escolhido; no perfil Cidadão, o usuário
                                          também escolhe qual cidadão cadastrado está representando.

      RF03   Dados de Demonstração e      O sistema deverá gravar todas as alterações no localStorage do      Alta
             Armazenamento Local          navegador.
```

## Página 3

```text
3.2 Campanhas, unidades e vagas
     ID     Nome do Requisito          Descrição                                                                Prioridade

     RF04   Gerenciamento de           O gestor deverá poder criar, editar e encerrar campanhas de vacinação,   Alta
            Campanhas                  informando nome, vacina, período (data inicial e final) e faixa etária
                                       (idade mínima e, opcionalmente, idade máxima).

     RF05   Cadastro de Unidades de    O gestor deverá poder cadastrar e editar unidades de saúde, com          Alta
            Saúde                      nome, endereço e horário de funcionamento.

     RF06   Configuração de Vagas      O gestor deverá poder configurar vagas por campanha, unidade, data e     Alta
                                       horário, definindo a quantidade de vagas de cada horário.

     RF07   Consulta de Campanhas e    O sistema deverá permitir consultar as campanhas e as unidades com       Alta
            Vagas                      vagas disponíveis, com filtros por vacina, unidade e data.



3.3 Agendamento
     ID     Nome do Requisito          Descrição                                                                Prioridade

     RF08   Agendamento de Vacinação   O cidadão deverá poder agendar uma dose escolhendo campanha,             Alta
                                       unidade, data e horário com vaga disponível.

     RF09   Validação de Idade         O sistema deverá validar, no momento do agendamento, se a idade do       Alta
                                       cidadão está dentro da faixa etária da campanha.

     RF10   Controle de Vagas e        O sistema deverá impedir o agendamento em horários sem vaga              Alta
            Duplicidade                disponível e o agendamento duplicado do mesmo cidadão na mesma
                                       campanha.

     RF11   Reagendamento              O cidadão deverá poder reagendar um agendamento para outro               Média
                                       horário disponível da mesma campanha, dentro do prazo permitido.

     RF12   Cancelamento               O cidadão deverá poder cancelar um agendamento dentro do prazo           Alta
                                       permitido, liberando a vaga.

     RF13   Consulta de Agendamentos   O cidadão deverá poder consultar seus agendamentos (futuros e            Alta
                                       passados) e o respectivo status (Agendado, Compareceu, Faltou ou
                                       Cancelado).



3.4 Atendimento e comparecimento
     ID     Nome do Requisito          Descrição                                                                Prioridade

     RF14   Consulta da Agenda da      O profissional de saúde deverá poder consultar a agenda de uma           Alta
            Unidade                    unidade por data, com a lista de agendados e a busca por nome ou CPF.

     RF15   Registro de                O profissional deverá poder registrar o comparecimento ou a falta de     Alta
            Comparecimento             um cidadão agendado.
```

## Página 4

```text
3.5 Indicadores
      ID      Nome do Requisito          Descrição                                                                 Prioridade

      RF16    Indicadores Simples        O gestor deverá poder consultar indicadores simples por campanha:         Média
                                         total de agendamentos, comparecimentos, faltas, cancelamentos e
                                         ocupação de vagas.




4. Requisitos Não Funcionais


4.1 Responsividade

      ID      Nome do Requisito          Descrição

      RNF01   Layout Mobile-First        A interface deve ser pensada primeiro para celular e se adaptar a telas
                                         de 320 px a 1920 px de largura.

      RNF02   Sem Rolagem Horizontal     Nenhuma tela deve exigir rolagem horizontal em qualquer largura
                                         dentro dessa faixa.

      RNF03   Uso por Toque              Botões e links devem ter área de toque suficiente (mínimo de 44 x 44
                                         px) para uso confortável no celular.


4.2 Acessibilidade
      ID      Nome do Requisito          Descrição

      RNF04   HTML Semântico e Rótulos   As telas devem usar HTML semântico, com rótulos associados a todos
                                         os campos de formulário.

      RNF05   Navegação por Teclado      Todas as funcionalidades devem poder ser usadas apenas com o
                                         teclado, com foco sempre visível.

      RNF06   Contraste e WCAG           O contraste de textos deve ser de pelo menos 4,5:1, tendo como
                                         referência a WCAG 2.1 nível AA.


4.3 Usabilidade
      ID      Nome do Requisito          Descrição

      RNF07   Agendamento Rápido         Um usuário novo deve concluir um agendamento em até 5 passos e 3
                                         minutos, sem treinamento.

      RNF08   Mensagens Claras           O sistema deve usar linguagem simples e mensagens de erro que
                                         digam o que houve e como corrigir.

      RNF09   Confirmação de Ações       O sistema deve pedir confirmação antes de ações irreversíveis, como o
              Irreversíveis              cancelamento.
```

## Página 5

```text
4.4 Desempenho
      ID      Nome do Requisito            Descrição

      RNF10   Tempo de Resposta            As telas principais devem carregar e responder às ações em até 1
                                           segundo, em um computador comum.

      RNF11   Volume de Dados              O tempo de resposta deve ser mantido com até 500 agendamentos
                                           armazenados.

      RNF12   Consultas e Filtros          A consulta de vagas, os filtros e a busca por nome ou CPF devem exibir
                                           o resultado em até 1 segundo.


4.5 Organização do Código
      ID      Nome do Requisito            Descrição

      RNF13   Separação de                 O código deve separar estrutura (HTML), apresentação (CSS) e lógica
              Responsabilidades            (JavaScript).

      RNF14   Módulos de JavaScript        O JavaScript deve ser dividido em módulos de acesso a dados, regras
                                           de negócio e interface.

      RNF15   Regras Testáveis             As regras de negócio devem ficar em funções isoladas, com nomes
                                           claros e comentários nos trechos principais, para facilitar os testes.


4.6 Armazenamento Local
      ID      Nome do Requisito            Descrição

      RNF16   Persistência em JSON         Todos os dados devem ser gravados no localStorage, em formato JSON.

      RNF17   Dados Restritos ao           Os dados ficam restritos ao navegador do usuário, sem sincronização
              Navegador                    entre usuários ou dispositivos.

      RNF18   Recuperação de Dados         Se os dados estiverem ausentes ou corrompidos, o sistema deve
                                           recarregar os dados de demonstração e avisar o usuário.



4.7 Consistência das Vagas
      ID      Nome do Requisito            Descrição

      RNF19   Verificação e Gravação       A verificação de vaga e a gravação do agendamento devem ocorrer na
              Juntas                       mesma operação, lendo o localStorage imediatamente antes de gravar.

      RNF20   Limite de Vagas Respeitado   O número de vagas ocupadas nunca deve ultrapassar o total, mesmo
                                           com várias abas abertas no mesmo navegador.

      RNF21   Reagendamento Seguro         No reagendamento, a reserva da nova vaga e a liberação da anterior
                                           devem ocorrer na mesma operação, sem perder o agendamento
                                           original em caso de falha.
```

## Página 6

```text
4.8 Compatibilidade
      ID      Nome do Requisito        Descrição

      RNF22   Navegadores Suportados   O sistema deve funcionar nas duas últimas versões do Chrome, Edge,
                                       Firefox e Safari.

      RNF23   Execução sem Servidor    O sistema deve ser executado abrindo os arquivos estáticos no
                                       navegador, sem instalação e sem servidor.

      RNF24   Sem Dependências         O sistema deve usar apenas HTML, CSS e JavaScript puro, sem
              Externas                 bibliotecas ou serviços externos.



4.9 Localização
      ID      Nome do Requisito        Descrição

      RNF25   Idioma                   A interface e as mensagens devem estar em português do Brasil.

      RNF26   Datas e Fuso Horário     As datas devem usar o formato dd/mm/aaaa e os horários, o fuso de
                                       Brasília.

      RNF27   CPF com Máscara e        O campo de CPF deve ter máscara de formatação e validar os dígitos
              Validação                verificadores.



4.10 Gerenciamento de Versão
      ID      Nome do Requisito        Descrição

      RNF28   Repositório Git          Todo o código-fonte deve ser mantido em um repositório Git.

      RNF29   Commits Descritivos      Cada alteração deve ser registrada em um commit pequeno, com
                                       mensagem que explique o que mudou.

      RNF30   Versões com Tags         Cada entrega deve ser marcada com uma versão numerada (por
                                       exemplo, 1.0.0), mantendo a branch principal sempre estável.




5. Histórias de Usuário e Critérios de Aceitação
           As histórias descrevem funcionalidades do ponto de vista de quem utiliza o sistema. Os
           critérios de aceitação indicam condições observáveis para considerar cada história
           implementada corretamente. Os exemplos usam a estrutura “Dado / Quando / Então”.
```

## Página 7

```text
HU01 – Cadastrar cidadão
                   Como cidadão, quero me cadastrar informando meus dados básicos, para poder
             agendar minha vacinação.

       ID      Critério             Dado                              Quando                       Então

       CA1     Cadastro válido      que informo nome, CPF válido      envio o formulário           o cidadão é salvo no
                                    e data de nascimento                                           armazenamento local e passa a
                                                                                                   aparecer na seleção de cidadãos
                                                                                                   do perfil Cidadão

       CA2     CPF duplicado        que já existe cidadão             tento me cadastrar           o sistema informa que o CPF já
                                    cadastrado com o mesmo CPF                                     está cadastrado e não cria um
                                                                                                   novo registro

       CA3     Dados inválidos      que deixei campo obrigatório      envio o formulário           o sistema destaca os campos com
                                    vazio, informei CPF inválido ou                                erro e não grava o cadastro
                                    data de nascimento futura

      Prioridade: Alta | Requisitos: RF01 | Casos de uso: UC01

HU02 – Selecionar perfil
                     Como visitante, quero escolher o perfil (cidadão, profissional de saúde ou gestor de
             saúde), para demonstrar as funcionalidades de cada ator.

       ID      Critério             Dado                              Quando                       Então

       CA1     Escolha de perfil    que estou na tela inicial         seleciono um perfil          vejo apenas o menu e as telas
                                                                                                   desse perfil

       CA2     Seleção de cidadão   que escolhi o perfil Cidadão e    escolho um cidadão na        as consultas e os agendamentos
                                    há cidadãos cadastrados           lista                        passam a refletir esse cidadão

       CA3     Troca de perfil      que estou usando um perfil        uso a opção "Trocar          volto à tela de seleção e o perfil
                                                                      perfil"                      anterior deixa de estar ativo

       CA4     Primeiro acesso      que não há dados no               abro o protótipo             os dados iniciais (cidadãos,
                                    localStorage                                                   campanhas, unidades e vagas) são
                                                                                                   carregados e ficam disponíveis

      Prioridade: Alta | Requisitos: RF02, RF03, RNF06 | Casos de uso: UC02

HU03 – Consultar campanhas e vagas
                      Como cidadão, quero ver as campanhas e as unidades com vagas, para escolher o
             local e o horário mais convenientes.

       ID      Critério             Dado                              Quando                       Então

       CA1     Listagem             que há campanhas ativas           acesso a consulta            vejo as campanhas com vacina,
                                                                                                   faixa etária e período

       CA2     Filtros              que estou vendo as vagas          filtro por vacina, unidade   a lista exibe apenas as opções que
                                                                      ou data                      atendem aos filtros
```

## Página 8

```text
      ID      Critério              Dado                             Quando                   Então

      CA3     Sem vagas             que não há vagas para o filtro   consulto                 o sistema informa a
                                    escolhido                                                 indisponibilidade e sugere alterar
                                                                                              os filtros

      CA4     Campanha              que existe uma campanha          consulto as campanhas    ela aparece identificada como
              encerrada             encerrada                                                 encerrada e sem opção de
                                                                                              agendar

     Prioridade: Alta | Requisitos: RF07, RN02, RN06 | Casos de uso: UC03

HU04 – Agendar vacinação
                  Como cidadão, quero escolher campanha, unidade, data e horário e confirmar meu
            agendamento, para garantir minha dose sem enfrentar fila.

      ID      Critério              Dado                             Quando                   Então

      CA1     Agendamento com       que minha idade está dentro      confirmo o agendamento   a vaga é reservada, o status fica
              sucesso               da faixa da campanha e há                                 "Agendado" e vejo o resumo com
                                    vaga no horário escolhido                                 campanha, unidade, data e
                                                                                              horário

      CA2     Idade fora da faixa   que minha idade não atende à     tento agendar            o sistema informa a faixa exigida e
                                    faixa etária da campanha                                  não reserva a vaga

      CA3     Agendamento           que já tenho agendamento         tento agendar de novo    o sistema bloqueia e mostra o
              duplicado             ativo ou concluído na mesma                               agendamento existente
                                    campanha

      CA4     Vaga ocupada          que a última vaga foi ocupada    confirmo                 o sistema informa que o horário
                                    (por exemplo, em outra aba do                             foi preenchido e permite escolher
                                    mesmo navegador) antes da                                 outro horário
                                    minha confirmação

      CA5     Campanha              que a campanha está              tento agendar            o sistema não permite o
              encerrada             encerrada                                                 agendamento e informa o motivo

     Prioridade: Alta | Requisitos: RF08, RF09, RF10, RN01, RN02, RN03, RN06, RNF07 | Casos de uso: UC04, UC05

HU05 – Reagendar vacinação
                    Como cidadão, quero alterar a data ou o horário do meu agendamento, para ajustar
            a vacinação a imprevistos sem perder a vaga.

      ID      Critério              Dado                             Quando                   Então

      CA1     Reagendamento         que meu agendamento está         escolho novo horário     a nova vaga é reservada e a
              válido                dentro do prazo de alteração     com vaga                 anterior é liberada na mesma
                                                                                              operação

      CA2     Fora do prazo         que faltam menos de 2 horas      tento reagendar          o sistema informa que não é mais
                                    para o atendimento                                        possível e mantém o
                                                                                              agendamento

      CA3     Vaga ocupada          que a vaga do novo horário foi   confirmo                 o sistema informa e o
                                    ocupada antes da minha                                    agendamento original é mantido
                                    confirmação
```

## Página 9

```text
      ID      Critério             Dado                           Quando                       Então

      CA4     Campanha             que a campanha está            tento reagendar              o sistema não permite e informa
              encerrada            encerrada                                                   o motivo

     Prioridade: Alta | Requisitos: RF10, RF11, RN02, RN05, RN06, RNF07 | Casos de uso: UC06

HU06 – Cancelar agendamento
                    Como cidadão, quero cancelar um agendamento que não poderei cumprir, para
            liberar a vaga para outra pessoa.

      ID      Critério             Dado                           Quando                       Então

      CA1     Cancelamento         que o agendamento está         confirmo o                   o status muda para "Cancelado" e
              válido               dentro do prazo                cancelamento                 a vaga é liberada

      CA2     Confirmação          que solicitei cancelar         o sistema pede               o cancelamento só ocorre após eu
              prévia                                              confirmação                  confirmar

      CA3     Fora do prazo        que faltam menos de 2 horas    tento cancelar               o sistema informa a regra e não
                                   para o atendimento                                          permite a ação

      CA4     Vaga liberada        que cancelei um agendamento    consulto as vagas do         a vaga liberada aparece como
                                                                  mesmo horário                disponível

     Prioridade: Alta | Requisitos: RF12, RN02, RN04 | Casos de uso: UC07

HU07 – Consultar meus agendamentos
                  Como cidadão, quero ver meus agendamentos e o status de cada um, para
            acompanhar minha vacinação.

      ID      Critério             Dado                           Quando                       Então

      CA1     Listagem             que há um cidadão              acesso "Meus                 vejo os agendamentos futuros e
                                   selecionado                    agendamentos"                passados com campanha,
                                                                                               unidade, data, horário e status

      CA2     Sem                  que não tenho agendamentos     acesso "Meus                 vejo mensagem informativa, e
              agendamentos                                        agendamentos"                não um erro

      CA3     Ações disponíveis    que o agendamento está         vejo a lista                 encontro as opções de reagendar
                                   "Agendado" e dentro do prazo                                e cancelar; para os demais status,
                                                                                               as opções não aparecem

      CA4     Somente do           que troquei o cidadão          acesso "Meus                 vejo apenas os agendamentos do
              cidadão              selecionado                    agendamentos"                cidadão escolhido

     Prioridade: Alta | Requisitos: RF13 | Casos de uso: UC08
```

## Página 10

```text
HU08 – Consultar agenda da unidade
                   Como profissional de saúde, quero ver a agenda de uma unidade por data, para
            organizar o atendimento e me preparar para a demanda.

      ID      Critério              Dado                            Quando                      Então

      CA1     Agenda do dia         que escolhi uma unidade e       acesso a agenda             vejo os agendados ordenados por
                                    uma data                                                    horário, com nome do cidadão,
                                                                                                campanha e status

      CA2     Busca                 que quero localizar um          busco por nome ou CPF       a lista exibe somente os
                                    cidadão                                                     agendamentos correspondentes

      CA3     Sem                   que não há agendamentos na      acesso a agenda             vejo mensagem informativa
              agendamentos          unidade e na data escolhidas

     Prioridade: Alta | Requisitos: RF14 | Casos de uso: UC09

HU09 – Registrar comparecimento
                  Como profissional de saúde, quero registrar se o cidadão compareceu ou faltou,
            para manter o acompanhamento do atendimento correto.

      ID      Critério              Dado                            Quando                      Então

      CA1     Comparecimento        que o agendamento está com      marco "Compareceu"          o status muda para
                                    status "Agendado"                                           "Compareceu" e a vaga
                                                                                                permanece ocupada

      CA2     Falta                 que o cidadão não               marco "Faltou"              o status muda para "Faltou"
                                    compareceu

      CA3     Registro definitivo   que o comparecimento ou a       abro o agendamento          o sistema não permite alterar o
                                    falta já foi registrado                                     registro

      CA4     Persistência          que registrei o                 recarrego a página          o status continua registrado e é
                                    comparecimento                                              contabilizado nos indicadores

     Prioridade: Alta | Requisitos: RF15, RN02 | Casos de uso: UC10, UC09

HU10 – Gerenciar campanhas
                   Como gestor de saúde, quero criar e encerrar campanhas com faixa etária e
            período, para ofertar vacinação ao público correto no período planejado.

      ID      Critério              Dado                            Quando                      Então

      CA1     Criação               que informei nome, vacina,      salvo a campanha            ela aparece na lista e fica
                                    período e idade mínima                                      disponível para a configuração de
                                                                                                vagas

      CA2     Dados inválidos       que a data final é anterior à   tento salvar                o sistema rejeita e indica o erro
                                    inicial, ou a idade máxima é
                                    menor que a mínima

      CA3     Edição                que a campanha já possui        altero seus dados e salvo   os agendamentos existentes são
                                    agendamentos                                                mantidos sem alteração
```

## Página 11

```text
       ID     Critério             Dado                           Quando                    Então

       CA4    Encerramento         que a campanha está ativa      a encerro                 a campanha passa a "Encerrada"
              manual                                                                        e novos agendamentos são
                                                                                            bloqueados

       CA5    Encerramento por     que a data final da campanha   carrego as telas do       a campanha é tratada como
              prazo                foi atingida                   sistema                   encerrada e não aceita novos
                                                                                            agendamentos

     Prioridade: Alta | Requisitos: RF04, RN01, RN06 | Casos de uso: UC11

HU11 – Gerenciar unidades e vagas
                    Como gestor de saúde, quero cadastrar unidades e definir datas, horários e vagas
             por campanha, para distribuir a demanda conforme a capacidade de cada local.

       ID     Critério             Dado                           Quando                    Então

       CA1    Unidade              que informei nome, endereço    salvo                     a unidade fica disponível para
                                   e horário de funcionamento                               receber vagas

       CA2    Vagas                que há campanha ativa e        defino data, horário e    as vagas passam a ser exibidas
                                   unidade cadastrada             número de vagas           aos cidadãos

       CA3    Redução indevida     que existem vagas ocupadas     reduzo o total de vagas   o sistema bloqueia a alteração e
                                   em um horário                  abaixo do número de       informa o motivo
                                                                  vagas ocupadas

       CA4    Horário duplicado    que já existe horário para a   tento criá-lo de novo     o sistema rejeita e orienta a editar
                                   mesma campanha, unidade,                                 o horário existente
                                   data e hora

       CA5    Data fora do         que a data está fora do        tento salvar              o sistema rejeita e informa o
              período              período da campanha                                      período válido

     Prioridade: Alta | Requisitos: RF05, RF06, RN02 | Casos de uso: UC12

HU12 – Consultar indicadores
                   Como gestor de saúde, quero consultar indicadores simples de agendamento, para
             acompanhar a campanha e decidir ajustes na oferta de vagas.

       ID     Critério             Dado                           Quando                    Então

       CA1    Indicadores          que há agendamentos            acesso o painel           vejo o total de agendamentos,
                                   registrados                                              comparecimentos, faltas e
                                                                                            cancelamentos

       CA2    Ocupação             que há vagas configuradas      consulto o painel         vejo vagas ocupadas, vagas totais
                                                                                            e o percentual de ocupação

       CA3    Filtro por           que estou no painel            escolho uma campanha      os números refletem somente
              campanha                                                                      essa campanha

       CA4    Sem dados            que não há agendamentos        acesso o painel           os indicadores aparecem zerados,
                                                                                            com mensagem informativa

     Prioridade: Média | Requisitos: RF16, RN02 | Casos de uso: UC13
```

