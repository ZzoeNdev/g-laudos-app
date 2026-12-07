# G Laudos - G Serviço e Caça Vazamentos

Aplicativo web instalável (PWA) para criar, guardar e gerar o laudo técnico da **G Serviço e Caça Vazamentos** direto do celular, com download em PDF no mesmo padrão do laudo original.

O app abre no **painel de laudos**, com os laudos já feitos, os clientes salvos e a assinatura do técnico. Cada laudo é montado em 5 etapas: cliente, serviço, pagamento, fotos e revisão.

---

## O que ele faz

- Painel inicial com laudos recentes, clientes e assinatura.
- Laudo em etapas, com opção de **pular** qualquer etapa e voltar depois.
- Cliente salvo automaticamente a cada laudo e reaproveitado em um toque.
- Endereço preenchido pela busca de CEP (ViaCEP, com BrasilAPI como reserva).
- Campo de número da residência e CPF/CNPJ com máscara automática.
- Garantia de 90 dias para o serviço executado, já impressa no laudo.
- Três fotos: **Antes**, **Depois** e **Local do reparo** (aceita HEIC do celular).
- Assinatura enviada uma única vez, salva no aparelho e aplicada em todos os laudos.
- Pré-visualização ao vivo de uma folha A4 idêntica ao laudo impresso.
- PDF gerado no próprio navegador, sem servidor.
- Layout claro premium, responsivo e pensado para uso em campo.
- Instalável na tela inicial do Android e do iPhone.

---

## Como usar

1. **Novo laudo** abre a etapa 1 (cliente). Se já existir um cliente salvo, escolha na lista para preencher tudo.
2. Avance com **Próximo** ou use **Pular etapa** para deixar algo para depois.
3. Na etapa **Fotos**, toque em cada espaço para escolher ou tirar a foto.
4. Na etapa **Revisar**, confira número, data e cidade e toque em **Salvar laudo** ou **Baixar PDF**.
5. O laudo fica em **Laudos** e o cliente em **Clientes**. A assinatura fica em **Minha assinatura**.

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
├─ index.html              # painel, etapas do laudo e folha do PDF
├─ styles.css              # tema claro da interface + estilos do PDF
├─ app.js                  # laudos, clientes, assinatura, fotos e PDF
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

Os dados da G Serviço e Caça Vazamentos ficam no cabeçalho da folha, em `index.html` (classe `doc-head`). A assinatura impressa e o rodapé também estão na folha, dentro de `#paper`.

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
- A assinatura tem o fundo claro removido e é aplicada abaixo da cidade e data.
- Se o conteúdo ficar muito longo, o app reduz levemente os espaçamentos para manter **uma página**. O rodapé avisa quando for necessário encurtar textos.

---

## Onde ficam os dados

Tudo fica apenas no navegador do próprio dispositivo:

- **Laudos salvos** (dados e miniatura): `localStorage`, chave `glaudos.laudos.v1`.
- **Clientes salvos**: `localStorage`, chave `glaudos.clientes.v1`.
- **Fotos de cada laudo** e **assinatura**: `IndexedDB` (banco `glaudos-db`).
- **Rascunho em edição**: `localStorage` + `IndexedDB`.

Ao excluir um laudo, as fotos dele também são removidas. Limpar os dados do navegador apaga tudo, então mantenha os PDFs já baixados.

A única consulta externa é a busca de CEP: ao completar os 8 números, apenas o CEP é enviado ao **ViaCEP** (e, se necessário, à **BrasilAPI**) para retornar rua, bairro e cidade. Nenhum outro dado do laudo é enviado. Os endereços consultados ficam em cache no aparelho para as próximas buscas.

---

## Créditos

- [jsPDF](https://github.com/parallax/jsPDF)
- [html2canvas](https://html2canvas.hertzen.com/)
- [heic2any](https://github.com/alexcorvi/heic2any)
- Fonte [Inter](https://rsms.me/inter/) e [Arimo](https://fonts.google.com/specimen/Arimo)
