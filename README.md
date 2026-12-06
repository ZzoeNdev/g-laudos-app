# G Laudos — G Serviço e Caça Vazamentos

Aplicativo web instalável (PWA) para preencher e gerar o laudo técnico da **G Serviço e Caça Vazamentos** direto do celular, com download em PDF no mesmo padrão do laudo original.

O app abre com um laudo de exemplo já preenchido. Use **“Começar do zero”** para limpar os dados e iniciar um novo atendimento.

---

## O que ele faz

- Dados do cliente, serviço, pagamento, informações adicionais e fotos.
- Busca automática de rua, bairro e cidade ao digitar o CEP (ViaCEP).
- Pré-visualização ao vivo de uma folha A4 idêntica ao laudo impresso.
- Três fotos: **Antes**, **Depois** e **Local do reparo**.
- PDF gerado no próprio navegador, sem servidor.
- Layout escuro premium, responsivo e pensado para uso em campo.
- Instalável na tela inicial do Android e do iPhone.
- Rascunho salvo automaticamente neste dispositivo:
  - textos em `localStorage`;
  - fotos em `IndexedDB`.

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

- Netlify (arraste a pasta em app.netlify.com/drop)
- Vercel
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
├─ index.html              # interface + folha do laudo
├─ styles.css              # tema escuro da interface + estilos do PDF
├─ app.js                  # formulário, fotos, persistência e geração do PDF
├─ manifest.webmanifest    # configuração do PWA
├─ sw.js                   # cache offline
├─ assets/
│  ├─ logo.jpg             # logo fixa da empresa
│  ├─ demo-*.jpg           # fotos do laudo de exemplo
│  ├─ fonts/               # fontes locais (Inter e Arimo)
│  └─ icons/               # ícones do app/PWA
└─ vendor/
   ├─ html2canvas.min.js   # captura da folha
   └─ jspdf.umd.min.js     # montagem do PDF
```

---

## Personalização

### Dados fixos da empresa

Os dados da G Serviço e Caça Vazamentos ficam no cabeçalho da folha, em `index.html` (classe `doc-head`). A assinatura e o rodapé também estão na folha, dentro de `#paper`.

### Opções de pagamento

Edite os `<label class="pay-chip">` dentro de `#paymentGrid`, em `index.html`. O valor enviado ao laudo é o atributo `value` do radio.

### Fotos de exemplo

Substitua os arquivos:

- `assets/demo-antes.jpg`
- `assets/demo-depois.jpg`
- `assets/demo-local.jpg`

Mantenha os mesmos nomes ou ajuste a lista `DEMO_PHOTOS` em `app.js`.

### Cores do app

O tema escuro fica no final de `styles.css`, no bloco **DARK PREMIUM THEME**. As variáveis principais são:

```css
--bg: #05070f;
--electric: #4d8dff;
--text: #eef3ff;
```

A folha do PDF é independente do tema e continua branca, com as cores originais do laudo.

---

## Sobre o PDF

- Tamanho da página: **595,5 × 842,25 pt** (A4).
- Captura em escala **3×** para texto e fotos nítidos.
- O PDF é gerado exatamente como a pré-visualização.
- As fotos são recortadas em quadrado e comprimidas antes de entrar no laudo.
- Se o conteúdo ficar muito longo, o app reduz levemente os espaçamentos para manter **uma página**. O rodapé avisa quando for necessário encurtar textos.

---

## Privacidade

Textos e fotos ficam salvos apenas no navegador do próprio dispositivo. Ao usar **Novo laudo**, os dados e as fotos atuais são apagados.

A única consulta externa é a busca de CEP: ao completar os 8 números, apenas o CEP é enviado ao **ViaCEP** (e, se necessário, à **BrasilAPI**) para retornar rua, bairro e cidade. Nenhum outro dado do laudo é enviado. Os endereços consultados ficam em cache no aparelho para as próximas buscas.

---

## Créditos

- [jsPDF](https://github.com/parallax/jsPDF)
- [html2canvas](https://html2canvas.hertzen.com/)
- Fonte [Inter](https://rsms.me/inter/) e [Arimo](https://fonts.google.com/specimen/Arimo)
