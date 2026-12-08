# G Laudos - G Serviço e Caça Vazamentos

Aplicativo web instalável (PWA) para criar, guardar e gerar o laudo técnico da **G Serviço e Caça Vazamentos** direto do celular, com download em PDF no mesmo padrão do laudo original.

O app abre em um **painel em blocos**, com laudos, recibos, clientes e a assinatura do técnico. Cada laudo é montado em 5 etapas: cliente, serviço, pagamento, fotos e revisão. Os recibos são emitidos em um formulário único, no mesmo padrão A4.

---

## O que ele faz

- Painel em blocos com laudos, recibos, clientes e assinatura.
- Laudo em etapas, com opção de **pular** qualquer etapa e voltar depois.
- **Recibo de pagamento** com pagador, CPF/CNPJ, endereço, valor, serviço, forma de pagamento e PDF A4.
- Ao tocar em um cliente, o app pergunta se você quer um **laudo** ou um **recibo**, já com os dados preenchidos.
- Cliente salvo automaticamente a cada laudo ou recibo e reaproveitado em um toque.
- **Editar e excluir cliente** pela lista de clientes, sem perder os laudos e recibos já emitidos.
- **Consulta de CNPJ** pela BrasilAPI: ao digitar o CNPJ, razão social, endereço, CEP, telefone e e-mail são preenchidos automaticamente.
- **Validação de CPF/CNPJ** no laudo e no recibo, com aviso imediato quando o número está errado.
- **CEP do pagador no recibo**, com busca automática de endereço igual à do laudo.
- Endereço preenchido pela busca de CEP (ViaCEP, com BrasilAPI como reserva).
- Campo de número da residência e CPF/CNPJ com máscara automática.
- Campo de **identificação do imóvel / matrícula**, impresso no laudo.
- Garantia de 90 dias para o serviço executado, já impressa no laudo.
- Três fotos: **Antes**, **Depois** e **Local do reparo** (aceita HEIC do celular).
- **Assinatura desenhada com o dedo ou o mouse**, salva no aparelho e aplicada em todos os laudos e recibos.
- Pré-visualização ao vivo de uma folha A4 idêntica ao laudo impresso.
- PDF gerado no próprio navegador, sem servidor, e enviado pelo **WhatsApp**. Se o cliente tem telefone salvo, o app abre a conversa dele com a mensagem pronta; senão, abre o compartilhamento do celular (com download como alternativa).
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

### Clientes

Na aba **Clientes**, cada cartão abre o laudo ou o recibo daquele cliente. Os botões de lápis e lixeira editam ou excluem o cadastro. Excluir o cliente não apaga laudos nem recibos já salvos.

### Assinatura

1. Toque em **Minha assinatura** e desenhe com o dedo ou o mouse.
2. Toque em **Salvar assinatura**. Ela fica guardada só neste aparelho e entra em todos os documentos.
3. Para trocar depois, abra **Minha assinatura**, desenhe novamente e salve.

### Dados da empresa

No fim do painel inicial existe o botão discreto **Dados da empresa**. Por ele você ajusta nome, razão social, CNPJ, endereço, telefone, e-mail, frase do cabeçalho, responsável e cargo — tudo aparece no laudo e no recibo.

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
├─ index.html              # painel, laudo, recibo e folhas do PDF
├─ styles.css              # tema claro da interface + estilos do PDF
├─ app.js                  # laudos, recibos, clientes, assinatura, fotos e PDF
├─ manifest.webmanifest    # configuração do PWA
├─ sw.js                   # cache offline
├─ assets/
│  ├─ logo.jpg             # logo fixa da empresa
│  ├─ fonts/               # fontes locais (Inter e Arimo)
│  └─ icons/               # ícones do app/PWA
└─ vendor/
   ├─ html2canvas.min.js   # captura da folha
   ├─ jspdf.umd.min.js     # montagem do PDF
   └─ heic2any.min.js      # conversão de fotos HEIC do celular
```

---

## Personalização

### Dados fixos da empresa

Os valores padrão ficam em `DEFAULT_COMPANY`, no começo de `app.js`. O usuário pode ajustar tudo pelo botão **Dados da empresa**, no fim do painel, e o app guarda a alteração no próprio aparelho (chave `glaudos.company.v1`).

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
- Ao tocar em **Compartilhar**, o PDF é gerado e enviado pelo WhatsApp. Com telefone salvo no cliente, a conversa dele abre direto com a mensagem pronta; sem telefone, abre a folha de compartilhamento do celular. Em aparelhos sem esse recurso, o PDF é baixado e o WhatsApp Web abre com uma mensagem pronta.
- Se o conteúdo ficar muito longo, o app reduz levemente os espaçamentos para manter **uma página**. O rodapé avisa quando for necessário encurtar textos.

---

## Onde ficam os dados

Tudo fica apenas no navegador do próprio dispositivo:

- **Laudos salvos** (dados e miniatura): `localStorage`, chave `glaudos.laudos.v1`.
- **Recibos salvos**: `localStorage`, chave `glaudos.recibos.v1`.
- **Clientes salvos**: `localStorage`, chave `glaudos.clientes.v1`.
- **Dados da empresa**: `localStorage`, chave `glaudos.company.v1`.
- **Fotos de cada laudo** e **assinatura**: `IndexedDB` (banco `glaudos-db`).
- **Rascunho em edição**: `localStorage` + `IndexedDB`.

Ao excluir um laudo, as fotos dele também são removidas. Laudos e recibos compartilham o mesmo contador de documentos. Limpar os dados do navegador apaga tudo, então mantenha os PDFs já baixados.

As consultas externas são apenas de CEP e CNPJ. Ao completar os 8 números do CEP, apenas o CEP é enviado ao **ViaCEP** (e, se necessário, à **BrasilAPI**). Ao digitar um CNPJ completo, apenas o CNPJ é enviado à **BrasilAPI** para retornar os dados públicos da empresa. Nenhum outro dado do laudo é enviado. Os resultados ficam em cache no aparelho para as próximas buscas.

---

## Créditos

- [jsPDF](https://github.com/parallax/jsPDF)
- [html2canvas](https://html2canvas.hertzen.com/)
- [heic2any](https://github.com/alexcorvi/heic2any)
- Fonte [Inter](https://rsms.me/inter/) e [Arimo](https://fonts.google.com/specimen/Arimo)
