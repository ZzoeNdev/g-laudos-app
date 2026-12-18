# G Laudos - Gota Caça Vazamentos

Aplicativo web instalável (PWA) para criar, guardar e gerar o laudo técnico da **Gota Caça Vazamentos** direto do celular, com download em PDF no mesmo padrão do laudo original.

O app abre em um **painel em blocos**, com laudos, recibos, orçamentos, agenda, clientes e a assinatura do técnico. Cada laudo é montado em 5 etapas: cliente, serviço, pagamento, fotos e revisão. Os recibos e os orçamentos são emitidos em um formulário único, no mesmo padrão A4. A agenda guarda compromissos, lembra os horários e abre o Waze direto no endereço. O módulo **Lançamentos** controla gastos e recebimentos do mês e mostra o lucro do dia e do mês.

---

## O que ele faz

- Painel com agenda, assinatura e cartões compactos de **laudos, recibos, orçamentos e clientes**, que mostram apenas as quantidades e abrem a lista completa ao tocar.
- Laudo em etapas, com opção de **pular** qualquer etapa e voltar depois.
- **Recibo de pagamento** com pagador, CPF/CNPJ, endereço, valor, serviço, forma de pagamento e PDF A4.
- **Orçamento de serviços** no modelo da proposta da empresa: cliente, vários serviços com quantidade e valor unitário, desconto opcional, total, validade, relatório e assinatura, com PDF A4.
- Ao tocar em um cliente, o app pergunta se você quer um **laudo**, um **recibo** ou um **orçamento**, já com os dados preenchidos.
- Cliente salvo automaticamente a cada laudo ou recibo e reaproveitado em um toque.
- **Editar e excluir cliente** pela lista de clientes, sem perder os laudos e recibos já emitidos.
- **Consulta de CNPJ** pela BrasilAPI: ao digitar o CNPJ, razão social, endereço, CEP, telefone e e-mail são preenchidos automaticamente.
- **Validação de CPF/CNPJ** no laudo e no recibo, com aviso imediato quando o número está errado.
- **CEP do pagador no recibo**, com busca automática de endereço igual à do laudo.
- **Leitura de conta de água por foto**: oferece tirar a foto na hora pela câmera ou escolher uma imagem da galeria, lê no OCR local (Tesseract.js) e preenche nome, CPF/CNPJ, telefone, CEP, endereço, número, bairro, cidade e matrícula para revisão. Funciona também com a conta do **DAAE**, que traz proprietário, endereço e matrícula em blocos.
- **Agenda de compromissos** com cliente, telefone, serviço, data, horário, duração, endereço e status (**Agendado, Confirmado, Reagendado, Concluído, Cancelado**), com os compromissos salvos no topo da aba. O cadastro começa pelo **CEP**, que preenche a rua e já leva ao número; o nome do cliente é opcional.
- Compromissos **concluídos, reagendados ou cancelados saem da agenda principal** e ficam resumidos em um cartão compacto com a quantidade; toque no cartão para ver todos e abrir cada um para trocar o status, editar os dados ou apagar.
- **Lembretes** **1 hora antes** e depois **a cada 10 minutos até o horário** do compromisso, usando a API de notificações do navegador quando permitida. Compromissos concluídos ou cancelados não geram aviso.
- **Financeiro/Lançamentos** com gastos de materiais, gastos do dia e recebimentos de serviços, criados na mão, ditados por voz (inclusive pelo microfone da tela inicial) ou oferecidos ao concluir um laudo ou recibo.
- **Lançamentos iguais são somados em uma única linha** (ex.: dois “pagamento do Enzzo” de R$ 150 viram um de R$ 300); ao tocar na linha, o **extrato** mostra cada lançamento separado para editar ou excluir.
- **Categorização automática** dos lançamentos (ex.: “gasolina 100” vira Transporte; “pagamento Enzzo 100” vira Pagamentos), com aviso quando um gasto ou entrada parecido já existe na mesma categoria.
- **Lucro do dia e do mês** comparando entradas e gastos, com os totais mensais recomeçando quando o mês vira.
- Atalho **Waze** para o endereço do compromisso, com o **Google Maps** como alternativa.
- **Envio do PDF do laudo pelo WhatsApp**: o app baixa o PDF e abre a conversa do telefone informado, sem texto automático e sem WhatsApp Web.
- Endereço preenchido pela busca de CEP (ViaCEP, com BrasilAPI como reserva).
- Campo de número da residência e CPF/CNPJ com máscara automática.
- Campo de **identificação do imóvel / matrícula**, impresso no laudo.
- Garantia de 90 dias para o serviço executado, já impressa no laudo.
- Três fotos: **Antes**, **Depois** e **Local do reparo** (aceita HEIC do celular).
- **Assinatura desenhada com o dedo ou o mouse**, salva no aparelho e aplicada em todos os laudos e recibos.
- **Cidade da assinatura pela localização atual**: ao abrir um laudo, recibo ou orçamento novo, o app usa a localização do aparelho para detectar a cidade (ex.: “Araraquara, 15/12/2026” vira “Matão, 15/12/2026” se você estiver em Matão). A última cidade detectada fica guardada para funcionar offline, e se você digitar a cidade manualmente o app respeita a sua edição.
- Pré-visualização ao vivo de uma folha A4 idêntica ao laudo impresso.
- PDF gerado no próprio navegador, sem servidor. No laudo, o PDF é baixado e o WhatsApp abre na conversa do cliente; no recibo, abre a **folha de compartilhamento do celular** (WhatsApp, e-mail etc.).
- Ao concluir um laudo, o app oferece criar o **recibo do pagamento** com os mesmos dados.
- Layout claro premium, responsivo e pensado para uso em campo.
- Instalável na tela inicial do Android e do iPhone.

---

## Como usar

1. **Novo laudo** abre a etapa 1 (cliente). Se já existir um cliente salvo, escolha na lista para preencher tudo.
2. Avance com **Próximo** ou use **Pular etapa** para deixar algo para depois.
3. Na etapa **Fotos**, toque em cada espaço para escolher ou tirar a foto.
4. Na etapa **Revisar**, confira número, data e cidade e toque em **Salvar laudo** ou **Compartilhar**.
5. O laudo fica em **Laudos** e o cliente em **Clientes**. A assinatura fica em **Minha assinatura**.
6. Ao concluir, o app oferece criar um **recibo** com os dados do laudo.

### Recibo

1. Toque no **+** da barra inferior e escolha **Recibo**, ou toque em um cliente e escolha **Recibo**.
2. O pagador entra preenchido; toque em **Editar dados** se precisar mudar algo.
3. CPF/CNPJ, CEP e telefone do pagador podem ser preenchidos na mão ou consultados automaticamente. O app valida o CPF/CNPJ antes de salvar.
4. Preencha o valor, o serviço, a descrição e a forma de pagamento.
5. Confira a prévia A4 e toque em **Compartilhar**. O recibo também fica salvo em **Recibos**.

### Orçamento

1. Toque no **+** da barra inferior e escolha **Orçamento**, ou toque em um cliente e escolha **Orçamento**.
2. O número sai no padrão `001-2026` e a data já vem preenchida. Se o cliente estiver salvo, escolha na lista para preencher nome, razão social, CPF/CNPJ, endereço, cidade, e-mail e telefone.
3. Em **Serviços**, descreva cada item, informe a quantidade e o valor unitário. Use **Adicionar** para incluir mais serviços e a lixeira para remover.
4. Se precisar, informe um **desconto** em reais e a **validade** da proposta (ex.: `15 dias`). O total é calculado na hora.
5. Preencha o **relatório** (observações impressas) e confira a prévia A4.
6. Toque em **Salvar** para guardar em **Orçamentos** ou em **Compartilhar** para gerar o PDF e abrir a folha de compartilhamento do celular. A assinatura salva entra automaticamente.

### Conta de água por foto

1. No laudo (etapa **Cliente**) ou no recibo, toque em **Ler conta de água**.
2. Escolha **Tirar foto** para abrir a câmera na hora ou **Escolher foto** para usar uma imagem da galeria. Enquadre a conta inteira, com nome e endereço legíveis.
3. O app lê a imagem no próprio aparelho e preenche os campos que encontrar.
4. Confira e corrija os dados na janela de revisão e toque em **Usar estes dados**.
5. Se o leitor não conseguir ler a foto, os campos continuam disponíveis para preencher na mão.

A primeira leitura carrega o motor de OCR local (`vendor/tesseract/`, com o idioma português). Depois disso, o navegador guarda os arquivos em cache. Nenhuma foto é enviada para servidor.

### Agenda e lembretes

1. Abra **Agenda** na barra inferior ou no bloco do painel. Os compromissos já salvos aparecem no topo da aba, acima do formulário.
2. Comece pelo **CEP**: rua, bairro e cidade são preenchidos automaticamente e o campo **Número** aparece para completar. Depois informe cliente (opcional), telefone, serviço, data, horário e duração e escolha o **status** (Agendado, Confirmado, Reagendado, Concluído ou Cancelado).
3. Compromissos com status **Concluído**, **Reagendado** ou **Cancelado** saem da lista principal e ficam em um cartão compacto com a quantidade de arquivados. Toque no cartão para abrir a lista completa, separada por status, com os dados de cada compromisso.
4. Toque no compromisso (nome/data) para abrir o status: ali você troca o status, edita os dados ou apaga.
5. O CEP consulta ViaCEP, com BrasilAPI como reserva. Se preferir, escolha um **Cliente já salvo** para preencher nome, telefone e endereço, ou use o campo **Endereço** livre quando não houver CEP.
6. Toque em **Salvar compromisso**. Também é possível criar um compromisso pelo **+** da barra inferior, escolhendo **Compromisso na agenda**.
7. No cartão do compromisso, **Waze** abre a navegação e **Maps** fica como alternativa.
8. Toque em **Ativar lembretes** e permita notificações. O app avisa **1 hora antes** e depois **a cada 10 minutos até o horário** (60, 50, 40, 30, 20 e 10 minutos antes, e na hora).

Os lembretes usam a API de notificações e o service worker. No iPhone, as notificações exigem o app instalado na Tela de Início. Como não há servidor de push, os avisos são disparados enquanto o app está aberto ou ao voltar para ele; por isso, mantenha a agenda aberta ou o app em segundo plano no celular. Sem permissão de notificação, o aviso aparece como mensagem dentro do app.

### Financeiro / Lançamentos

1. No painel, toque em **Lançamentos**, acima dos blocos de resumo. A aba mostra entradas, gastos, lucro do mês, o resumo de hoje e a lista do mês.
2. Toque em **Novo lançamento** ou nos cartões **Entradas do mês** / **Gastos do mês** e escolha **Gasto** ou **Entrada**.
3. Escreva ou **fale** o lançamento no campo de texto (ex.: “gasolina 100” ou “recebimento cliente 500”). O app identifica o valor e a categoria; ajuste se precisar. Na tela inicial, o **microfone ao lado de Lançamentos** abre o cadastro já ouvindo: comece falando “gasto” ou “entrada” e o tipo é escolhido sozinho.
4. Valores quebrados aceitam vírgula normalmente (ex.: `82,02`). O campo mostra a formatação em reais ao sair do campo.
5. Confira data, categoria, descrição e toque em **Salvar lançamento**.
6. Se já existir um lançamento parecido no mesmo mês (mesmo item ou mesma categoria e valor), o app pergunta antes de registrar de novo.
7. A lista do mês tem **abas por categoria** e só mostra categorias que têm lançamentos. Toque em **Tudo** para ver todos ou em **Alimentação**, **Automóvel**, **Serviços** etc. para filtrar. Gastos de carro (gasolina, manutenção, pneu, pedágio, Uber e afins) entram em **Automóvel**; comida entra em **Alimentação**.
8. Lançamentos iguais (mesmo tipo, categoria e descrição) aparecem somados em uma única linha com o total e a quantidade. Toque nessa linha para abrir o **extrato**, com cada lançamento separado, e editar ou excluir individualmente.
9. Ao concluir um **laudo**, o app oferece lançar o valor recebido; ao salvar um **recibo**, oferece lançar a entrada correspondente. Você também pode lançar tudo manualmente, sem depender de documento.

Os totais são sempre do mês atual: ao virar o mês, o lucro e os gastos começam zerados, e os lançamentos antigos continuam guardados.

### Compartilhar o PDF no WhatsApp

No passo **Revisar** do laudo, toque em **Compartilhar**. O PDF é baixado no aparelho e o WhatsApp abre direto na conversa do telefone informado no laudo. No WhatsApp, toque em **Anexar > Documento** e escolha o PDF baixado. O app não envia texto automático e não abre o WhatsApp Web.

O arquivo é anexado manualmente porque o WhatsApp não permite que um site envie um arquivo para um número específico; a conversa, porém, já abre no contato certo.

### Clientes

Na aba **Clientes**, cada cartão abre o laudo ou o recibo daquele cliente. Os botões de lápis e lixeira editam ou excluem o cadastro. Excluir o cliente não apaga laudos nem recibos já salvos.

### Assinatura

1. Toque em **Minha assinatura** e desenhe com o dedo ou o mouse.
2. Toque em **Salvar assinatura**. Ela fica guardada só neste aparelho e entra em todos os documentos.
3. Para trocar depois, abra **Minha assinatura**, desenhe novamente e salve.

### Dados da empresa

No fim do painel inicial existe o botão discreto **Dados da empresa**. Por ele você ajusta nome, razão social, CNPJ, endereço, telefone, e-mail, frase do cabeçalho, responsável e cargo — tudo aparece no laudo, no recibo e no orçamento.

---

## Nuvem, login e equipe

O app pode funcionar **só no aparelho** (padrão) ou com **conta na nuvem**. Com a nuvem ligada:

- Todo mundo entra com **e-mail e senha**.
- O **dono** vê e controla os acessos da equipe: cria convites, define de quem cada pessoa depende, renomeia, desativa e reativa.
- Cada conta tem os **próprios dados isolados**: laudos, recibos, orçamentos, clientes, agenda, financeiro e dados da empresa. Um **dependente nunca vê os dados do dono** (nem de quem está acima dele).
- O dependente começa com a **conta zerada** ao entrar pela primeira vez. O que ele criar ou lançar aparece para o dono (e para quem estiver acima dele na hierarquia) em uma **seção separada “da equipe”**, com o nome de quem criou, somente para visualizar.
- No **financeiro**, o dono continua vendo os próprios cartões (entradas, gastos e lucro do mês) e, abaixo, vê separadamente o resultado de cada dependente e a **soma de todos** (você + equipe) no mês.
- Na home, o cartão **Equipe** lista os dependentes; ao tocar em um deles abre um **popup com o sistema completo daquele dependente** (Início, Laudos, Recibos, Orçamentos, Agenda, Clientes e Financeiro), somente para visualização, com os dados e os dados da empresa dele.
- A sincronização usa consultas em lote e chamadas em paralelo para puxar e enviar os dados mais rápido.
- No **primeiro login do dono**, os dados que já estavam no navegador são enviados para a conta automaticamente (uma cópia continua no aparelho).
- Sem internet, o app abre com a última cópia local e sincroniza quando a conexão volta.

### Configurar o Supabase (uma vez)

1. Crie uma conta em [supabase.com](https://supabase.com) e um projeto novo (região **South America (São Paulo)**).
2. No projeto, abra **SQL Editor → New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Sign In / Providers → Email**, desligue **Confirm email** (assim a conta já entra direto após o cadastro).
4. Em **Project Settings → API**, copie **Project URL** e **anon public**.
5. Cole os dois valores em `cloud-config.js`:

```js
window.GLAUDOS_CLOUD = {
  url: "https://SEU-PROJETO.supabase.co",
  anonKey: "SUA-ANON-KEY"
};
```

6. Publique o app de novo. A tela de login aparece na primeira abertura.

> A chave `anon` é pública e pode ficar no site; quem protege os dados são as regras de segurança (RLS) do `schema.sql`. **Nunca** coloque a chave `service_role` no app.

### Primeiro acesso

1. Abra o app e toque em **Criar conta** (o dono).
2. Informe o **CNPJ da empresa** (obrigatório, válido e único por conta). O app consulta a BrasilAPI e já preenche razão social, nome, endereço, CEP, cidade, telefone e e-mail quando disponíveis.
3. Informe seu nome, e-mail e senha. O app cria a conta da empresa com os dados do CNPJ; logo, assinatura, responsável/cargo e frase do cabeçalho ficam para completar.
4. Ao abrir a tela inicial pela primeira vez, um **tutorial guiado** escurece e desfoca o fundo, destaca a engrenagem de ajustes e mostra o passo a passo: logo, dados da empresa, salvar, assinatura e primeiro laudo. Dá para pular; depois de concluído não aparece de novo.
5. Contas novas começam sem a marca Gota Caça Vazamentos. A conta antiga da Gota mantém os dados, a logo e o histórico salvos como estavam.
6. Toque no botão redondo com a sua inicial (topo) para abrir **Conta e equipe**.

### Criar acesso para alguém da equipe

1. Em **Conta e equipe → Novo acesso**, digite o nome e escolha **de quem** a pessoa depende (o dono ou outro acesso).
2. Toque em **Gerar código de convite** e envie o código (ex.: `K7M2QX`).
3. A pessoa instala o app, abre **Convite**, informa nome, e-mail, senha e o código.
4. Ela entra com a conta vazia e só vê o que ela mesma criar.
5. O que ela criar aparece no app do dono separado por pessoa (na página **Equipe** da home, nas listas de laudos, recibos, orçamentos, clientes, agenda e no financeiro), com o nome dela. O dono só visualiza esses itens; editar e excluir continua sendo de quem criou.

O dono pode **desativar** um acesso a qualquer momento; a pessoa é bloqueada no próximo acesso à nuvem. Também pode mudar a hierarquia pelo campo **Depende de**.

> Ao atualizar de uma versão anterior do app, rode novamente `supabase/schema.sql` no **SQL Editor** do Supabase. Ele migra os dados existentes (que passam a pertencer ao dono), adiciona o CNPJ obrigatório/único das contas donas e aplica as novas regras de isolamento por pessoa sem apagar nada. Se o app avisar para atualizar o banco, é porque esse passo ainda falta.

### Sair da conta

Em **Conta e equipe → Sair da conta**, o app sincroniza tudo e volta para a tela de login. A cópia local fica marcada para o usuário que saiu e é limpa automaticamente antes de carregar os dados de outra conta que entre no mesmo aparelho — assim um dependente nunca herda dados do dono (e vice-versa).

---

## Como rodar localmente

Na pasta do projeto:

```powershell
python -m http.server 8123
```

Depois abra:

```text
http://localhost:8123
```

> O service worker e a instalação como PWA só funcionam em **HTTPS** ou em **localhost**. Abrir o `index.html` direto por `file://` não ativa o modo offline/instalação.

---

## Como publicar

A pasta é 100% estática. Basta enviar todo o conteúdo para qualquer hospedagem estática:

- Vercel
- Netlify (arraste a pasta em app.netlify.com/drop)
- GitHub Pages
- Cloudflare Pages
- Hospedagem comum com HTTPS

**Importante:** publique a pasta `laudo-gservicos` inteira, mantendo `assets/`, `vendor/`, `sw.js` e `manifest.webmanifest` nos mesmos caminhos.

Ao publicar, use HTTPS para que o navegador permita instalar o app na tela inicial.

---

## Como instalar no celular

### Android (Chrome)

1. Abra o endereço publicado.
2. Toque no botão **Instalar** no topo do app ou no menu de três pontinhos.
3. Escolha **Instalar aplicativo** / **Adicionar à tela inicial**.

### iPhone (Safari)

1. Abra o endereço no Safari.
2. Toque em **Compartilhar**.
3. Escolha **Adicionar à Tela de Início**.

No computador, use o ícone de instalação na barra de endereço do Chrome ou Edge.

---

## Estrutura

```text
laudo-gservicos/
├─ index.html              # painel, laudo, recibo, orçamento, login e folhas do PDF
├─ styles.css              # tema claro da interface + estilos do PDF
├─ app.js                  # laudos, recibos, orçamentos, clientes, agenda, financeiro, assinatura, fotos e PDF
├─ cloud.js                # login, equipe e sincronização com o Supabase
├─ cloud-config.js         # URL e chave pública do seu projeto Supabase
├─ manifest.webmanifest    # configuração do PWA
├─ sw.js                   # cache offline
├─ supabase/
│  └─ schema.sql           # tabelas e regras de segurança (rodar uma vez no Supabase)
├─ assets/
│  ├─ logo.jpg             # logo fixa da empresa
│  ├─ fonts/               # fontes locais (Inter e Arimo)
│  └─ icons/               # ícones do app/PWA
└─ vendor/
   ├─ html2canvas.min.js   # captura da folha
   ├─ jspdf.umd.min.js     # montagem do PDF
   ├─ heic2any.min.js      # conversão de fotos HEIC do celular
   ├─ supabase.min.js      # cliente oficial do Supabase
   └─ tesseract/           # OCR local da conta de água + idioma português
```

---

## Personalização

### Dados fixos da empresa

Contas novas começam com `DEFAULT_COMPANY` em branco (sem marca nem dados da Gota) e preenchem os campos pelo CNPJ e pelo tutorial de primeiro acesso. Os dados antigos da conta Gota ficam em `LEGACY_GOTA_COMPANY` e são preservados automaticamente para workspaces que já usam essa marca. O usuário pode ajustar tudo pelo botão **Dados da empresa** (engrenagem no topo da home) e o app guarda a alteração no próprio aparelho (chave `glaudos.company.v1`).

### Opções de pagamento

Edite os `<label class="pay-chip">` dentro de `#paymentGrid`, em `index.html`. O valor enviado ao laudo é o atributo `value` do radio.

### Cores do app

O tema claro fica no final de `styles.css`, no bloco **DASHBOARD + WIZARD (v2)**. As variáveis principais são:

```css
--bg: #eef6fb;
--electric: #087da5;
--text: #0d2d3a;
```

A folha do PDF é independente do tema e continua branca, com as cores originais do laudo.

---

## Sobre o PDF

- Tamanho da página: **595,5 × 842,25 pt** (A4).
- Captura em escala **3×** para texto e fotos nítidos.
- O PDF é gerado exatamente como a pré-visualização.
- As fotos são recortadas em quadrado e comprimidas antes de entrar no laudo.
- A assinatura é desenhada no app e aplicada abaixo da cidade e data, com o fundo transparente.
- O recibo usa a mesma folha A4, com cabeçalho, faixa azul, serviços, pagamento, assinatura e rodapé.
- O orçamento segue o modelo da proposta da empresa, com faixa azul, cliente, tabela de serviços, total, pagamento, validade, relatório e assinatura.
- No **laudo**, ao tocar em **Compartilhar**, o PDF é baixado e o WhatsApp abre na conversa do telefone do cliente; o arquivo é anexado em **Anexar > Documento**. Se o telefone não estiver preenchido, o PDF é apenas baixado e o app pede o número.
- No **recibo** e no **orçamento**, ao tocar em **Compartilhar**, o PDF abre a folha de compartilhamento do celular (WhatsApp, e-mail etc.), sem texto automático e sem abrir o WhatsApp Web. Em aparelhos que não suportam compartilhar arquivos, o PDF é baixado.
- Se o conteúdo ficar muito longo, o app reduz levemente os espaçamentos para manter **uma página**. O rodapé avisa quando for necessário encurtar textos.

---

## Onde ficam os dados

Tudo fica apenas no navegador do próprio dispositivo:

- **Laudos salvos** (dados e miniatura): `localStorage`, chave `glaudos.laudos.v1`.
- **Recibos salvos**: `localStorage`, chave `glaudos.recibos.v1`.
- **Orçamentos salvos**: `localStorage`, chave `glaudos.orcamentos.v1`.
- **Contador de orçamentos**: `localStorage`, chave `glaudos.orcamentos.counter.v1`.
- **Clientes salvos**: `localStorage`, chave `glaudos.clientes.v1`.
- **Agenda**: `localStorage`, chave `glaudos.agenda.v1`.
- **Lançamentos financeiros**: `localStorage`, chave `glaudos.finance.v1`.
- **Preferência de notificações**: `localStorage`, chave `glaudos.notify.pref.v1`.
- **Dados da empresa**: `localStorage`, chave `glaudos.company.v1`.
- **Fotos de cada laudo** e **assinatura**: `IndexedDB` (banco `glaudos-db`).
- **Rascunho em edição**: `localStorage` + `IndexedDB`.

Ao excluir um laudo, as fotos dele também são removidas. Laudos e recibos compartilham o mesmo contador de documentos. Limpar os dados do navegador apaga tudo, então mantenha os PDFs já baixados.

Com a **nuvem ligada**, cada conta sincroniza os próprios dados entre os seus aparelhos pelo Supabase. As regras de segurança (RLS) garantem que um dependente só acessa os registros dele (e de dependentes abaixo dele, se houver) e que o dono consegue ler os registros dos dependentes da conta, sem que um dependente consiga ler, alterar ou apagar os dados do dono. O app do dono guarda uma cópia em cache dos dados da equipe para continuar mostrando a seção “da equipe” mesmo sem internet. Se a internet cair, o app continua abrindo com a última cópia salva no aparelho e envia as alterações quando a conexão volta.

As consultas externas são apenas de CEP e CNPJ. Ao completar os 8 números do CEP, apenas o CEP é enviado ao **ViaCEP** (e, se necessário, à **BrasilAPI**). Ao digitar um CNPJ completo, apenas o CNPJ é enviado à **BrasilAPI** para retornar os dados públicos da empresa. Nenhum outro dado do laudo é enviado. Os resultados ficam em cache no aparelho para as próximas buscas.

A leitura da conta de água acontece inteiramente no navegador: a foto é processada em memória e o OCR usa os arquivos locais de `vendor/tesseract/`. A imagem não é enviada para nenhum servidor.

---

## Créditos

- [jsPDF](https://github.com/parallax/jsPDF)
- [html2canvas](https://html2canvas.hertzen.com/)
- [heic2any](https://github.com/alexcorvi/heic2any)
- Fonte [Inter](https://rsms.me/inter/) e [Arimo](https://fonts.google.com/specimen/Arimo)
