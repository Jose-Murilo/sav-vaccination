# SAV — Sistema de Agendamento de Vacinação

Protótipo acadêmico de Engenharia de Software. O SAV é uma aplicação web para consultar campanhas, reservar horários de vacinação e acompanhar os atendimentos. Os dados iniciais são fictícios e ficam no navegador.

## Como executar

Use Node.js 24 e npm. Na raiz do repositório, execute:

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Para conferir a qualidade e visualizar a versão de produção:

```sh
npm run lint
npm run build
npm run preview
```

A compilação gera o diretório `dist`. Ele pode ser publicado em hospedagem estática. As rotas usam hash, o que permite recarregar as páginas internas sem regras de redirecionamento na hospedagem. O projeto usa validação manual dos fluxos e não inclui uma suíte automatizada.

## Roteiro para apresentação

1. **Gestor de saúde.** Crie uma campanha com data inicial de hoje e idade mínima zero. Cadastre uma unidade ou selecione a UBS Centro. Em **Configurar vagas**, publique um horário de amanhã dentro do período da campanha, com uma vaga.
2. **Cidadão.** Troque de perfil e selecione Ana Paula Silva. Abra **Campanhas**, encontre a campanha criada e escolha a unidade e o horário. Confirme e verifique a reserva em **Meus agendamentos**. Para demonstrar cancelamento e reagendamento, reserve com mais de duas horas de antecedência e configure dois horários.
3. **Profissional de saúde.** Troque de perfil, abra **Agenda**, selecione a unidade e a data, busque por Ana e registre **Compareceu** ou **Faltou**. Recarregue a página para conferir a persistência.
4. **Gestor de saúde.** Volte ao painel de indicadores, selecione a campanha criada e confira o resultado do atendimento e a ocupação.

As datas de demonstração são calculadas em relação à primeira inicialização. A chave `sav-vaccination.v1` identifica os dados. Para abrir uma demonstração nova, use outro perfil do navegador ou uma sessão privada. Excluir essa chave apaga as alterações locais.

## Organização e decisões

- `src/features` contém as telas de sessão, cidadão, profissional e gestor. Formulários e filtros usam estado local à tela.
- `src/domain` contém os modelos e validações Zod, o horário de Brasília e as regras de cadastro, campanhas, vagas e agendamento.
- `src/data` contém a base fictícia, a leitura e gravação JSON em LocalStorage e o estado compartilhado em Zustand.
- `src/shared` e `src/index.css` concentram os componentes comuns e tokens visuais. O Figma é a fonte para estilo e layout. A Inter é servida com o próprio build.
- O acesso por perfil é demonstrativo. As operações de escrita leem o LocalStorage dentro de uma trava exclusiva quando a Web Locks API está disponível. Sem essa API, a operação relê a versão mais recente antes de gravar, sem garantia de atomicidade entre abas. Outros navegadores ou dispositivos mantêm cópias independentes.
- A idade é calculada na data da vacinação. Campanhas incluem o último dia do período. Reservas canceladas liberam a vaga. Comparecimentos e faltas permanecem no histórico e contam na ocupação do horário.
- Use somente dados fictícios. O armazenamento fica restrito ao navegador e pode ser apagado pelas configurações locais.

O escopo visual desta entrega é desktop. Os requisitos originais de layout mobile ficam para uma etapa posterior. O cabeçalho e o conteúdo usam o mesmo recuo de 32 px, com sidebar fixa de 256 px.

## Divergência da documentação original

O [PDF de requisitos](docs/requirements.pdf) e sua [transcrição](docs/requirements.md) foram preservados. A restrição acadêmica RNF24 previa HTML, CSS e JavaScript puro sem dependências externas. A decisão posterior adotou React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, React Router, Zustand, React Hook Form, Zod, Lucide React e date-fns. A RNF23 previa abrir arquivos diretamente no navegador. A distribuição atual usa arquivos estáticos servidos via HTTP. A aplicação permanece inteiramente no cliente, sem servidor de aplicação, banco de dados, APIs de negócio ou autenticação real.
