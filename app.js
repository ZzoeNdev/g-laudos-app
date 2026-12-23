/* ============================================================
   G Laudos — app
   Painel de laudos, clientes, assinatura e geração de PDF.
   ============================================================ */

(() => {
  "use strict";

  const DRAFT_KEY = "glaudos.form.v1";
  const DRAFT_PHOTOS_KEY = "glaudos.photos.v1";
  const LAUDOS_KEY = "glaudos.laudos.v1";
  const RECIBOS_KEY = "glaudos.recibos.v1";
  const ORCAMENTOS_KEY = "glaudos.orcamentos.v1";
  const BUDGET_COUNTER_KEY = "glaudos.orcamentos.counter.v1";
  const TERMOS_KEY = "glaudos.termos.v1";
  const TERMO_COUNTER_KEY = "glaudos.termos.counter.v1";
  const ACCOUNT_CREATED_KEY = "glaudos.account.createdAt.v1";
  const CLIENTES_KEY = "glaudos.clientes.v1";
  const COUNTER_KEY = "glaudos.counter.v1";
  const CEP_CACHE_KEY = "glaudos.cep.cache.v1";
  const SIGNATURE_KEY = "glaudos.signature.v1";
  const COMPANY_KEY = "glaudos.company.v1";
  const CNPJ_CACHE_KEY = "glaudos.cnpj.cache.v1";
  const AGENDA_KEY = "glaudos.agenda.v1";
  const FINANCE_KEY = "glaudos.finance.v1";
  const NOTIFY_PREF_KEY = "glaudos.notify.pref.v1";
  const GEO_CITY_KEY = "glaudos.geo.city.v1";
  const THEME_KEY = "glaudos.theme.v1";
  const ACCENT_KEY = "glaudos.accent.v1";
  const HIDE_BALANCE_KEY = "glaudos.hideBalance.v1";
  const TUTORIAL_KEY = "glaudos.tutorial.v1";
  const BILL_AI_KEY_STORAGE = "glaudos.ai.geminiKey.v1";
  const BILL_AI_MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.0-flash"];
  const ACCENTS = ["aurora", "violet", "coral", "lime"];
  const ACCENT_BAR_COLORS = {
    light: { aurora: "#1E6FE0", violet: "#6C5CE7", coral: "#EE5F3B", lime: "#4E8A12" },
    dark: { aurora: "#2F8BFF", violet: "#B195FF", coral: "#FF9A76", lime: "#C8F54A" }
  };
  const AGENDA_REMINDER_OFFSETS = [60, 50, 40, 30, 20, 10, 0];

  const OLD_COMPANY_NAME_RE = /^g\s+servi[cç]os?\s+e\s+ca[cç]a\s+vazamentos$/i;
  function normalizeCompanyName(name) {
    return OLD_COMPANY_NAME_RE.test(String(name || "").trim()) ? "GOTA CAÇA VAZAMENTOS" : name;
  }

  const METRO_CITY_RE = /^regi[ãa]o metropolitana de\s+(.+)$/i;
  function cleanCityName(value) {
    let name = String(value || "").replace(/\s+/g, " ").trim();
    if (!name) return "";
    const metro = name.match(METRO_CITY_RE);
    if (metro) name = metro[1].trim();
    return name;
  }
  function normalizeCityText(value) {
    const text = String(value || "");
    if (!text) return "";
    return text.replace(/regi[ãa]o metropolitana de\s+([^,;\n]+)/gi, (_, city) => cleanCityName(city));
  }
  function cityWithState(city, state) {
    const name = cleanCityName(city);
    const uf = String(state || "").trim().toUpperCase();
    if (!name) return "";
    if (!uf) return name;
    if (new RegExp(`[-/]\\s*${uf}$`, "i").test(name)) return name;
    return `${name}-${uf}`;
  }

  const DEFAULT_DOC_COLOR = "#334155";
  // Dados antigos da conta Gota (mantidos só para a conta existente).
  const LEGACY_GOTA_COMPANY = {
    name: "GOTA CAÇA VAZAMENTOS",
    legal: "G SERVICOS E CACA VAZAMENTOS LTDA",
    cnpj: "29.911.934/0001-67",
    cep: "14802-424",
    address: "Avenida Joaquim Alves, 47",
    neighborhood: "Jardim Primavera",
    city: "Araraquara-SP",
    email: "cacavazamentoararaquara@gmail.com",
    phone: "+55 (16) 99220-2303",
    tagline: "Economize água, preserve seu patrimônio!",
    signerName: "José Rocha",
    signerRole: "Encanador técnico",
    logo: "",
    docColor: ""
  };
  // Contas novas começam sem marca e sem dados de empresa.
  const DEFAULT_COMPANY = {
    name: "",
    legal: "",
    cnpj: "",
    cep: "",
    address: "",
    neighborhood: "",
    city: "",
    email: "",
    phone: "",
    tagline: "",
    signerName: "",
    signerRole: "",
    logo: "",
    docColor: DEFAULT_DOC_COLOR
  };
  const DEFAULT_LOGO_SRC = "assets/logo.jpg";
  const PAYMENT_OPTIONS = [
    "Pix",
    "Cartão parcelado",
    "Dinheiro",
    "Cartão de crédito",
    "Cartão de débito",
    "Transferência bancária",
    "Boleto",
    "Outro"
  ];
  const BUDGET_PAYMENT_OPTIONS = [
    "Pix",
    "Dinheiro",
    "Transferência bancária",
    "Cartão de crédito",
    "Cartão de débito",
    "Cartão parcelado",
    "Boleto",
    "Outro"
  ];
  const DEFAULT_BUDGET_PAYMENT_MODES = [
    "Pix",
    "Dinheiro",
    "Transferência bancária",
    "Cartão de crédito",
    "Cartão de débito"
  ];
  // Contas criadas até este momento usam o modelo compacto de orçamento.
  const BUDGET_MODEL_CUTOFF = "2026-12-22T13:50:00Z";
  const TERMO_DEFAULT_TEXT = [
    "O serviço descrito neste termo foi executado e entregue pela empresa contratada, com as orientações técnicas necessárias para uso e conservação do local.",
    "A responsabilidade da empresa limita-se exclusivamente ao serviço descrito e ao escopo contratado. Após a entrega, o cliente assume integral responsabilidade por danos decorrentes de uso inadequado, falta de manutenção, modificações ou intervenções realizadas por terceiros, bem como por novos vazamentos, infiltrações, quebras ou problemas surgidos em outros pontos ou decorrentes de causas preexistentes.",
    "A empresa não se responsabiliza por danos a móveis, utensílios, acabamentos, pisos, revestimentos, estruturas ou instalações elétricas e de gás, salvo quando comprovadamente causados por dolo ou imperícia na execução do serviço contratado.",
    "A garantia, quando aplicável, abrange exclusivamente o serviço executado e as peças fornecidas pela empresa, nos prazos e condições indicados no laudo ou recibo correspondente, não cobrindo mau uso, alterações por terceiros ou novos problemas.",
    "O cliente declara ter recebido as orientações técnicas e estar de acordo com os termos acima, firmando o presente em duas vias de igual teor."
  ].join("\n\n");

  const PAPER_W = 794;   // 595.5pt @ 96dpi
  const PAPER_H = 1123;  // 842.25pt @ 96dpi
  const PDF_W = 595.5;
  const PDF_H = 842.25;

  const STEP_LABELS = ["Cliente", "Serviço", "Relatório", "Pagamento", "Fotos", "Revisar"];
  const LAST_STEP = STEP_LABELS.length - 1;
  const VIEWS = ["home", "laudos", "recibos", "orcamentos", "agenda", "clientes", "financeiro", "novo", "recibo", "orcamento", "termos", "termo"];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const body = document.body;

  const els = {
    form: $("#laudoForm"),
    reciboForm: $("#reciboForm"),
    budgetForm: $("#orcamentoForm"),
    termoForm: $("#termoForm"),
    paper: $("#paper"),
    receiptPaper: $("#receiptPaper"),
    budgetPaper: $("#budgetPaper"),
    termoPaper: $("#termoPaper"),
    paperStage: $("#paperStage"),
    paperScaler: $("#paperScaler"),
    previewPanel: $("#previewPanel"),
    previewFoot: $(".preview-foot"),
    paymentCustomWrap: $("#paymentCustomWrap"),
    descCounter: $("#descCounter"),
    infoCounter: $("#infoCounter"),
    toast: $("#toast"),
    busyOverlay: $("#busyOverlay"),
    installDialog: $("#installDialog"),
    signatureDialog: $("#signatureDialog"),
    confirmDialog: $("#confirmDialog"),
    docChoiceDialog: $("#docChoiceDialog"),
    clientDialog: $("#clientDialog"),
    companyDialog: $("#companyDialog"),
    billDialog: $("#billDialog"),
    financeDialog: $("#financeDialog"),
    billFileInput: $("#billFileInput"),
    billCameraInput: $("#billCameraInput"),
    installBtn: $("#installBtn"),
    closePreviewBtn: $("#closePreviewBtn"),
    wizardBack: $("#wizardBack"),
    wizardNext: $("#wizardNext"),
    wizardSave: $("#wizardSave"),
    wizardDownload: $("#wizardDownload"),
    wizardStatus: $("#wizardStatus"),
    photoCards: $$(".photo-card")
  };

  const todayISO = () => {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };

  const currentYear = () => new Date().getFullYear();

  const emptyState = () => ({
    laudoNumber: "",
    laudoDate: todayISO(),
    city: defaultCity(),
    clientName: "",
    clientCompany: "",
    clientCnpj: "",
    clientCep: "",
    clientAddress: "",
    clientNumber: "",
    clientComplement: "",
    clientNeighborhood: "",
    clientCity: "",
    propertyId: "",
    clientEmail: "",
    clientPhone: "",
    services: [{ title: "Caça vazamentos e serviço hidráulico", qty: "1", amount: "" }],
    serviceTitle: "Caça vazamentos e serviço hidráulico",
    hasWarranty: false,
    warrantyTime: "",
    report: "",
    serviceDescription: "",
    paymentModes: ["Pix"],
    paymentMode: "Pix",
    paymentCustom: "",
    additionalInfo: ""
  });

  function syncLaudoDerivedState(target) {
    const services = Array.isArray(target.services) && target.services.length
      ? target.services
      : [{ title: target.serviceTitle || "" }];
    // O valor de cada serviço é opcional: não aparece no laudo, mas fica salvo
    // para preencher o recibo e o lançamento financeiro.
    target.services = services.map((item) => ({
      title: String((item && item.title) || ""),
      qty: (() => {
        const digits = String(item && item.qty != null ? item.qty : "1").replace(/[^\d]/g, "").slice(0, 4);
        const n = Number(digits);
        return digits && n > 0 ? String(n) : "1";
      })(),
      amount: item && item.amount ? maskMoneyInput(item.amount) : ""
    }));
    target.serviceTitle = target.services.map((item) => item.title.trim()).filter(Boolean).join(" · ");
    target.hasWarranty = !!target.hasWarranty;
    target.warrantyTime = String(target.warrantyTime || "").trim();
    const report = typeof target.report === "string" ? target.report : "";
    target.report = report;
    // Compatibilidade: recibos e telas antigas ainda leem serviceDescription.
    target.serviceDescription = report;
    const modes = Array.isArray(target.paymentModes)
      ? target.paymentModes
      : (String(target.paymentMode || "").trim() ? [String(target.paymentMode).trim()] : []);
    target.paymentModes = modes.map((mode) => String(mode || "").trim()).filter(Boolean);
    target.paymentMode = target.paymentModes.join(", ");
    if (target.clientCity) target.clientCity = normalizeCityText(target.clientCity);
    return target;
  }

  function normalizeLaudoState(src) {
    const source = src || {};
    const legacyServices = Array.isArray(source.services) && source.services.length
      ? source.services
      : [{ title: source.serviceTitle || "", description: source.serviceDescription || "" }];
    // Laudos antigos guardavam o relatório dentro de cada serviço.
    const legacyReport = legacyServices
      .map((item) => String((item && item.description) || "").trim())
      .filter(Boolean)
      .join("\n\n");
    const base = { ...emptyState(), ...source };
    base.hasWarranty = source.hasWarranty === true || source.hasWarranty === "true" || source.hasWarranty === 1;
    base.warrantyTime = String(source.warrantyTime || "").trim();
    const hasOwnReport = typeof source.report === "string";
    base.report = hasOwnReport ? source.report : (legacyReport || String(source.serviceDescription || ""));
    base.services = legacyServices.map((item) => ({
      title: String((item && item.title) || ""),
      qty: (() => {
        const digits = String(item && item.qty != null ? item.qty : "1").replace(/[^\d]/g, "").slice(0, 4);
        const n = Number(digits);
        return digits && n > 0 ? String(n) : "1";
      })(),
      amount: item && item.amount ? maskMoneyInput(item.amount) : ""
    }));
    if (!base.services.length) base.services = [{ title: "", qty: "1", amount: "" }];
    if (!Array.isArray(base.paymentModes)) {
      const legacy = String(base.paymentMode || "").trim();
      base.paymentModes = legacy ? [legacy] : [];
    }
    return syncLaudoDerivedState(base);
  }

  function normalizeDocCityFields() {
    laudos.forEach((item) => {
      if (!item) return;
      if (item.clientCity) item.clientCity = normalizeCityText(item.clientCity);
      if (item.state) {
        if (item.state.clientCity) item.state.clientCity = normalizeCityText(item.state.clientCity);
        if (item.state.city) item.state.city = normalizeCityText(item.state.city);
      }
    });
    recibos.forEach((item) => {
      if (!item || !item.state) return;
      if (item.state.payerAddress) item.state.payerAddress = normalizeCityText(item.state.payerAddress);
      if (item.state.city) item.state.city = normalizeCityText(item.state.city);
    });
  }

  const emptyReceiptItem = () => ({ title: "", qty: "1", warranty: "90 DIAS", unit: "" });

  const emptyReceipt = () => ({
    number: "",
    date: todayISO(),
    city: defaultCity(),
    payerName: "",
    payerDoc: "",
    payerCep: "",
    payerPhone: "",
    payerAddress: "",
    payerNumber: "",
    amount: "",
    paymentMode: "Pix.",
    paymentCustom: "",
    items: [emptyReceiptItem()],
    serviceTitle: "",
    serviceDescription: "",
    sourceLaudoId: "",
    financeOffered: false,
    fromClient: false
  });

  const emptyBudgetItem = () => ({ description: "", qty: "1", unit: "" });

  const emptyBudget = () => ({
    number: "",
    date: todayISO(),
    validity: "15 dias",
    clientId: "",
    clientName: "",
    clientCompany: "",
    clientDoc: "",
    clientAddress: "",
    clientCity: "",
    clientEmail: "",
    clientPhone: "",
    items: [emptyBudgetItem()],
    discount: "",
    paymentModes: DEFAULT_BUDGET_PAYMENT_MODES.slice(),
    paymentCustom: "",
    city: defaultCity(),
    notes: ""
  });

  function emptyTermo() {
    return {
      number: "",
      date: todayISO(),
      clientId: "",
      clientName: "",
      clientDoc: "",
      clientAddress: "",
      clientPhone: "",
      service: "",
      text: TERMO_DEFAULT_TEXT,
      city: defaultCity()
    };
  }

  const BUDGET_BIND = {
    orcamentoNumber: "number",
    orcamentoDate: "date",
    orcamentoValidity: "validity",
    orcamentoClientName: "clientName",
    orcamentoClientCompany: "clientCompany",
    orcamentoClientDoc: "clientDoc",
    orcamentoClientAddress: "clientAddress",
    orcamentoClientCity: "clientCity",
    orcamentoClientEmail: "clientEmail",
    orcamentoClientPhone: "clientPhone",
    orcamentoDiscount: "discount",
    orcamentoCity: "city",
    orcamentoNotes: "notes"
  };

  const TERMO_BIND = {
    termoDate: "date",
    termoClientName: "clientName",
    termoClientDoc: "clientDoc",
    termoClientAddress: "clientAddress",
    termoClientPhone: "clientPhone",
    termoService: "service",
    termoText: "text",
    termoCity: "city"
  };

  const RECEIPT_BIND = {
    reciboDate: "date",
    reciboCity: "city",
    reciboPayerName: "payerName",
    reciboPayerDoc: "payerDoc",
    reciboPayerCep: "payerCep",
    reciboPayerPhone: "payerPhone",
    reciboPayerAddress: "payerAddress",
    reciboPayerNumber: "payerNumber",
    reciboPayment: "paymentMode",
    reciboPaymentCustom: "paymentCustom"
  };

  const DEFAULT_LABELS = ["Antes", "Depois", "Local do reparo"];

  let state = emptyState();
  let photos = [null, null, null];
  let photoLabels = [...DEFAULT_LABELS];
  let signatureData = "";
  let company = { ...DEFAULT_COMPANY };
  let companyLogoDraft = "";
  let docColorDraft = "";
  let teamEditing = null;
  let teamItemContext = null;
  let suppressPreparedInvalidate = false;
  let photoAdjust = null;
  let photoAdjustWired = false;
  let pendingClientId = null;
  let editingClientId = null;
  let clientBankId = "";
  let clientCepTimer = null;
  let clientCepController = null;
  let payerCollapsed = false;
  let laudos = [];
  let recibos = [];
  let clientes = [];
  let agenda = [];
  let agendaEditingId = null;
  let agendaCepTimer = null;
  let agendaCepController = null;
  let agendaCepData = null;
  let agendaCepDataCep = "";
  let agendaNotifyTimer = null;
  let agendaDetailId = null;
  let homeCollectionKind = "";
  let finances = [];
  let financeEditingId = null;
  let financeGroupSelectedKey = "";
  let financeCategoryFilter = "";
  let financeTypeFilter = "";
  let financePeriodFilter = "month";
  let financeSelectedDate = todayISO();
  let financeSelectedMonth = todayISO().slice(0, 7);
  let financeSelectedYear = todayISO().slice(0, 4);
  let financeShowAll = false;
  let financeSearchQuery = "";
  let hideBalance = false;
  let financeType = "expense";
  let pendingPhotoIndex = -1;
  let pendingDocShare = null;
  let financeSource = "manual";
  let financeSourceId = "";
  let financeRecognition = null;
  let financeVoiceActive = false;
  let currentLaudoId = null;
  let currentReciboId = null;
  let receipt = emptyReceipt();
  let orcamentos = [];
  let currentBudgetId = null;
  let budget = emptyBudget();
  let budgetPaperMode = "";
  let budgetClassicHTML = "";
  let accountCreatedAt = "";
  let termos = [];
  let currentTermoId = null;
  let termo = emptyTermo();
  let currentStep = 0;
  let draftStep = 0;
  let draftDirty = false;
  let deferredPrompt = null;
  let saveTimer = null;
  let photoSaveTimer = null;
  let toastTimer = null;
  let lastStageWidth = 0;
  let cepTimer = null;
  let cepController = null;
  let cnpjTimer = null;
  let receiptCepTimer = null;
  let receiptCepController = null;
  let confirmAction = null;
  let cityManual = { laudo: false, recibo: false, orcamento: false };
  const geoCityApplyToken = { laudo: 0, recibo: 0, orcamento: 0 };
  let confirmCancelAction = null;
  let preparedLaudo = null;
  let prepareLaudoTimer = null;
  let prepareLaudoToken = 0;
  let pendingLaudoAttachment = false;
  let billTarget = null;
  let billBusy = false;
  let billAiServerReady = false;
  let billAiServerChecked = false;
  let billObjectUrl = "";
  let clientPickerSelectId = "";
  const cepAutofill = { address: "", neighborhood: "", city: "" };

  /* ---------------- helpers ---------------- */

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const norm = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function show(el, visible) {
    if (el) el.hidden = !visible;
  }

  function formatDateBR(iso) {
    if (!iso) return "";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  const WEEKDAYS_BR = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  function formatWeekdayBR(iso) {
    const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return "";
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (
      Number.isNaN(date.getTime())
      || date.getFullYear() !== year
      || date.getMonth() !== month - 1
      || date.getDate() !== day
    ) return "";
    return WEEKDAYS_BR[date.getDay()] || "";
  }

  function formatWeekdayLabelBR(iso) {
    const weekday = formatWeekdayBR(iso);
    if (!weekday) return "";
    const short = weekday.replace("-feira", "");
    return short.charAt(0).toUpperCase() + short.slice(1);
  }

  function formatDateShort(iso) {
    if (!iso) return "—";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}`;
  }

  function parseAmount(value) {

    if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

    let raw = String(value ?? "").replace(/[^\d,.-]/g, "").trim();
    if (!raw) return null;
    if (raw.includes(",") && raw.includes(".")) {
      raw = raw.replace(/\./g, "").replace(",", ".");
    } else if (raw.includes(",")) {
      raw = raw.replace(",", ".");
    } else if ((raw.match(/\./g) || []).length > 1) {
      raw = raw.replace(/\./g, "");
    } else if (raw.includes(".")) {
      // A single dot with 3 decimals is a thousands separator (1.600).
      if (!/^\d+\.\d{1,2}$/.test(raw)) raw = raw.replace(/\./g, "");
    }
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  function formatBRL(value) {
    const n = parseAmount(value);
    if (n === null) return "";
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // Máscara de banco: os dígitos entram pela direita (2 → R$ 0,02; 0 → R$ 0,20; 0 → R$ 2,00).
  function maskMoneyInput(raw) {
    const digits = String(raw ?? "").replace(/\D/g, "").slice(0, 12);
    if (!digits) return "";
    const cents = Number(digits);
    if (!Number.isFinite(cents)) return "";
    return `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function moneyMaskFill(el) {
    if (!el) return;
    const formatted = maskMoneyInput(el.value);
    if (el.value !== formatted) el.value = formatted;
  }

  function formatMoneyStored(value) {
    const n = parseAmount(value);
    if (n === null || n <= 0) return "";
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function serviceQty(item) {
    const raw = String(item && item.qty != null ? item.qty : "1").replace(",", ".").replace(/[^\d.]/g, "");
    const n = parseFloat(raw);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function serviceAmountTotal(services) {
    return (Array.isArray(services) ? services : []).reduce((sum, item) => {
      const value = parseAmount(item && item.amount);
      return sum + (value !== null && value > 0 ? value * serviceQty(item) : 0);
    }, 0);
  }

  function moneyPlain(value) {
    const n = Number(value) || 0;
    return Math.abs(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // Número que rola/contabiliza até o novo valor.
  function setAnimatedMoney(el, value, { prefix = "", hide = false } = {}) {
    if (!el) return;
    const to = Number(value) || 0;
    if (el._moneyRaf) cancelAnimationFrame(el._moneyRaf);
    if (hide) {
      el._moneyValue = undefined;
      el.textContent = `${prefix}••••••`;
      return;
    }
    const from = Number.isFinite(el._moneyValue) ? el._moneyValue : 0;
    el._moneyValue = to;
    const render = (n) => `${prefix}${moneyPlain(n)}`;
    if (prefersReducedMotion() || Math.abs(to - from) < 0.005) {
      el.textContent = render(to);
      return;
    }
    const started = performance.now();
    const duration = 560;
    const step = (now) => {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = render(from + (to - from) * eased);
      if (t < 1) el._moneyRaf = requestAnimationFrame(step);
      else {
        el._moneyRaf = 0;
        el.textContent = render(to);
      }
    };
    el._moneyRaf = requestAnimationFrame(step);
  }

  function maskMoneyText(el, format) {
    if (!el) return;
    el.textContent = format();
  }

  /* ---------------- persistence ---------------- */

  function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeStorageSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }
  function readJSON(key, fallback) {
    try {
      const raw = safeStorageGet(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch { return fallback; }
  }

  /* ---------------- cidade pela localização atual ---------------- */

  function readGeoCity() {
    try {
      const saved = JSON.parse(safeStorageGet(GEO_CITY_KEY) || "null");
      if (saved && typeof saved.city === "string" && saved.city.trim()) return saved;
    } catch { /* ignore */ }
    return null;
  }

  /* ---------------- aparência / esconder saldo ---------------- */

  function getTheme() {
    return safeStorageGet(THEME_KEY) === "dark" ? "dark" : "light";
  }

  function getAccent() {
    const saved = safeStorageGet(ACCENT_KEY);
    return ACCENTS.includes(saved) ? saved : "aurora";
  }

  function applyAppearance() {
    const theme = getTheme();
    const accent = getAccent();
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
    const meta = document.querySelector('meta[name="theme-color"]');
    const barColors = ACCENT_BAR_COLORS[theme] || ACCENT_BAR_COLORS.light;
    if (meta) meta.setAttribute("content", barColors[accent] || (theme === "dark" ? "#07090D" : "#1E6FE0"));
    $$("[data-set-theme]").forEach((btn) => {
      const active = btn.dataset.setTheme === theme;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    $$("[data-set-accent]").forEach((btn) => {
      const active = btn.dataset.setAccent === accent;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function setTheme(theme) {
    safeStorageSet(THEME_KEY, theme === "light" ? "light" : "dark");
    applyAppearance();
  }

  function setAccent(accent) {
    safeStorageSet(ACCENT_KEY, ACCENTS.includes(accent) ? accent : "aurora");
    applyAppearance();
  }

  function syncHideBalanceButtons() {
    [["homeHideBalanceBtn", "homeHideBalanceLabel"], ["financeHideBalanceBtn", "financeHideBalanceLabel"]].forEach(([btnId, labelId]) => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      btn.setAttribute("aria-pressed", hideBalance ? "true" : "false");
      btn.setAttribute("aria-label", hideBalance ? "Mostrar saldo" : "Esconder saldo");
      const use = btn.querySelector("use");
      if (use) use.setAttribute("href", hideBalance ? "#i-eye-off" : "#i-eye");
      const label = document.getElementById(labelId) || btn.querySelector("span:not(.ic)");
      if (label && label.tagName === "SPAN") label.textContent = hideBalance ? "Mostrar saldo" : "Esconder saldo";
    });
  }

  function applyHideBalance() {
    body.classList.toggle("hide-balance", hideBalance);
    syncHideBalanceButtons();
    renderHomeFinance();
    if ($("#financeList")) renderFinance();
  }

  function toggleHideBalance() {
    hideBalance = !hideBalance;
    safeStorageSet(HIDE_BALANCE_KEY, hideBalance ? "1" : "0");
    applyHideBalance();
    showToast(hideBalance ? "Saldo escondido." : "Saldo visível.");
  }

  function defaultCity() {
    const saved = readGeoCity();
    return saved ? saved.city.trim() : "Araraquara";
  }

  function rememberDetectedCity(city, coords) {
    const name = String(city || "").trim();
    if (!name) return;
    const prev = readGeoCity() || {};
    const payload = { city: name, at: new Date().toISOString() };
    if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
      payload.lat = coords.lat;
      payload.lon = coords.lon;
    } else {
      if (Number.isFinite(prev.lat)) payload.lat = prev.lat;
      if (Number.isFinite(prev.lon)) payload.lon = prev.lon;
    }
    safeStorageSet(GEO_CITY_KEY, JSON.stringify(payload));
  }

  function geoDistanceKm(a, b) {
    const toRad = (value) => (value * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function geoFetchJson(url, timeoutMs = 6500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } })
      .then((res) => {
        if (!res.ok) throw new Error(`geo ${res.status}`);
        return res.json();
      })
      .finally(() => clearTimeout(timer));
  }

  function bigDataCityCandidate(data) {
    if (!data) return "";
    const usable = (value) => {
      const text = String(value || "").replace(/\s+/g, " ").trim();
      return text && !METRO_CITY_RE.test(text) ? text : "";
    };
    // Em regiões metropolitanas o campo `city` do BigDataCloud pode vir como
    // "Região Metropolitana de ..."; a cidade real está em `locality` ou no
    // nível administrativo municipal (adminLevel 8 no Brasil).
    const realCity = usable(data.city);
    if (realCity) return realCity;
    const admin = Array.isArray(data.localityInfo && data.localityInfo.administrative)
      ? data.localityInfo.administrative
      : [];
    const municipal = admin
      .filter((entry) => entry && Number(entry.adminLevel) >= 8 && usable(entry.name))
      .sort((a, b) => Number(b.adminLevel) - Number(a.adminLevel));
    if (municipal.length) return usable(municipal[0].name);
    const locality = usable(data.locality);
    if (locality) return locality;
    return usable(data.principalSubdivision);
  }

  async function reverseGeocodeCity(lat, lon) {
    // 1) BigDataCloud: gratuito, sem chave e com CORS liberado.
    try {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=pt`;
      const data = await geoFetchJson(url);
      const city = bigDataCityCandidate(data);
      if (city) return city;
    } catch { /* tenta a alternativa */ }
    // 2) OpenStreetMap Nominatim como alternativa.
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1&accept-language=pt-BR`;
      const data = await geoFetchJson(url);
      const address = (data && data.address) || {};
      const city = String(address.city || address.town || address.village || address.municipality || "").trim();
      if (city && !METRO_CITY_RE.test(city)) return city;
    } catch { /* offline ou bloqueado */ }
    return "";
  }

  function getPositionSafe(timeoutMs = 8000, maximumAge = 300000) {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { resolve(null); return; }
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      };
      const timer = setTimeout(() => finish(null), timeoutMs + 1500);
      try {
        navigator.geolocation.getCurrentPosition(
          (pos) => finish({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
          () => finish(null),
          { enableHighAccuracy: false, timeout: timeoutMs, maximumAge }
        );
      } catch { finish(null); }
    });
  }

  let geoCityPromise = null;
  let geoCityFetchedAt = 0;
  let geoCityLastResult = "";

  async function detectCurrentCity() {
    if (!navigator.onLine) {
      const saved = readGeoCity();
      return saved ? saved.city : "";
    }
    if (geoCityPromise) return geoCityPromise;
    if (geoCityLastResult && Date.now() - geoCityFetchedAt < 45000) return geoCityLastResult;
    geoCityPromise = (async () => {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          try {
            const status = await navigator.permissions.query({ name: "geolocation" });
            if (status && status.state === "denied") return "";
          } catch { /* alguns navegadores não permitem consultar */ }
        }
        const pos = await getPositionSafe();
        if (!pos) return "";
        const saved = readGeoCity();
        if (saved && saved.city && Number.isFinite(saved.lat) && Number.isFinite(saved.lon)) {
          if (geoDistanceKm({ lat: saved.lat, lon: saved.lon }, pos) < 8) {
            rememberDetectedCity(saved.city, pos);
            geoCityLastResult = saved.city;
            geoCityFetchedAt = Date.now();
            return saved.city;
          }
        }
        const city = await reverseGeocodeCity(pos.lat, pos.lon);
        if (city) {
          rememberDetectedCity(city, pos);
          geoCityLastResult = city;
          geoCityFetchedAt = Date.now();
          return city;
        }
        return saved && saved.city ? saved.city : "";
      } catch {
        return "";
      } finally {
        geoCityPromise = null;
      }
    })();
    return geoCityPromise;
  }

  function setGeoCityStatus(kind, message, tone = "") {
    const id = kind === "laudo" ? "cityGeoStatus" : kind === "recibo" ? "reciboCityGeoStatus" : "orcamentoCityGeoStatus";
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = message || "";
    el.hidden = !message;
    if (tone) el.dataset.state = tone; else delete el.dataset.state;
  }

  function applyDetectedCity(kind, city) {
    const name = String(city || "").trim();
    if (!name) return false;
    if (kind === "laudo") {
      if (currentLaudoId || cityManual.laudo) return false;
      state.city = name;
      const input = $("#city");
      if (input && document.activeElement !== input) input.value = name;
      draftDirty = true;
      renderPaper();
      renderReview();
      scheduleSave();
    } else if (kind === "recibo") {
      if (currentReciboId || cityManual.recibo) return false;
      receipt.city = name;
      const input = $("#reciboCity");
      if (input && document.activeElement !== input) input.value = name;
      renderReceipt();
    } else if (kind === "orcamento") {
      if (currentBudgetId || cityManual.orcamento) return false;
      budget.city = name;
      const input = $("#orcamentoCity");
      if (input && document.activeElement !== input) input.value = name;
      renderBudgetPreview();
    } else {
      return false;
    }
    setGeoCityStatus(kind, `Cidade detectada: ${name}`, "success");
    return true;
  }

  async function refreshCityFromGeo(kind) {
    if (cityManual[kind]) return;
    if (kind === "laudo" && currentLaudoId) return;
    if (kind === "recibo" && currentReciboId) return;
    if (kind === "orcamento" && currentBudgetId) return;
    const token = ++geoCityApplyToken[kind];
    const saved = readGeoCity();
    if (saved && saved.city) {
      const current = kind === "laudo" ? state.city : kind === "recibo" ? receipt.city : budget.city;
      if (current !== saved.city) applyDetectedCity(kind, saved.city);
      setGeoCityStatus(kind, `Cidade: ${saved.city} · verificando localização...`, "loading");
    } else {
      setGeoCityStatus(kind, "Detectando cidade atual pela localização...", "loading");
    }
    const city = await detectCurrentCity();
    if (token !== geoCityApplyToken[kind]) return;
    if (city) {
      if (!applyDetectedCity(kind, city)) {
        // O usuário editou manualmente ou abriu outro documento.
      }
    } else if (!cityManual[kind]) {
      setGeoCityStatus(kind, "", "");
    }
  }

  function readCounter() {
    const saved = parseInt(safeStorageGet(COUNTER_KEY) || "2647", 10);
    return Number.isFinite(saved) ? saved : 2647;
  }
  function bumpCounterFrom(value) {
    const match = String(value || "").match(/(\d{2,6})/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n >= readCounter()) safeStorageSet(COUNTER_KEY, String(n));
    }
  }
  function bumpCounterFromCurrent() {
    bumpCounterFrom(state.laudoNumber);
  }
  function nextDocumentNumber() {
    const n = Math.max(readCounter() + 1, 2648);
    safeStorageSet(COUNTER_KEY, String(n));
    return `${n}-${currentYear()}`;
  }

  // Minimal IndexedDB wrapper for photos, laudo photos and signature.
  const idb = (() => {
    let dbPromise = null;
    function open() {
      if (!("indexedDB" in window)) return Promise.reject(new Error("no indexeddb"));
      if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
          const req = indexedDB.open("glaudos-db", 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains("draft")) db.createObjectStore("draft");
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      return dbPromise;
    }
    function set(key, value) {
      return open().then((db) => new Promise((resolve, reject) => {
        const tx = db.transaction("draft", "readwrite");
        tx.objectStore("draft").put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })).catch(() => {});
    }
    function get(key) {
      return open().then((db) => new Promise((resolve, reject) => {
        const tx = db.transaction("draft", "readonly");
        const req = tx.objectStore("draft").get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      })).catch(() => null);
    }
    function del(key) {
      return open().then((db) => new Promise((resolve, reject) => {
        const tx = db.transaction("draft", "readwrite");
        tx.objectStore("draft").delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })).catch(() => {});
    }
    return { set, get, del };
  })();

  function saveDraft() {
    if (teamEditing) return;
    bumpCounterFromCurrent();
    const payload = { ...state, __id: currentLaudoId, __step: draftStep, __stepV: 2, __cityManual: !!cityManual.laudo };
    safeStorageSet(DRAFT_KEY, JSON.stringify(payload));
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 320);
  }
  function schedulePhotoSave() {
    if (teamEditing) return;
    clearTimeout(photoSaveTimer);
    photoSaveTimer = setTimeout(() => {
      idb.set(DRAFT_PHOTOS_KEY, { photos: photos.slice(), photoLabels: photoLabels.slice() });
    }, 500);
  }

  function persistLaudos() {
    let ok = safeStorageSet(LAUDOS_KEY, JSON.stringify(laudos));
    if (!ok) {
      // Storage almost full: thumbnails are nice, the photos stay in IndexedDB.
      laudos = laudos.map((item) => ({ ...item, thumb: "" }));
      ok = safeStorageSet(LAUDOS_KEY, JSON.stringify(laudos));
    }
    cloudQueue("laudos", () => laudos);
  }
  function persistRecibos() {
    safeStorageSet(RECIBOS_KEY, JSON.stringify(recibos));
    cloudQueue("recibos", () => recibos);
  }
  function persistOrcamentos() {
    safeStorageSet(ORCAMENTOS_KEY, JSON.stringify(orcamentos));
    cloudQueue("orcamentos", () => orcamentos);
  }
  function persistClientes() {
    safeStorageSet(CLIENTES_KEY, JSON.stringify(clientes));
    if (typeof fillAgendaClientSelect === "function") fillAgendaClientSelect();
    cloudQueue("clientes", () => clientes);
  }
  function persistAgenda() {
    safeStorageSet(AGENDA_KEY, JSON.stringify(agenda));
    cloudQueue("agenda", () => agenda);
  }
  function persistFinances() {
    safeStorageSet(FINANCE_KEY, JSON.stringify(finances));
    cloudQueue("financeiro", () => finances);
  }
  function persistTermos() {
    safeStorageSet(TERMOS_KEY, JSON.stringify(termos));
  }

  /* ---------------- CEP ---------------- */

  function formatCep(value) {
    const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }

  function formatCpfCnpj(value) {
    const d = String(value || "").replace(/\D/g, "").slice(0, 14);
    if (!d) return "";
    if (d.length <= 11) {
      return d
        .replace(/^(\d{3})(\d)/, "$1.$2")
        .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
    }
    return d
      .replace(/^(\d{2})(\d)/, "$1.$2")
      .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1/$2")
      .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
  }

  function formatPhoneBR(value) {
    let d = String(value || "").replace(/\D/g, "");
    if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return String(value || "").trim();
  }

  function isValidCpf(value) {
    const d = String(value || "").replace(/\D/g, "");
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const calc = (len) => {
      let sum = 0;
      for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
      const rest = (sum * 10) % 11;
      return rest === 10 ? 0 : rest;
    };
    return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
  }

  function isValidCnpj(value) {
    const d = String(value || "").replace(/\D/g, "");
    if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
    const calc = (len) => {
      const weights = len === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      let sum = 0;
      for (let i = 0; i < len; i++) sum += Number(d[i]) * weights[i];
      const rest = sum % 11;
      return rest < 2 ? 0 : 11 - rest;
    };
    return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
  }

  function documentCheck(value) {
    const d = String(value || "").replace(/\D/g, "");
    if (d.length === 11) return { type: "CPF", valid: isValidCpf(d), complete: true };
    if (d.length === 14) return { type: "CNPJ", valid: isValidCnpj(d), complete: true };
    return { type: "", valid: false, complete: false };
  }

  function validateDocumentStatus(value, statusEl, { showValid = true } = {}) {
    const check = documentCheck(value);
    if (!check.complete) {
      cnpjStatus(statusEl, "");
      return check;
    }
    if (!check.valid) {
      cnpjStatus(statusEl, `${check.type} inválido. Confira os números.`, "error");
    } else if (showValid) {
      cnpjStatus(statusEl, `${check.type} válido.`, "ok");
    } else {
      cnpjStatus(statusEl, "");
    }
    return check;
  }

  /* ---------------- company profile ---------------- */

  function companyDigits(value) {
    return String(value || "").replace(/[^0-9]/g, "");
  }

  function looksLikeLegacyGotaCompany(c) {
    if (!c || typeof c !== "object") return false;
    const name = norm(c.name || "");
    const legal = norm(c.legal || "");
    const cnpj = companyDigits(c.cnpj);
    return cnpj === "29911934000167"
      || name === "gota caca vazamentos"
      || legal === "g servicos e caca vazamentos ltda";
  }

  function hydrateCompany(saved) {
    if (!saved || typeof saved !== "object") return { ...DEFAULT_COMPANY };
    const base = looksLikeLegacyGotaCompany(saved) ? LEGACY_GOTA_COMPANY : DEFAULT_COMPANY;
    const merged = { ...base, ...saved };
    merged.name = normalizeCompanyName(merged.name);
    return merged;
  }

  function companyFromCloud(raw, profile) {
    const base = { ...DEFAULT_COMPANY };
    if (raw && typeof raw === "object") {
      Object.keys(base).forEach((key) => {
        if (typeof raw[key] === "string") base[key] = raw[key].trim();
      });
    }
    base.cnpj = formatCpfCnpj(base.cnpj || "");
    base.cep = formatCep(base.cep || "");
    base.docColor = normalizeDocColor(base.docColor) || DEFAULT_DOC_COLOR;
    if (!base.signerName && profile && profile.name) base.signerName = String(profile.name).trim();
    return base;
  }

  function companyLogoSrc(c = company) {
    const custom = String((c && c.logo) || "").trim();
    if (custom) return custom;
    return looksLikeLegacyGotaCompany(c) ? DEFAULT_LOGO_SRC : "";
  }

  function usesBudgetStandardModel() {
    if (looksLikeLegacyGotaCompany(company)) return true;
    if (accountCreatedAt) {
      const created = Date.parse(accountCreatedAt);
      const cutoff = Date.parse(BUDGET_MODEL_CUTOFF);
      if (Number.isFinite(created) && Number.isFinite(cutoff)) return created <= cutoff;
    }
    return false;
  }

  function formatLongDateBR(iso) {
    const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return "";
    const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    const month = months[Number(match[2]) - 1];
    if (!month) return "";
    return `${Number(match[3])} de ${month} de ${match[1]}`;
  }

  function budgetNumberDisplay() {
    const raw = String(budget.number || "").trim();
    if (!raw) return "—";
    return raw.replace(/^(\d+)-(\d{4})$/, "$1/$2");
  }

  function normalizeBudgetPaymentModes(value) {
    if (!Array.isArray(value)) return DEFAULT_BUDGET_PAYMENT_MODES.slice();
    const selected = new Set(value.map((mode) => String(mode || "").trim()).filter(Boolean));
    return BUDGET_PAYMENT_OPTIONS.filter((mode) => selected.has(mode))
      .concat([...selected].filter((mode) => !BUDGET_PAYMENT_OPTIONS.includes(mode)));
  }

  // A logo do cabeçalho dos documentos é ajustada em pt respeitando sempre a
  // proporção original (nunca estica), inclusive no clone usado no PDF.
  const DOC_LOGO_MAX_W = 137;
  const DOC_LOGO_MAX_H = 56.9;
  function sizeDocLogo(img) {
    if (!img) return;
    const nw = Number(img.naturalWidth || 0);
    const nh = Number(img.naturalHeight || 0);
    if (!nw || !nh) return;
    const scale = Math.min(DOC_LOGO_MAX_W / nw, DOC_LOGO_MAX_H / nh);
    img.style.width = `${(nw * scale).toFixed(2)}pt`;
    img.style.height = `${(nh * scale).toFixed(2)}pt`;
  }
  function sizeAllDocLogos(root = document) {
    $$(".doc-logo", root).forEach((img) => {
      if (img.complete && img.naturalWidth && img.naturalHeight) sizeDocLogo(img);
    });
  }

  function normalizeDocColor(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    const match = raw.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
    if (!match) return "";
    let hex = match[1];
    if (hex.length === 3) hex = hex.split("").map((ch) => ch + ch).join("");
    return `#${hex.toLowerCase()}`;
  }

  function docHexToRgb(hex) {
    const clean = normalizeDocColor(hex).slice(1) || "334155";
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function docRgbToHex(r, g, b) {
    const part = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return `#${part(r)}${part(g)}${part(b)}`;
  }

  function mixDocColor(a, b, weight) {
    const ca = docHexToRgb(a);
    const cb = docHexToRgb(b);
    const w = Math.max(0, Math.min(1, weight));
    return docRgbToHex(
      ca.r + (cb.r - ca.r) * w,
      ca.g + (cb.g - ca.g) * w,
      ca.b + (cb.b - ca.b) * w
    );
  }

  function docLuminance(hex) {
    const { r, g, b } = docHexToRgb(hex);
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function buildDocPalette(color) {
    let ink = normalizeDocColor(color) || DEFAULT_DOC_COLOR;
    let guard = 0;
    while (docLuminance(ink) > 0.18 && guard < 16) {
      ink = mixDocColor(ink, "#000000", 0.14);
      guard += 1;
    }
    return {
      "--doc-accent": ink,
      "--doc-accent-icon": ink,
      "--doc-band": `linear-gradient(118deg, ${ink} 0%, ${mixDocColor(ink, "#ffffff", 0.2)} 100%)`,
      "--doc-on-accent": "#ffffff",
      "--doc-soft": mixDocColor(ink, "#ffffff", 0.88),
      "--doc-line": mixDocColor(ink, "#ffffff", 0.68),
      "--doc-tint": mixDocColor(ink, "#ffffff", 0.92),
      "--doc-border": mixDocColor(ink, "#ffffff", 0.8),
      "--doc-row": mixDocColor(ink, "#ffffff", 0.88),
      "--doc-row-alt": mixDocColor(ink, "#ffffff", 0.96),
      "--doc-note": mixDocColor(ink, "#ffffff", 0.92),
      "--doc-note-border": mixDocColor(ink, "#ffffff", 0.74),
      "--doc-deep": mixDocColor(ink, "#000000", 0.22)
    };
  }

  const DOC_COLOR_VARS = [
    "--doc-accent", "--doc-accent-icon", "--doc-band", "--doc-on-accent",
    "--doc-soft", "--doc-line", "--doc-tint", "--doc-border", "--doc-row",
    "--doc-row-alt", "--doc-note", "--doc-note-border", "--doc-deep"
  ];

  function effectiveDocColor(c = company) {
    const raw = normalizeDocColor(c && c.docColor);
    if (raw) return raw;
    if (looksLikeLegacyGotaCompany(c)) return "";
    return DEFAULT_DOC_COLOR;
  }

  function applyDocColor() {
    const color = effectiveDocColor(company);
    const papers = $$(".paper");
    DOC_COLOR_VARS.forEach((name) => body.style.removeProperty(name));
    if (!color) {
      body.classList.remove("doc-custom-color");
      papers.forEach((el) => DOC_COLOR_VARS.forEach((name) => el.style.removeProperty(name)));
      return;
    }
    const vars = buildDocPalette(color);
    body.classList.add("doc-custom-color");
    papers.forEach((el) => {
      Object.entries(vars).forEach(([name, value]) => el.style.setProperty(name, value));
    });
  }

  function companyDisplayName() {
    if (looksLikeLegacyGotaCompany(company)) return "Gota Caça Vazamentos";
    const name = String(company.name || "").trim();
    const legal = String(company.legal || "").trim();
    return name || legal || "G Laudos";
  }

  function loadCompany() {
    try {
      const raw = safeStorageGet(COMPANY_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (saved && typeof saved === "object") company = hydrateCompany(saved);
      else company = { ...LEGACY_GOTA_COMPANY };
      company.name = normalizeCompanyName(company.name);
    } catch { company = { ...DEFAULT_COMPANY }; }
  }

  function persistCompany() {
    try { safeStorageSet(COMPANY_KEY, JSON.stringify(company)); } catch { /* ignore */ }
    cloudQueue("settings", () => ({ company, signature: signatureData }));
  }

  function applyCompany() {
    const c = company;
    const companyTitle = String(c.name || "").trim() || "Sua empresa";
    setText("brandCompany", companyTitle);
    $$(".doc-company-name").forEach((el) => { el.textContent = companyTitle; });
    const legal = String(c.legal || "").trim();
    const cnpj = c.cnpj ? `CNPJ: ${c.cnpj}` : "";
    const addr1 = c.address || "";
    const addr2 = [c.neighborhood, c.city].filter(Boolean).join(", ");
    const addr3 = c.cep ? `CEP ${c.cep}` : "";

    $$(".company-org").forEach((el) => {
      const safe = esc(legal);
      el.innerHTML = safe ? safe.replace(/\s+(VAZAMENTOS|LTDA)\b/i, "<br>$1") : "";
      el.hidden = !safe;
    });
    $$(".company-cnpj").forEach((el) => { el.textContent = cnpj; el.hidden = !cnpj; });
    $$(".company-address-1").forEach((el) => { el.textContent = addr1; el.hidden = !addr1; });
    $$(".company-address-2").forEach((el) => { el.textContent = addr2; el.hidden = !addr2; });
    $$(".company-address-3").forEach((el) => { el.textContent = addr3; el.hidden = !addr3; });
    $$(".company-email").forEach((el) => { el.textContent = c.email || ""; el.hidden = !c.email; });
    $$(".company-phone").forEach((el) => { el.textContent = c.phone || ""; el.hidden = !c.phone; });
    $$(".doc-tagline").forEach((el) => { el.textContent = c.tagline || ""; el.hidden = !c.tagline; });
    $$(".sign-company").forEach((el) => { el.textContent = companyTitle; });
    $$(".sign-name").forEach((el) => { el.textContent = c.signerName || ""; });
    $$(".sign-role").forEach((el) => { el.textContent = c.signerRole || ""; el.hidden = !c.signerRole; });
    const logoSrc = companyLogoSrc(c);
    $$(".doc-logo").forEach((el) => {
      if (logoSrc) {
        if (el.getAttribute("src") !== logoSrc) el.setAttribute("src", logoSrc);
        el.hidden = false;
        if (el.complete && el.naturalWidth && el.naturalHeight) sizeDocLogo(el);
        el.onload = () => sizeDocLogo(el);
      } else {
        el.removeAttribute("src");
        el.hidden = true;
        el.onload = null;
        el.style.removeProperty("width");
        el.style.removeProperty("height");
      }
    });
    const headerImg = $("#headerBrandImg");
    if (headerImg) {
      if (logoSrc) {
        if (headerImg.getAttribute("src") !== logoSrc) headerImg.setAttribute("src", logoSrc);
        headerImg.hidden = false;
      } else {
        headerImg.removeAttribute("src");
        headerImg.hidden = true;
      }
    }
    const headerMark = $("#headerBrandMark");
    if (headerMark) headerMark.hidden = !!logoSrc;
    applyDocColor();
  }

  const COMPANY_FIELDS = {
    companyName: "name",
    companyLegal: "legal",
    companyCnpj: "cnpj",
    companyCep: "cep",
    companyAddress: "address",
    companyNeighborhood: "neighborhood",
    companyCity: "city",
    companyEmail: "email",
    companyPhone: "phone",
    companyTagline: "tagline",
    signerName: "signerName",
    signerRole: "signerRole"
  };

  function renderCompanyLogoPreview() {
    const img = $("#companyLogoPreview");
    const logoSrc = companyLogoDraft || companyLogoSrc(company);
    if (img) {
      if (logoSrc) {
        img.src = logoSrc;
        img.hidden = false;
      } else {
        img.removeAttribute("src");
        img.hidden = true;
      }
    }
    const empty = $("#companyLogoEmpty");
    if (empty) empty.hidden = !!logoSrc;
    const reset = $("#companyLogoReset");
    if (reset) {
      reset.hidden = !companyLogoDraft;
      reset.textContent = looksLikeLegacyGotaCompany(company) ? "Usar logo padrão" : "Remover logo";
    }
  }

  async function processCompanyLogo(file) {
    if (!file) return;
    const type = String(file.type || "").toLowerCase();
    if (!(type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name || ""))) {
      showToast("Escolha um arquivo de imagem.", "error");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast("A imagem é muito grande. Use uma logo com menos de 12 MB.", "error");
      return;
    }
    showToast("Preparando logo…");
    try {
      const decoded = await decodePhoto(file);
      try {
        const { image, width, height } = decoded;
        const maxW = 720;
        const maxH = 300;
        const scale = Math.min(1, maxW / width, maxH / height);
        const w = Math.max(1, Math.round(width * scale));
        const h = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no-canvas");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, w, h);
        const useJpeg = type === "image/jpeg" || type === "image/jpg" || type === "image/webp";
        companyLogoDraft = useJpeg ? canvas.toDataURL("image/jpeg", 0.9) : canvas.toDataURL("image/png");
        renderCompanyLogoPreview();
        showToast("Logo carregada. Salve os dados para aplicar.");
      } finally {
        decoded.cleanup();
      }
    } catch {
      showToast("Não foi possível ler esta imagem. Tente outra logo em JPG ou PNG.", "error");
    }
  }

  function renderDocColorUI() {
    const isLegacy = looksLikeLegacyGotaCompany(company);
    const originalBtn = $("#docColorOriginal");
    if (originalBtn) originalBtn.hidden = !isLegacy;
    const draft = normalizeDocColor(docColorDraft);
    const input = $("#docColorInput");
    if (input) input.value = draft || (isLegacy ? "#0B5FAE" : DEFAULT_DOC_COLOR);
    let activeBtn = null;
    $$("#docColorSwatches [data-doc-color]").forEach((btn) => {
      const isOriginal = btn.dataset.docColor === "";
      const value = normalizeDocColor(btn.dataset.docColor);
      const active = isOriginal ? (isLegacy && !draft) : (!!draft && value === draft);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      if (active) activeBtn = btn;
    });
    const customWrap = $("#docColorCustomWrap");
    if (customWrap) customWrap.classList.toggle("is-active", !activeBtn && !!draft);
  }

  function openCompanyDialog() {
    applyAppearance();
    Object.entries(COMPANY_FIELDS).forEach(([id, key]) => {
      const input = document.getElementById(id);
      if (input) input.value = company[key] || "";
    });
    companyLogoDraft = String(company.logo || "");
    docColorDraft = effectiveDocColor(company);
    renderCompanyLogoPreview();
    renderDocColorUI();
    body.classList.add("modal-open");
    openDialog(els.companyDialog);
    if (typeof tutorialOnCompanyOpen === "function") tutorialOnCompanyOpen();
  }

  function saveCompanyDialog() {
    const next = { ...company };
    Object.entries(COMPANY_FIELDS).forEach(([id, key]) => {
      const input = document.getElementById(id);
      if (input) next[key] = input.value.trim();
    });
    next.cnpj = formatCpfCnpj(next.cnpj);
    next.cep = formatCep(next.cep);
    next.logo = companyLogoDraft || "";
    next.docColor = normalizeDocColor(docColorDraft);
    company = next;
    persistCompany();
    applyCompany();
    if (els.companyDialog.open) els.companyDialog.close("save");
    body.classList.remove("modal-open");
    renderPaper();
    renderReceipt();
    renderBudgetPreview();
    renderTermoPreview();
    showToast("Dados da empresa atualizados.");
  }

  /* ---------------- CNPJ lookup ---------------- */

  function cnpjDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function readCnpjCache(digits) {
    try {
      const map = JSON.parse(safeStorageGet(CNPJ_CACHE_KEY) || "{}");
      return map[digits] || null;
    } catch { return null; }
  }

  function writeCnpjCache(digits, data) {
    try {
      const map = JSON.parse(safeStorageGet(CNPJ_CACHE_KEY) || "{}");
      map[digits] = data;
      const keys = Object.keys(map);
      if (keys.length > 60) delete map[keys[0]];
      safeStorageSet(CNPJ_CACHE_KEY, JSON.stringify(map));
    } catch { /* ignore */ }
  }

  function cnpjStatus(statusEl, message, tone = "") {
    if (!statusEl) return;
    statusEl.textContent = message || "";
    statusEl.classList.toggle("is-ok", tone === "ok");
    statusEl.classList.toggle("is-error", tone === "error");
  }

  async function lookupCnpj(value, { statusEl, onData }) {
    const digits = cnpjDigits(value);
    if (digits.length !== 14) {
      cnpjStatus(statusEl, "");
      return;
    }
    const cached = readCnpjCache(digits);
    if (cached) {
      onData(cached);
      cnpjStatus(statusEl, `Empresa identificada: ${cached.razao_social || cached.nome_fantasia || "CNPJ"}`, "ok");
      return;
    }
    cnpjStatus(statusEl, "Consultando CNPJ…");
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error("not-found");
      const data = await res.json();
      writeCnpjCache(digits, data);
      onData(data);
      cnpjStatus(statusEl, `Empresa identificada: ${data.razao_social || data.nome_fantasia || "CNPJ"}`, "ok");
    } catch {
      cnpjStatus(statusEl, "Não foi possível consultar este CNPJ agora. Preencha os dados manualmente.", "error");
    }
  }

  function addressFromCnpj(data) {
    const street = [data.descricao_tipo_de_logradouro, data.logradouro].filter(Boolean).join(" ").trim();
    const number = String(data.numero || "").trim();
    const neighborhood = String(data.bairro || "").trim();
    const city = [data.municipio, data.uf].filter(Boolean).join("-");
    return {
      street,
      number,
      neighborhood,
      city,
      cep: formatCep(data.cep || ""),
      phone: formatPhoneBR(data.ddd_telefone_1 || ""),
      email: String(data.email || "").toLowerCase().trim()
    };
  }

  function applyCnpjToLaudo(data) {
    const info = addressFromCnpj(data);
    const companyName = String(data.razao_social || "").trim();
    const tradeName = String(data.nome_fantasia || "").trim();
    const next = {
      clientName: String(state.clientName || "").trim() ? state.clientName : (tradeName || companyName),
      clientCompany: String(state.clientCompany || "").trim() ? state.clientCompany : companyName,
      clientCep: info.cep || state.clientCep,
      clientAddress: info.street || state.clientAddress,
      clientNumber: info.number || state.clientNumber,
      clientNeighborhood: info.neighborhood || state.clientNeighborhood,
      clientCity: info.city || state.clientCity,
      clientEmail: String(state.clientEmail || "").trim() ? state.clientEmail : info.email,
      clientPhone: String(state.clientPhone || "").trim() ? state.clientPhone : info.phone
    };
    Object.entries(next).forEach(([key, value]) => {
      state[key] = value || "";
      const input = $(`[data-bind="${key}"]`, els.form);
      if (input) input.value = value || "";
    });
    draftDirty = true;
    renderPaper();
    renderReview();
    scheduleSave();
  }

  function applyCnpjToReceipt(data) {
    const info = addressFromCnpj(data);
    const companyName = String(data.razao_social || "").trim();
    const tradeName = String(data.nome_fantasia || "").trim();
    if (!String(receipt.payerName || "").trim()) {
      receipt.payerName = tradeName || companyName;
    }
    receipt.payerNumber = info.number || String(receipt.payerNumber || "").trim();
    const address = normalizeCityText([info.street, info.neighborhood, info.city]
      .filter(Boolean)
      .join(", ")) + (info.cep ? `, CEP ${info.cep}` : "");
    receipt.payerAddress = address;
    if (info.cep) receipt.payerCep = info.cep;
    if (info.phone && !String(receipt.payerPhone || "").trim()) receipt.payerPhone = info.phone;
    bindReceiptForm();
    renderReceipt();
  }

  function setReceiptCepStatus(message, tone = "") {
    const el = $("#reciboCepStatus");
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("is-ok", tone === "ok");
    el.classList.toggle("is-error", tone === "error");
  }

  function scheduleReceiptCepLookup(value) {
    clearTimeout(receiptCepTimer);
    if (receiptCepController) receiptCepController.abort();
    receiptCepController = null;
    const cep = String(value || "").replace(/\D/g, "");
    if (cep.length !== 8) {
      setReceiptCepStatus("");
      return;
    }
    receiptCepTimer = setTimeout(() => lookupReceiptCep(cep), 350);
  }

  async function lookupReceiptCep(cep) {
    setReceiptCepStatus("Buscando endereço…");
    if (!navigator.onLine) {
      setReceiptCepStatus("Sem conexão para buscar o CEP.", "error");
      return;
    }
    const controller = new AbortController();
    receiptCepController = controller;
    try {
      const data = await requestCepData(cep, controller.signal);
      if (receiptCepController !== controller) return;
      receiptCepController = null;
      if (!data) {
        setReceiptCepStatus("CEP não encontrado. Confira o número.", "error");
        return;
      }
      receipt.payerAddress = normalizeCityText([
        data.street,
        data.neighborhood,
        cityWithState(data.city, data.state) || data.city,
        `CEP ${receipt.payerCep || formatCep(cep)}`
      ].filter(Boolean).join(", "));
      bindReceiptForm();
      renderReceipt();
      setReceiptCepStatus("Endereço preenchido pelo CEP.", "ok");
    } catch {
      if (receiptCepController === controller) {
        receiptCepController = null;
        setReceiptCepStatus("Não foi possível buscar o CEP agora.", "error");
      }
    }
  }

  function readCepCache(cep) {
    try {
      const map = JSON.parse(safeStorageGet(CEP_CACHE_KEY) || "{}");
      const item = map[cep];
      if (!item || typeof item !== "object") return null;
      return {
        street: String(item.street || ""),
        neighborhood: String(item.neighborhood || ""),
        city: String(item.city || ""),
        state: String(item.state || "")
      };
    } catch {
      return null;
    }
  }

  function writeCepCache(cep, data) {
    try {
      const map = JSON.parse(safeStorageGet(CEP_CACHE_KEY) || "{}");
      map[cep] = data;
      const keys = Object.keys(map);
      if (keys.length > 80) keys.slice(0, keys.length - 80).forEach((key) => delete map[key]);
      safeStorageSet(CEP_CACHE_KEY, JSON.stringify(map));
    } catch { /* ignore */ }
  }

  function setCepStatus(message, tone = "") {
    const el = $("#cepStatus");
    if (!el) return;
    el.textContent = message || "";
    if (tone) el.dataset.state = tone;
    else delete el.dataset.state;
  }

  function cancelCepLookup() {
    clearTimeout(cepTimer);
    cepTimer = null;
    if (cepController) {
      cepController.abort();
      cepController = null;
    }
  }

  function flashCepField(input) {
    input.classList.remove("cep-filled");
    void input.offsetWidth;
    input.classList.add("cep-filled");
    setTimeout(() => input.classList.remove("cep-filled"), 1300);
  }

  function applyCepData(data) {
    const previousStreet = cepAutofill.address;
    const currentAddress = String(state.clientAddress || "").trim();
    let suffix = "";
    if (previousStreet && currentAddress.startsWith(`${previousStreet},`)) {
      suffix = currentAddress.slice(previousStreet.length);
    }

    const updates = [];
    if (data.street) {
      updates.push(["clientAddress", data.street + suffix]);
      cepAutofill.address = data.street;
    }
    if (data.neighborhood) {
      updates.push(["clientNeighborhood", data.neighborhood]);
      cepAutofill.neighborhood = data.neighborhood;
    }
    if (data.city) {
      const cityLabel = cityWithState(data.city, data.state) || data.city;
      updates.push(["clientCity", cityLabel]);
      cepAutofill.city = data.city;
    }

    if (!updates.length) {
      setCepStatus("CEP localizado, mas sem rua/bairro. Complete manualmente.", "error");
      return;
    }

    updates.forEach(([key, value]) => {
      state[key] = value;
      const input = $(`[data-bind="${key}"]`, els.form);
      if (!input) return;
      input.value = value;
      input.classList.remove("invalid");
      flashCepField(input);
    });
    draftDirty = true;
    renderPaper();
    scheduleSave();
  }

  async function requestCepData(cep, signal) {
    let shouldFallback = false;

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal,
        headers: { Accept: "application/json" }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.erro) return null;
        if (data) {
          return {
            street: String(data.logradouro || "").trim(),
            neighborhood: String(data.bairro || "").trim(),
            city: String(data.localidade || "").trim(),
            state: String(data.uf || "").trim()
          };
        }
      } else {
        shouldFallback = true;
      }
    } catch (err) {
      if (err && err.name === "AbortError") throw err;
      shouldFallback = true;
    }

    if (!shouldFallback) return null;

    try {
      const response = await fetch(`https://brasilapi.com.br/api/cep/v1/${cep}`, {
        signal,
        headers: { Accept: "application/json" }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && (data.street || data.neighborhood || data.city)) {
          return {
            street: String(data.street || "").trim(),
            neighborhood: String(data.neighborhood || "").trim(),
            city: String(data.city || "").trim(),
            state: String(data.state || "").trim()
          };
        }
      }
    } catch (err) {
      if (err && err.name === "AbortError") throw err;
    }

    return null;
  }

  async function lookupCep(cep) {
    cepTimer = null;
    if (!navigator.onLine) {
      setCepStatus("Sem conexão para buscar o CEP. Preencha o endereço manualmente.", "error");
      return;
    }

    const controller = new AbortController();
    cepController = controller;
    try {
      const data = await requestCepData(cep, controller.signal);
      if (cepController !== controller) return;
      cepController = null;

      if (!data) {
        setCepStatus("CEP não encontrado. Confira o número ou preencha manualmente.", "error");
        return;
      }

      writeCepCache(cep, data);
      applyCepData(data);
      setCepStatus("Endereço preenchido automaticamente.", "success");
    } catch (err) {
      if (cepController === controller) cepController = null;
      if (err && err.name === "AbortError") return;
      setCepStatus("Não foi possível buscar o CEP agora. Preencha manualmente.", "error");
    }
  }

  function scheduleCepLookup(formatted) {
    const cep = String(formatted || "").replace(/\D/g, "");
    cancelCepLookup();

    if (cep.length < 8) {
      setCepStatus(cep.length ? "Digite os 8 números do CEP." : "");
      return;
    }

    const cached = readCepCache(cep);
    if (cached) {
      applyCepData(cached);
      setCepStatus("Endereço preenchido automaticamente.", "success");
      return;
    }

    setCepStatus("Buscando endereço...", "loading");
    cepTimer = setTimeout(() => lookupCep(cep), 360);
  }

  function paymentText(src = state) {
    const modes = Array.isArray(src.paymentModes)
      ? src.paymentModes
      : (String(src.paymentMode || "").trim() ? [String(src.paymentMode).trim()] : []);
    const parts = modes.map((mode) => {
      if (mode === "Outro") return (src.paymentCustom || "").trim() || "Outro";
      return String(mode || "").trim();
    }).filter(Boolean);
    return parts.join(", ");
  }

  /* ---------------- render form ---------------- */

  function renderServicesForm() {
    const list = $("#servicesList");
    if (!list) return;
    if (!Array.isArray(state.services) || !state.services.length) {
      state.services = [{ title: state.serviceTitle || "", qty: "1", amount: "" }];
    }
    const services = state.services;
    list.innerHTML = services.map((svc, index) => `
      <div class="service-block" data-service-index="${index}">
        <div class="service-block-head">
          <span class="service-block-title">Serviço ${index + 1}</span>
          ${services.length > 1 ? `<button type="button" class="icon-btn-soft" data-service-remove="${index}" aria-label="Remover serviço" title="Remover serviço"><svg class="icon"><use href="#i-trash"/></svg></button>` : ""}
        </div>
        <div class="field">
          <label for="serviceTitle${index}">Serviço <span class="req">*</span></label>
          <input id="serviceTitle${index}" data-service-title="${index}" type="text" list="serviceOptions" maxlength="70" placeholder="Ex.: Caça vazamentos e reparo hidráulico" value="${esc(svc.title || "")}" />
        </div>
        <div class="service-values-grid">
          <div class="field service-qty-field">
            <label for="serviceQty${index}">Quantidade</label>
            <input id="serviceQty${index}" data-service-qty="${index}" type="text" inputmode="numeric" maxlength="4" placeholder="1" value="${esc(svc.qty || "1")}" aria-label="Quantidade" autocomplete="off" />
          </div>
          <div class="field service-amount-field">
            <label for="serviceAmount${index}">Valor do serviço <span class="field-optional">opcional</span></label>
            <input id="serviceAmount${index}" data-service-amount="${index}" data-money type="text" inputmode="numeric" maxlength="18" placeholder="R$ 0,00" value="${esc(svc.amount ? maskMoneyInput(svc.amount) : "")}" autocomplete="off" />
          </div>
        </div>
        <p class="field-hint service-values-hint">Quantidade e valor não aparecem no laudo. Servem para preencher o recibo e lançar no financeiro.</p>
      </div>`).join("");
  }

  function bindForm() {
    cancelCepLookup();
    cepAutofill.address = "";
    cepAutofill.neighborhood = "";
    cepAutofill.city = "";
    setCepStatus("");
    syncLaudoDerivedState(state);
    $$("[data-bind]", els.form).forEach((el) => {
      const key = el.dataset.bind;
      if (el.type === "checkbox") el.checked = !!state[key];
      else el.value = state[key] ?? "";
    });
    $$('input[name="paymentModes"]', els.form).forEach((box) => {
      box.checked = (state.paymentModes || []).includes(box.value);
    });
    renderServicesForm();
    updatePaymentUI(false);
    updateWarrantyUI(false);
    updateCounters();
    fillSavedClientSelect();
    renderLaudoClientSummary();
    renderReview();
    requestAnimationFrame(growAllTextareas);
  }

  function fillSavedClientSelect() {
    const sel = $("#savedClientSelect");
    if (!sel) return;
    sel.innerHTML = `<option value="">Novo cliente</option>` + clientes
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join("");
    const match = state.fromClient
      ? clientes.find((c) => norm(c.name) === norm(state.clientName))
      : null;
    sel.value = match ? match.id : "";
    syncClientPickerLabel("savedClientSelect");
  }

  function renderLaudoClientSummary() {
    const summary = $("#laudoClientSummary");
    if (!summary) return;
    const collapsed = !!state.fromClient && !!String(state.clientName || "").trim();
    summary.hidden = !collapsed;
    const fields = $("#laudoClientFields");
    if (fields) fields.hidden = collapsed;
    const savedField = $(".saved-client-field", els.form);
    if (savedField) savedField.hidden = collapsed;
    setText("laudoClientSummaryName", String(state.clientName || "").trim() || "—");
    setText("laudoClientSummaryDoc", [state.clientCnpj, state.clientPhone].filter(Boolean).join(" · "));
    setText("laudoClientSummaryAddress", [paperAddress(), state.clientCity].filter(Boolean).join(" · "));
  }

  function updatePaymentUI(focus = false) {
    const isOther = (state.paymentModes || []).includes("Outro");
    if (els.paymentCustomWrap) els.paymentCustomWrap.hidden = !isOther;
    if (isOther && focus) {
      requestAnimationFrame(() => { const input = $("#paymentCustom"); if (input) input.focus(); });
    }
  }

  function updateWarrantyUI(focus = false) {
    const on = !!state.hasWarranty;
    const wrap = $("#warrantyTimeWrap");
    if (wrap) wrap.hidden = !on;
    const input = $("#warrantyTime");
    if (input) {
      input.disabled = !on;
      input.required = on;
      if (on && focus) {
        requestAnimationFrame(() => {
          try { input.focus({ preventScroll: false }); } catch { input.focus(); }
        });
      }
    }
  }

  function updateCounters() {
    const a = state.additionalInfo || "";
    if (els.infoCounter) els.infoCounter.textContent = `${a.length}/240`;
    if (els.descCounter) {
      const d = state.report || "";
      els.descCounter.textContent = `${d.length}/1200`;
    }
  }

  function growTextarea(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(Math.max(el.scrollHeight, 76), 190) + "px";
  }
  function growAllTextareas() {
    $$("textarea[data-bind]", els.form).forEach(growTextarea);
  }

  /* ---------------- render photos form ---------------- */

  function renderPhotosForm() {
    els.photoCards.forEach((card, i) => {
      const thumb = $(".photo-thumb", card);
      const img = $("[data-photo-img]", card);
      const placeholder = $(".photo-placeholder", card);
      const removeBtn = $('[data-action="remove"]', card);
      const labelInput = $("[data-photo-label]", card);
      const src = photos[i];

      if (src) {
        img.src = src;
        img.hidden = false;
        placeholder.hidden = true;
        thumb.classList.add("has-image");
        thumb.setAttribute("aria-label", `Ajustar foto ${photoLabels[i] || DEFAULT_LABELS[i] || i + 1}`);
        removeBtn.hidden = false;
      } else {
        img.removeAttribute("src");
        img.hidden = true;
        placeholder.hidden = false;
        thumb.classList.remove("has-image");
        thumb.setAttribute("aria-label", `Adicionar foto ${DEFAULT_LABELS[i] || i + 1}`);
        removeBtn.hidden = true;
      }
      if (labelInput && labelInput.value !== photoLabels[i]) labelInput.value = photoLabels[i] || "";
    });
  }

  /* ---------------- render paper ---------------- */

  function paperAddress() {
    const address = (state.clientAddress || "").trim();
    const number = (state.clientNumber || "").trim();
    const complement = (state.clientComplement || "").trim();
    let base = address;
    if (number) {
      if (!address) base = number;
      else {
        const escaped = number.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (!new RegExp(`(^|[^0-9])${escaped}([^0-9]|$)`).test(address)) base = `${address}, ${number}`;
      }
    }
    if (!base) return complement;
    if (!complement) return base;
    if (norm(base).includes(norm(complement))) return base;
    return `${base}, ${complement}`;
  }

  function applySignatureTo(wrapId, imgId, blockSelector) {
    const wrap = document.getElementById(wrapId);
    const img = document.getElementById(imgId);
    const block = blockSelector ? $(blockSelector) : null;
    if (!wrap || !img) return;
    if (signatureData) {
      if (img.getAttribute("src") !== signatureData) img.src = signatureData;
      wrap.hidden = false;
      if (block) block.classList.add("has-signature");
    } else {
      img.removeAttribute("src");
      wrap.hidden = true;
      if (block) block.classList.remove("has-signature");
    }
  }

  function applySignatureToPaper() {
    applySignatureTo("signImageWrap", "paperSignature", "#paper .doc-signature");
  }

  function applySignatureToReceipt() {
    applySignatureTo("receiptSignImageWrap", "receiptSignature", ".receipt-signature");
  }

  function applySignatureToBudget() {
    applySignatureTo("budgetSignImageWrap", "budgetSignature", ".budget-signature");
  }

  function applySignatureToTermo() {
    applySignatureTo("termoSignImageWrap", "termoSignature", ".termo-signature");
  }

  function renderPaper() {
    syncLaudoDerivedState(state);
    const fdate = formatDateBR(state.laudoDate);
    applyCompany();

    setText("paperDateTop", fdate || "—");
    setText("paperTitle", "Laudo técnico");
    setText("paperNumber", state.laudoNumber.trim() || "—");
    setText("paperBandDate", fdate || "—");

    // Client
    setText("paperClientName", state.clientName.trim() || "—");
    const org = (state.clientCompany || "").trim();
    setText("rowClientCompany", org);
    show($("#rowClientCompany"), !!org);

    const cnpj = (state.clientCnpj || "").trim();
    setText("paperClientCnpj", cnpj);
    show($("#rowClientCnpj"), !!cnpj);

    const address = paperAddress();
    setText("paperClientAddress", address);
    show($("#rowClientAddress"), !!address);

    const neighborhood = (state.clientNeighborhood || "").trim();
    const clientCity = (state.clientCity || "").trim();
    setText("paperClientNeighborhood", neighborhood);
    setText("paperClientCity", normalizeCityText(clientCity));
    show($("#rowClientLocation"), !!(neighborhood || clientCity));
    const sep = $("#rowClientLocation .loc-sep");
    if (sep) sep.hidden = !(neighborhood && clientCity);

    const cep = (state.clientCep || "").trim();
    setText("paperClientCep", cep);
    show($("#rowClientCep"), !!cep);

    const propertyId = (state.propertyId || "").trim();
    setText("paperPropertyId", propertyId);
    show($("#rowPropertyId"), !!propertyId);

    const email = (state.clientEmail || "").trim();
    const phone = (state.clientPhone || "").trim();
    setText("paperClientEmail", email);
    setText("paperClientPhone", phone);
    show($("#rowClientEmail"), !!email);
    show($("#rowClientPhone"), !!phone);
    show($("#clientRight"), !!(email || phone));

    // Services (titles only) and Report are independent sections.
    const titles = (state.services || [])
      .map((svc) => String((svc && svc.title) || "").trim())
      .filter(Boolean);
    const serviceListEl = $("#paperServiceList");
    if (serviceListEl) {
      serviceListEl.innerHTML = titles.length
        ? titles.map((title) => `<div class="service-title">${esc(title)}</div>`).join("")
        : `<div class="service-title">—</div>`;
    }
    const guaranteeEl = $("#paperGuarantee");
    if (guaranteeEl) {
      const hasWarranty = !!state.hasWarranty;
      const warrantyTime = String(state.warrantyTime || "").trim();
      guaranteeEl.textContent = hasWarranty
        ? (warrantyTime ? `Garantia de ${warrantyTime} para o serviço executado.` : "Garantia para o serviço executado.")
        : "";
      guaranteeEl.hidden = !hasWarranty;
    }
    const reportText = String(state.report || "").trim();
    setText("paperReport", reportText || "—");
    show($("#sectionReport"), !!reportText);

    // Additional
    const additional = (state.additionalInfo || "").trim();
    setText("paperAdditional", additional);
    show($("#sectionAdditional"), !!additional);

    // Signature
    const city = normalizeCityText(state.city).trim();
    let sign = "";
    if (city && fdate) sign = `${city}, ${fdate}`;
    else if (city) sign = city;
    else if (fdate) sign = fdate;
    setText("paperSignDate", sign);
    applySignatureToPaper();

    // Photos: optional slots; only attached photos are shown.
    const attachedCount = photos.filter(Boolean).length;
    const photosSectionEl = $("#paperPhotosSection");
    if (photosSectionEl) photosSectionEl.hidden = attachedCount === 0;
    for (let i = 0; i < 3; i++) {
      const img = document.getElementById(`paperPhoto${i}`);
      const empty = document.getElementById(`paperPhotoEmpty${i}`);
      const item = document.getElementById(`paperPhotoItem${i}`);
      const src = photos[i];
      if (item) item.hidden = !src;
      if (img) {
        if (src) {
          if (img.getAttribute("src") !== src) {
            img.onerror = () => {
              img.hidden = true;
              if (empty) empty.hidden = false;
              if (item) item.hidden = true;
            };
            img.src = src;
          }
          img.hidden = false;
          if (empty) empty.hidden = true;
        } else {
          img.removeAttribute("src");
          img.hidden = true;
          if (empty) empty.hidden = true;
        }
      }
      setText(`paperPhotoDate${i}`, fdate);
      setText(`paperPhotoLabel${i}`, (photoLabels[i] || "").trim() || DEFAULT_LABELS[i]);
    }

    requestAnimationFrame(() => {
      applyFit();
      if (!body.classList.contains("preview-open")) fitPreview();
    });
    invalidatePreparedLaudo();
  }

  function receiptPaymentText() {
    if (receipt.paymentMode === "Outro") return (receipt.paymentCustom || "").trim() || "Outro";
    return receipt.paymentMode || "—";
  }

  function receiptDocLabel() {
    const digits = String(receipt.payerDoc || "").replace(/\D/g, "");
    if (digits.length > 11) return "CNPJ";
    if (digits.length === 11) return "CPF";
    return "CPF/CNPJ";
  }

  function receiptAddressWithNumber() {
    const base = normalizeCityText(receipt.payerAddress || "").trim();
    const number = String(receipt.payerNumber || "").trim();
    if (!base) return number;
    if (!number) return base;
    const parts = base.split(/\s*,\s*/).filter(Boolean);
    const first = parts[0] || "";
    const escaped = number.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const firstPattern = new RegExp(`(?:^|[\\s,])(?:n[ºo°.]?\\s*)?${escaped}\\s*$`, "i");
    if (
      firstPattern.test(first)
      || parts.slice(1).some((part) => part.trim().toLowerCase() === number.toLowerCase())
    ) {
      return base;
    }
    parts.splice(1, 0, number);
    return normalizeCityText(parts.join(", "));
  }

  function receiptQty(item) {
    const raw = String(item && item.qty != null ? item.qty : "1").replace(",", ".").replace(/[^\d.]/g, "");
    const n = parseFloat(raw);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function receiptLineTotal(item) {
    const unit = parseAmount(item && item.unit);
    if (unit === null) return 0;
    return receiptQty(item) * unit;
  }

  function receiptTotalValue() {
    return (receipt.items || []).reduce((sum, item) => sum + receiptLineTotal(item), 0);
  }

  function ensureReceiptItems(target = receipt) {
    if (!target) return [emptyReceiptItem()];
    if (Array.isArray(target.items) && target.items.length) {
      target.items = target.items.map((item) => ({
        title: String((item && item.title) || ""),
        qty: item && item.qty != null && String(item.qty).trim() ? String(item.qty) : "1",
        warranty: item && item.warranty != null && String(item.warranty).trim() ? String(item.warranty) : "90 DIAS",
        unit: item && item.unit != null ? String(item.unit) : ""
      }));
      return target.items;
    }
    const legacyTitle = String(target.serviceTitle || "").trim();
    const legacyUnit = formatMoneyStored(target.amount)
      || (typeof target.amount === "string" && parseAmount(target.amount) !== null ? target.amount : "");
    target.items = [legacyTitle || legacyUnit
      ? { title: legacyTitle, qty: "1", warranty: "90 DIAS", unit: legacyUnit }
      : emptyReceiptItem()];
    return target.items;
  }

  function syncReceiptDerived() {
    ensureReceiptItems();
    const titles = (receipt.items || [])
      .map((item) => String((item && item.title) || "").trim())
      .filter(Boolean);
    receipt.serviceTitle = titles.join(" · ");
    const total = receiptTotalValue();
    receipt.amount = total > 0 ? formatBRL(total) : "";
  }

  function formatDateLongBR(iso) {
    if (!iso) return "";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return String(iso);
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (Number.isNaN(date.getTime())) return formatDateBR(iso);
    try {
      return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(date);
    } catch {
      return formatDateBR(iso);
    }
  }

  function numeroPorExtenso(value) {
    const n = Math.floor(Math.abs(Number(value) || 0));
    const units = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
    const teens = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
    const tens = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
    const hundreds = ["", "cem", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
    if (n < 10) return units[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) {
      const t = Math.floor(n / 10);
      const r = n % 10;
      return tens[t] + (r ? ` e ${units[r]}` : "");
    }
    if (n < 1000) {
      const h = Math.floor(n / 100);
      const r = n % 100;
      if (h === 1 && !r) return "cem";
      const base = h === 1 ? "cento" : hundreds[h];
      if (!r) return base;
      return `${base} e ${numeroPorExtenso(r)}`;
    }
    if (n < 1000000) {
      const mil = Math.floor(n / 1000);
      const r = n % 1000;
      const base = mil === 1 ? "mil" : `${numeroPorExtenso(mil)} mil`;
      if (!r) return base;
      const sep = r < 100 || r % 100 === 0 ? " e " : " ";
      return `${base}${sep}${numeroPorExtenso(r)}`;
    }
    const scales = [
      { value: 1000000000, singular: "bilhão", plural: "bilhões" },
      { value: 1000000, singular: "milhão", plural: "milhões" }
    ];
    for (const scale of scales) {
      if (n >= scale.value) {
        const q = Math.floor(n / scale.value);
        const r = n % scale.value;
        const base = `${numeroPorExtenso(q)} ${q === 1 ? scale.singular : scale.plural}`;
        if (!r) return base;
        const sep = r < 100 || r % 100 === 0 ? " e " : " ";
        return `${base}${sep}${numeroPorExtenso(r)}`;
      }
    }
    return String(n);
  }

  function valorEmReaisPorExtenso(value) {
    const n = parseAmount(value);
    if (n === null) return "";
    const centsTotal = Math.round(Math.abs(n) * 100);
    const reais = Math.floor(centsTotal / 100);
    const cents = centsTotal % 100;
    const parts = [];
    if (reais > 0 || cents === 0) parts.push(`${numeroPorExtenso(reais)} ${reais === 1 ? "real" : "reais"}`);
    if (cents > 0) parts.push(`${numeroPorExtenso(cents)} ${cents === 1 ? "centavo" : "centavos"}`);
    return parts.join(" e ");
  }

  function renderReceiptItemRows() {
    const box = $("#reciboItems");
    if (!box) return;
    ensureReceiptItems();
    const items = receipt.items || [];
    box.innerHTML = items.map((item, index) => `
      <div class="receipt-item" data-receipt-item="${index}">
        <input class="receipt-item-title" data-receipt-field="title" type="text" maxlength="120" value="${esc(item.title || "")}" placeholder="Ex.: Troca de torneira" aria-label="Serviço realizado" autocomplete="off" />
        <input class="receipt-item-qty" data-receipt-field="qty" type="text" inputmode="numeric" maxlength="5" value="${esc(item.qty || "1")}" placeholder="1" aria-label="Quantidade" autocomplete="off" />
        <input class="receipt-item-warranty" data-receipt-field="warranty" type="text" maxlength="20" list="reciboWarrantyOptions" value="${esc(item.warranty || "90 DIAS")}" placeholder="90 DIAS" aria-label="Garantia" autocomplete="off" />
        <input class="receipt-item-unit" data-receipt-field="unit" data-money type="text" inputmode="numeric" maxlength="18" value="${esc(formatMoneyStored(item.unit))}" placeholder="R$ 0,00" aria-label="Valor unitário" autocomplete="off" />
        <span class="receipt-item-total">${formatBRL(receiptLineTotal(item)) || "R$ 0,00"}</span>
        <button type="button" class="receipt-item-remove" data-receipt-remove="${index}" aria-label="Remover serviço" ${items.length <= 1 ? "disabled" : ""}><svg class="icon"><use href="#i-trash"/></svg></button>
      </div>
    `).join("");
  }

  function updateReceiptRowTotals() {
    $$(".receipt-item", $("#reciboItems") || document).forEach((row) => {
      const index = Number(row.dataset.receiptItem);
      const item = (receipt.items || [])[index];
      const out = $(".receipt-item-total", row);
      if (out) out.textContent = formatBRL(receiptLineTotal(item)) || "R$ 0,00";
    });
  }

  function focusReceiptItemField(index, selector) {
    const row = $(`.receipt-item[data-receipt-item="${index}"]`, $("#reciboItems") || document)
      || $(".receipt-item", $("#reciboItems") || document);
    const input = row ? $(selector, row) : null;
    if (!input) return;
    input.classList.add("invalid");
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 220);
  }

  function renderReceipt() {
    applyCompany();
    ensureReceiptItems();
    const fdate = formatDateBR(receipt.date);
    const longDate = formatDateLongBR(receipt.date);
    setText("receiptDateTop", fdate || "—");
    setText("receiptBandDate", fdate || "—");
    setText("receiptNumberPaper", String(receipt.number || "").trim() || "—");

    setText("receiptPayerName", String(receipt.payerName || "").trim() || "—");
    const doc = String(receipt.payerDoc || "").trim();
    const docLine = doc ? `${receiptDocLabel()}: ${doc}` : "";
    setText("receiptPayerDocLine", docLine);
    show($("#receiptPayerDocLine"), !!docLine);

    const address = receiptAddressWithNumber().trim();
    setText("receiptServiceAddress", address || "—");
    const cep = String(receipt.payerCep || "").trim();
    const city = normalizeCityText(receipt.city).trim();
    const extras = [];
    if (cep && !norm(address).includes(norm(cep))) extras.push(`CEP ${cep}`);
    if (city && !norm(address).includes(norm(city.split(/[-\/]/)[0].trim()))) extras.push(city);
    const meta = extras.join(" — ");
    setText("receiptServiceAddressMeta", meta);
    show($("#receiptServiceAddressMeta"), !!meta);

    const total = receiptTotalValue();
    const totalText = formatBRL(total) || "R$ 0,00";
    setText("receiptAmount", totalText);
    setText("receiptAmountWords", valorEmReaisPorExtenso(total) || "zero reais");
    setText("receiptTotal", totalText);
    setText("reciboTotalLive", totalText);
    setText("receiptPayment", receiptPaymentText().replace(/\.\s*$/, "") || "—");

    const items = (receipt.items || []).filter((item) => String(item.title || "").trim());
    const itemsBox = $("#receiptItemsPaper");
    if (itemsBox) {
      itemsBox.innerHTML = items.length
        ? items.map((item) => {
            const qty = receiptQty(item);
            const unit = parseAmount(item.unit);
            const qtyText = Number.isInteger(qty)
              ? String(qty)
              : qty.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
            const warranty = String(item.warranty || "").trim();
            const warrantyClass = /ano|m[eê]s/i.test(warranty) ? " is-long" : "";
            return `<div class="receipt-item-row">
              <span class="r-qty">${esc(qtyText)}</span>
              <span class="r-title">${esc(String(item.title || "").trim())}</span>
              <span class="r-warranty">${warranty ? `<span class="warranty-badge${warrantyClass}">${esc(warranty)}</span>` : "—"}</span>
              <span class="r-unit">${esc(formatBRL(unit) || "R$ 0,00")}</span>
              <span class="r-subtotal">${esc(formatBRL(receiptLineTotal(item)) || "R$ 0,00")}</span>
            </div>`;
          }).join("")
        : `<div class="receipt-item-row receipt-item-empty"><span class="r-qty">1</span><span class="r-title">—</span><span class="r-warranty">—</span><span class="r-unit">R$ 0,00</span><span class="r-subtotal">R$ 0,00</span></div>`;
    }

    const citySign = normalizeCityText(receipt.city).trim();
    let sign = "";
    if (citySign && longDate) sign = `${citySign}, ${longDate}.`;
    else if (citySign) sign = citySign;
    else if (longDate) sign = longDate;
    setText("receiptSignDate", sign);
    applySignatureToReceipt();

    setText("reciboStatus", currentReciboId
      ? `Editando recibo ${String(receipt.number || "").trim()}`.trim()
      : "Novo recibo");

    renderReceiptPayerSummary();

    requestAnimationFrame(() => {
      if (body.classList.contains("view-recibo")) {
        applyReceiptFit();
        fitPreview();
      }
    });
  }

  function renderReview() {
    const box = $("#reviewBox");
    if (!box) return;
    const address = paperAddress();
    const location = [state.clientNeighborhood, state.clientCity].filter(Boolean).join(", ");
    const rows = [
      ["Cliente", (state.clientName || "").trim()],
      ["Empresa", (state.clientCompany || "").trim()],
      ["CPF/CNPJ", (state.clientCnpj || "").trim()],
      ["Endereço", [address, location, state.clientCep ? `CEP ${state.clientCep}` : ""].filter(Boolean).join(" · ")],
      ["Identificação do imóvel", (state.propertyId || "").trim()],
      ["Contato", [state.clientPhone, state.clientEmail].filter(Boolean).join(" · ")],
      ["Relatório", (state.report || "").trim()],
      ["Serviços", (state.serviceTitle || "").trim()],
      ["Garantia", state.hasWarranty ? (String(state.warrantyTime || "").trim() || "Sim") : "Sem garantia"],
      ["Pagamento", paymentText()],
      ["Fotos", (() => { const n = photos.filter(Boolean).length; return n ? `${n} foto${n > 1 ? "s" : ""} anexada${n > 1 ? "s" : ""}` : "Nenhuma foto anexada"; })()],
      ["Observações", (state.additionalInfo || "").trim()]
    ];
    box.innerHTML = rows.map(([key, value]) => (
      `<div class="review-row"><span class="review-key">${esc(key)}</span><span class="review-val${value ? "" : " empty"}">${value ? esc(value) : "Não informado"}</span></div>`
    )).join("");
  }

  function renderAll() {
    bindForm();
    renderPhotosForm();
    renderPaper();
    renderReview();
    renderDraftBanner();
  }

  /* ---------------- auto-fit paper ---------------- */

  function isPaperOverflowing(el) {
    // The paper is display:none while the mobile preview is closed; measuring
    // it then would report a false overflow.
    if (!el.offsetHeight) return false;
    const footer = $(".doc-footer", el);
    if (!footer) return false;
    let bottom = 0;
    Array.from(el.children).forEach((child) => {
      if (child === footer || child.hidden) return;
      if (!child.offsetHeight) return;
      bottom = Math.max(bottom, child.offsetTop + child.offsetHeight);
    });
    return bottom > footer.offsetTop - 10;
  }

  function applyFit(el = els.paper) {
    if (!el) return false;
    el.classList.remove("tight", "tighter");
    if (isPaperOverflowing(el)) {
      el.classList.add("tight");
      if (isPaperOverflowing(el)) el.classList.add("tighter");
    }
    const overflow = el.classList.contains("tight") && isPaperOverflowing(el);
    if (el === els.paper && els.previewFoot) {
      els.previewFoot.classList.toggle("warn", overflow);
      els.previewFoot.textContent = overflow
        ? "Conteúdo muito longo: reduza os textos para manter uma página."
        : "O PDF será gerado exatamente como exibido acima.";
    }
    return overflow;
  }

  function isReceiptOverflowing(el) {
    if (!el.offsetHeight) return false;
    const signature = $(".receipt-signature", el);
    const footer = $(".doc-footer", el);
    if (!signature || !footer) return false;
    return signature.offsetTop + signature.offsetHeight > footer.offsetTop - 10;
  }

  function applyReceiptFit(el = els.receiptPaper) {
    if (!el) return false;
    el.classList.remove("tight", "tighter");
    if (isReceiptOverflowing(el)) {
      el.classList.add("tight");
      if (isReceiptOverflowing(el)) el.classList.add("tighter");
    }
    const overflow = isReceiptOverflowing(el);
    if (el === els.receiptPaper) {
      const foot = $("#reciboPreviewFoot");
      if (foot) {
        foot.classList.toggle("warn", overflow);
        foot.textContent = overflow
          ? "Conteúdo muito longo: reduza a descrição para manter uma página."
          : "O PDF será gerado exatamente como exibido acima.";
      }
    }
    return overflow;
  }

  function isBudgetOverflowing(el) {
    if (!el.offsetHeight) return false;
    const signature = $(".budget-signature", el);
    const footer = $(".doc-footer", el);
    if (!signature || !footer) return false;
    return signature.offsetTop + signature.offsetHeight > footer.offsetTop - 10;
  }

  function applyBudgetFit(el = els.budgetPaper) {
    if (!el) return false;
    el.classList.remove("tight", "tighter");
    if (isBudgetOverflowing(el)) {
      el.classList.add("tight");
      if (isBudgetOverflowing(el)) el.classList.add("tighter");
    }
    const overflow = isBudgetOverflowing(el);
    if (el === els.budgetPaper) {
      const foot = $("#budgetPreviewFoot");
      if (foot) {
        foot.classList.toggle("warn", overflow);
        foot.textContent = overflow
          ? "Conteúdo muito longo: reduza as observações ou a quantidade de serviços para manter uma página."
          : "O PDF será gerado exatamente como exibido acima.";
      }
    }
    return overflow;
  }

  function isTermoOverflowing(el) {
    if (!el.offsetHeight) return false;
    const signature = $(".termo-signature", el);
    const footer = $(".doc-footer", el);
    if (!signature || !footer) return false;
    return signature.offsetTop + signature.offsetHeight > footer.offsetTop - 10;
  }

  function applyTermoFit(el = els.termoPaper) {
    if (!el) return false;
    el.classList.remove("tight", "tighter");
    if (isTermoOverflowing(el)) {
      el.classList.add("tight");
      if (isTermoOverflowing(el)) el.classList.add("tighter");
    }
    const overflow = isTermoOverflowing(el);
    if (el === els.termoPaper) {
      const foot = $("#termoPreviewFoot");
      if (foot) {
        foot.classList.toggle("warn", overflow);
        foot.textContent = overflow
          ? "Conteúdo muito longo: reduza o texto do termo para manter uma página."
          : "O PDF será gerado exatamente como exibido acima.";
      }
    }
    return overflow;
  }

  /* ---------------- preview scaling ---------------- */

  function activePaperView() {
    if (body.classList.contains("view-orcamento")) {
      return {
        stage: $("#budgetStage"),
        scaler: $("#budgetScaler"),
        paper: els.budgetPaper,
        closeBtn: $("#budgetClosePreviewBtn"),
        isReceipt: false
      };
    }
    if (body.classList.contains("view-recibo")) {
      return {
        stage: $("#reciboStage"),
        scaler: $("#reciboScaler"),
        paper: els.receiptPaper,
        closeBtn: $("#reciboClosePreviewBtn"),
        isReceipt: true
      };
    }
    if (body.classList.contains("view-termo")) {
      return {
        stage: $("#termoStage"),
        scaler: $("#termoScaler"),
        paper: els.termoPaper,
        closeBtn: $("#termoClosePreviewBtn"),
        isReceipt: false
      };
    }
    return {
      stage: els.paperStage,
      scaler: els.paperScaler,
      paper: els.paper,
      closeBtn: els.closePreviewBtn,
      isReceipt: false
    };
  }

  function fitPreview() {
    const mobile = window.innerWidth <= 1099;
    if (mobile && !body.classList.contains("preview-open")) return;

    const { stage, scaler } = activePaperView();
    if (!stage || !scaler) return;

    const stageWidth = stage.clientWidth;
    if (stageWidth < 50) return;
    lastStageWidth = stageWidth;

    const availW = Math.max(180, stageWidth - 24);
    let availH = Infinity;
    if (mobile) {
      const stageRect = stage.getBoundingClientRect();
      if (stageRect.top < window.innerHeight - 120) {
        availH = Math.max(220, window.innerHeight - stageRect.top - 18);
      }
    } else {
      availH = Math.max(320, window.innerHeight - 192);
    }

    let scale = Math.min(1, availW / PAPER_W);
    if (Number.isFinite(availH)) scale = Math.min(scale, availH / PAPER_H);
    scale = Math.max(0.24, scale);

    scaler.style.transform = `scale(${scale})`;
    stage.style.height = `${Math.round(PAPER_H * scale + 24)}px`;
  }

  function openPreview() {
    body.classList.add("preview-open");
    const { closeBtn, isReceipt } = activePaperView();
    requestAnimationFrame(() => {
      if (body.classList.contains("view-termo")) applyTermoFit();
      else if (body.classList.contains("view-orcamento")) applyBudgetFit();
      else if (isReceipt) applyReceiptFit();
      else applyFit();
      fitPreview();
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    });
  }
  function closePreview() {
    body.classList.remove("preview-open");
    requestAnimationFrame(fitPreview);
  }

  /* ---------------- toasts / busy / dialogs ---------------- */

  function showToast(message, type = "") {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.className = `toast show${type ? " " + type : ""}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove("show");
    }, 3600);
  }

  function setBusy(busy) {
    els.busyOverlay.hidden = !busy;
    body.classList.toggle("modal-open", busy || !!document.querySelector("dialog[open]"));
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (!dialog.open) {
      body.classList.add("modal-open");
      dialog.showModal();
    }
  }

  function askConfirm({ title, text, okLabel = "Confirmar", cancelLabel = "Cancelar", danger = false }, action, onCancel = null) {
    setText("confirmTitle", title);
    setText("confirmText", text);
    const ok = $("#confirmOk");
    if (ok) {
      ok.textContent = okLabel;
      ok.classList.toggle("btn-danger", !!danger);
    }
    const cancel = $("#confirmCancel");
    if (cancel) cancel.textContent = cancelLabel;
    confirmAction = action;
    confirmCancelAction = onCancel;
    openDialog(els.confirmDialog);
  }

  /* ---------------- photos ---------------- */

  function loadHeicConverter() {
    if (window.heic2any) return Promise.resolve(window.heic2any);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector("script[data-heic2any]");
      if (existing) {
        existing.addEventListener("load", () => resolve(window.heic2any), { once: true });
        existing.addEventListener("error", () => reject(new Error("heic2any-load")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "vendor/heic2any.min.js";
      script.async = true;
      script.dataset.heic2any = "true";
      script.onload = () => (window.heic2any ? resolve(window.heic2any) : reject(new Error("heic2any")));
      script.onerror = () => reject(new Error("heic2any-load"));
      document.head.appendChild(script);
    });
  }

  async function convertHeic(file) {
    const heic2any = await loadHeicConverter();
    const result = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
    const blob = Array.isArray(result) ? result[0] : result;
    if (!blob || !blob.size) throw new Error("heic-empty");
    const name = (file.name || "foto").replace(/\.(heic|heif)$/i, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  }

  function decodeImage(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        try {
          if (!img.naturalWidth || !img.naturalHeight) throw new Error("empty-image");
          resolve({
            image: img,
            width: img.naturalWidth,
            height: img.naturalHeight,
            cleanup: () => URL.revokeObjectURL(objectUrl)
          });
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("image-load"));
      };
      img.src = objectUrl;
    });
  }

  async function decodePhoto(file) {
    try {
      return await decodeImage(file);
    } catch (firstError) {
      // Large camera photos can fail to decode at full size; let the browser
      // downscale them while decoding to save memory.
      if (window.createImageBitmap) {
        try {
          const bitmap = await createImageBitmap(file, { resizeWidth: 1600, resizeQuality: "high" });
          if (bitmap.width && bitmap.height) {
            return {
              image: bitmap,
              width: bitmap.width,
              height: bitmap.height,
              cleanup: () => bitmap.close && bitmap.close()
            };
          }
          if (bitmap.close) bitmap.close();
        } catch { /* try the HEIC converter next */ }
      }
      // Android cameras can save HEIC/HEIF, which some browsers cannot decode.
      try {
        return await decodeImage(await convertHeic(file));
      } catch {
        throw firstError;
      }
    }
  }

  function decodePhotoSource(source) {
    if (source && typeof source === "object" && typeof source.arrayBuffer === "function") {
      return decodePhoto(source);
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          reject(new Error("empty-image"));
          return;
        }
        resolve({
          image: img,
          width: img.naturalWidth,
          height: img.naturalHeight,
          cleanup: () => {}
        });
      };
      img.onerror = () => reject(new Error("decode"));
      img.src = String(source || "");
    });
  }

  function photoAdjustGeometry() {
    if (!photoAdjust || !photoAdjust.decoded) return null;
    const { width, height } = photoAdjust.decoded;
    const { rotation, zoom } = photoAdjust;
    const swapped = rotation % 180 !== 0;
    const minSide = Math.min(width, height);
    const dw = ((swapped ? height : width) / minSide) * zoom;
    const dh = ((swapped ? width : height) / minSide) * zoom;
    return {
      maxOx: Math.max(0, (dw - 1) / 2),
      maxOy: Math.max(0, (dh - 1) / 2)
    };
  }

  function clampPhotoAdjust() {
    const geo = photoAdjustGeometry();
    if (!geo || !photoAdjust) return;
    photoAdjust.ox = Math.max(-geo.maxOx, Math.min(geo.maxOx, photoAdjust.ox));
    photoAdjust.oy = Math.max(-geo.maxOy, Math.min(geo.maxOy, photoAdjust.oy));
  }

  function drawPhotoAdjust(ctx, size) {
    if (!photoAdjust || !photoAdjust.decoded) return;
    const { image, width, height } = photoAdjust.decoded;
    const { rotation, zoom } = photoAdjust;
    const minSide = Math.min(width, height);
    const scale = (size / minSide) * zoom;
    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(size / 2 + photoAdjust.ox * size, size / 2 + photoAdjust.oy * size);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(image, (-width * scale) / 2, (-height * scale) / 2, width * scale, height * scale);
    ctx.restore();
  }

  function renderPhotoAdjustPreview() {
    const canvas = $("#photoAdjustCanvas");
    if (!canvas || !photoAdjust || !photoAdjust.decoded) return;
    const ctx = canvas.getContext("2d");
    if (ctx) drawPhotoAdjust(ctx, canvas.width);
  }

  function syncPhotoAdjustControls() {
    const zoomInput = $("#photoAdjustZoom");
    if (zoomInput && photoAdjust) zoomInput.value = String(photoAdjust.zoom);
  }

  function openPhotoAdjust(index, source, { existing = false } = {}) {
    const dialog = $("#photoAdjustDialog");
    if (!dialog) return;
    if (photoAdjust) closePhotoAdjust({ keepDialog: true });
    const token = { index, existing, decoded: null, rotation: 0, zoom: 1, ox: 0, oy: 0, dragging: false, pointerId: null, lastX: 0, lastY: 0 };
    photoAdjust = token;
    decodePhotoSource(source).then((decoded) => {
      if (photoAdjust !== token) { decoded.cleanup(); return; }
      token.decoded = decoded;
      const canvas = $("#photoAdjustCanvas");
      if (canvas) {
        canvas.width = 720;
        canvas.height = 720;
      }
      clampPhotoAdjust();
      renderPhotoAdjustPreview();
      syncPhotoAdjustControls();
      body.classList.add("modal-open");
      openDialog(dialog);
    }).catch(() => {
      if (photoAdjust === token) {
        photoAdjust = null;
        showToast("Não foi possível ler esta imagem. Tente outra foto ou converta para JPG.", "error");
      }
    });
  }

  function closePhotoAdjust({ keepDialog = false } = {}) {
    const dialog = $("#photoAdjustDialog");
    if (dialog && dialog.open && !keepDialog) dialog.close();
    if (photoAdjust && photoAdjust.decoded) photoAdjust.decoded.cleanup();
    photoAdjust = null;
    if (!keepDialog) setBodyModalOpenState();
  }

  function applyPhotoAdjust() {
    if (!photoAdjust || !photoAdjust.decoded) return;
    const { decoded, index, existing } = photoAdjust;
    const { width, height } = decoded;
    const out = Math.min(1000, Math.max(600, Math.min(width, height)));
    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      showToast("Não foi possível ajustar esta foto.", "error");
      return;
    }
    drawPhotoAdjust(ctx, out);
    let dataUrl = "";
    try {
      dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    } catch { dataUrl = ""; }
    if (!dataUrl || dataUrl.length < 64) {
      showToast("Não foi possível ajustar esta foto.", "error");
      return;
    }
    photos[index] = dataUrl;
    draftDirty = true;
    renderPhotosForm();
    renderPaper();
    renderReview();
    schedulePhotoSave();
    scheduleSave();
    closePhotoAdjust();
    showToast(existing ? "Foto ajustada." : "Foto adicionada.");
  }

  function wirePhotoAdjust() {
    if (photoAdjustWired) return;
    photoAdjustWired = true;
    const dialog = $("#photoAdjustDialog");
    if (!dialog) return;
    const canvas = $("#photoAdjustCanvas");
    const zoomInput = $("#photoAdjustZoom");

    const closeFromDialog = () => {
      if (photoAdjust) closePhotoAdjust();
      else setBodyModalOpenState();
    };
    const closeX = $("#photoAdjustClose");
    const cancel = $("#photoAdjustCancel");
    if (closeX) closeX.addEventListener("click", closeFromDialog);
    if (cancel) cancel.addEventListener("click", closeFromDialog);
    dialog.addEventListener("click", (e) => { if (e.target === dialog) closeFromDialog(); });
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeFromDialog();
    });
    dialog.addEventListener("close", () => {
      if (photoAdjust) {
        if (photoAdjust.decoded) photoAdjust.decoded.cleanup();
        photoAdjust = null;
      }
      setBodyModalOpenState();
    });

    const apply = $("#photoAdjustApply");
    if (apply) apply.addEventListener("click", applyPhotoAdjust);

    const rotate = $("#photoAdjustRotate");
    if (rotate) {
      rotate.addEventListener("click", () => {
        if (!photoAdjust || !photoAdjust.decoded) return;
        photoAdjust.rotation = (photoAdjust.rotation + 90) % 360;
        clampPhotoAdjust();
        renderPhotoAdjustPreview();
      });
    }
    const reset = $("#photoAdjustReset");
    if (reset) {
      reset.addEventListener("click", () => {
        if (!photoAdjust || !photoAdjust.decoded) return;
        photoAdjust.rotation = 0;
        photoAdjust.zoom = 1;
        photoAdjust.ox = 0;
        photoAdjust.oy = 0;
        syncPhotoAdjustControls();
        renderPhotoAdjustPreview();
      });
    }
    if (zoomInput) {
      zoomInput.addEventListener("input", () => {
        if (!photoAdjust || !photoAdjust.decoded) return;
        const value = parseFloat(zoomInput.value);
        photoAdjust.zoom = Number.isFinite(value) ? Math.max(1, Math.min(3, value)) : 1;
        clampPhotoAdjust();
        renderPhotoAdjustPreview();
      });
    }
    if (canvas) {
      const endDrag = (e) => {
        if (!photoAdjust) return;
        photoAdjust.dragging = false;
        if (photoAdjust.pointerId !== null && canvas.hasPointerCapture && canvas.hasPointerCapture(photoAdjust.pointerId)) {
          try { canvas.releasePointerCapture(photoAdjust.pointerId); } catch { /* ignore */ }
        }
        photoAdjust.pointerId = null;
      };
      canvas.addEventListener("pointerdown", (e) => {
        if (!photoAdjust || !photoAdjust.decoded) return;
        e.preventDefault();
        photoAdjust.dragging = true;
        photoAdjust.pointerId = e.pointerId;
        photoAdjust.lastX = e.clientX;
        photoAdjust.lastY = e.clientY;
        try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!photoAdjust || !photoAdjust.decoded || !photoAdjust.dragging) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const dx = (e.clientX - photoAdjust.lastX) / rect.width;
        const dy = (e.clientY - photoAdjust.lastY) / rect.height;
        photoAdjust.lastX = e.clientX;
        photoAdjust.lastY = e.clientY;
        photoAdjust.ox += dx;
        photoAdjust.oy += dy;
        clampPhotoAdjust();
        renderPhotoAdjustPreview();
      });
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      canvas.addEventListener("wheel", (e) => {
        if (!photoAdjust || !photoAdjust.decoded) return;
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.08 : -0.08;
        photoAdjust.zoom = Math.max(1, Math.min(3, photoAdjust.zoom + step));
        clampPhotoAdjust();
        syncPhotoAdjustControls();
        renderPhotoAdjustPreview();
      }, { passive: false });
    }
  }

  async function handlePhotoFile(index, file) {
    if (!file) return;
    const type = (file.type || "").toLowerCase();
    const looksImage =
      type.startsWith("image/") ||
      (!type && /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name || ""));
    if (!looksImage) {
      showToast("Escolha um arquivo de imagem.", "error");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast("A imagem é muito grande. Use uma foto com menos de 20 MB.", "error");
      return;
    }
    showToast("Preparando foto…");
    try {
      openPhotoAdjust(index, file, { existing: false });
    } catch {
      showToast("Não foi possível ler esta imagem. Tente outra foto ou converta para JPG.", "error");
    }
  }

  function closePhotoSourceDialog() {
    const dialog = $("#photoSourceDialog");
    if (dialog && dialog.open) dialog.close();
    if (els.billDialog && els.billDialog.open) body.classList.add("modal-open");
    else body.classList.remove("modal-open");
    pendingPhotoIndex = -1;
  }

  function openPhotoSourceDialog(index) {
    const dialog = $("#photoSourceDialog");
    if (!dialog) {
      const card = els.photoCards[index];
      const input = card && $("[data-photo-input]", card);
      if (input) input.click();
      return;
    }
    pendingPhotoIndex = index;
    if (index === "bill") {
      setText("photoSourceTitle", "Foto da conta de água");
      setText("photoSourceText", "Escolha se quer tirar a foto agora ou pegar da galeria.");
    } else {
      setText("photoSourceTitle", `Adicionar foto ${DEFAULT_LABELS[index] || index + 1}`);
      setText("photoSourceText", "Escolha se quer tirar a foto agora ou pegar da galeria.");
    }
    openDialog(dialog);
  }

  function pickPhotoSource(index, source) {
    if (index === "bill") {
      const target = source === "camera" ? els.billCameraInput : els.billFileInput;
      if (!target) return;
      target.value = "";
      target.click();
      return;
    }
    const card = els.photoCards[index];
    if (!card) return;
    const target = source === "camera" ? $("[data-photo-camera]", card) : $("[data-photo-input]", card);
    if (!target) return;
    target.value = "";
    target.click();
  }

  function wirePhotoCards() {
    els.photoCards.forEach((card, index) => {
      const wrap = $(".photo-thumb-wrap", card) || card;
      const thumb = $(".photo-thumb", card);
      const input = $("[data-photo-input]", card);
      const cameraInput = $("[data-photo-camera]", card);
      const cameraBtn = $('[data-action="camera"]', card);
      const galleryBtn = $('[data-action="gallery"]', card);
      const removeBtn = $('[data-action="remove"]', card);
      const labelInput = $("[data-photo-label]", card);

      if (thumb) {
        thumb.addEventListener("click", (e) => {
          e.preventDefault();
          if (photos[index]) openPhotoAdjust(index, photos[index], { existing: true });
          else openPhotoSourceDialog(index);
        });
      }
      input.addEventListener("click", () => {
        // Clear before the picker opens so the same file can be chosen again.
        input.value = "";
      });
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (file) await handlePhotoFile(index, file);
        input.value = "";
      });
      if (cameraInput) {
        cameraInput.addEventListener("click", () => { cameraInput.value = ""; });
        cameraInput.addEventListener("change", async () => {
          const file = cameraInput.files && cameraInput.files[0];
          if (file) await handlePhotoFile(index, file);
          cameraInput.value = "";
        });
      }
      if (cameraBtn && cameraInput) {
        cameraBtn.addEventListener("click", () => cameraInput.click());
      }
      if (galleryBtn) {
        galleryBtn.addEventListener("click", () => input.click());
      }

      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        photos[index] = null;
        draftDirty = true;
        renderPhotosForm();
        renderPaper();
        renderReview();
        schedulePhotoSave();
        scheduleSave();
        showToast("Foto removida.");
      });

      labelInput.addEventListener("input", () => {
        photoLabels[index] = labelInput.value;
        draftDirty = true;
        setText(`paperPhotoLabel${index}`, labelInput.value.trim() || DEFAULT_LABELS[index]);
        schedulePhotoSave();
        scheduleSave();
      });

      ["dragenter", "dragover"].forEach((evt) => {
        wrap.addEventListener(evt, (e) => {
          e.preventDefault();
          thumb.classList.add("dragover");
        });
      });
      ["dragleave", "drop"].forEach((evt) => {
        wrap.addEventListener(evt, (e) => {
          e.preventDefault();
          thumb.classList.remove("dragover");
        });
      });
      wrap.addEventListener("drop", (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) handlePhotoFile(index, file);
      });
    });
  }

  /* ---------------- signature ---------------- */

  function trimTransparentCanvas(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return canvas;
    const pad = Math.round(Math.min(width, height) * 0.02) + 2;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const outCtx = out.getContext("2d");
    if (!outCtx) return canvas;
    outCtx.drawImage(canvas, minX, minY, w, h, 0, 0, w, h);
    return out;
  }

  async function processSignature(file) {
    const decoded = await decodePhoto(file);
    try {
      const { image, width, height } = decoded;
      const maxW = 1100;
      const scale = Math.min(1, maxW / width);
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no-canvas");
      ctx.drawImage(image, 0, 0, w, h);

      // Turn the light paper background transparent so the signature sits
      // cleanly on top of the laudo, even when it comes from a photo/scan.
      const imageData = ctx.getImageData(0, 0, w, h);
      const px = imageData.data;
      for (let i = 0; i < px.length; i += 4) {
        const alpha = px[i + 3];
        if (alpha < 8) { px[i + 3] = 0; continue; }
        const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        let a = 255;
        if (lum >= 245) a = 0;
        else if (lum >= 205) a = Math.round(((245 - lum) / 40) * 255);
        px[i + 3] = Math.round(alpha * (a / 255));
      }
      ctx.putImageData(imageData, 0, 0);
      const trimmed = trimTransparentCanvas(canvas);
      return trimmed.toDataURL("image/png");
    } finally {
      decoded.cleanup();
    }
  }

  function renderSignatureUI() {
    const home = $("#signaturePreview");
    if (home) {
      home.innerHTML = signatureData
        ? `<img src="${signatureData}" alt="Assinatura salva">`
        : `<span class="sig-empty">Nenhuma assinatura salva ainda</span>`;
    }

    const dlgImg = $("#signatureDialogPreview");
    const dlgEmpty = $("#signatureDialogEmpty");
    if (dlgImg) {
      if (signatureData) {
        dlgImg.src = signatureData;
        dlgImg.hidden = false;
      } else {
        dlgImg.removeAttribute("src");
        dlgImg.hidden = true;
      }
    }
    if (dlgEmpty) dlgEmpty.hidden = !!signatureData;
    const rmHome = $("#signatureRemoveBtn");
    if (rmHome) rmHome.hidden = !signatureData;
    const rmDialog = $("#signatureDialogRemove");
    if (rmDialog) rmDialog.hidden = !signatureData;

    applySignatureToPaper();
    renderReceipt();
  }

  async function handleSignatureFile(file) {
    if (!file) return;
    const type = (file.type || "").toLowerCase();
    const looksImage = type.startsWith("image/") || /\.(jpe?g|png|webp|bmp|heic|heif|avif)$/i.test(file.name || "");
    if (!looksImage) {
      showToast("Escolha uma imagem da assinatura.", "error");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast("A imagem é muito grande. Use uma com menos de 20 MB.", "error");
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await processSignature(file);
      signatureData = dataUrl;
      await idb.set(SIGNATURE_KEY, dataUrl);
      renderSignatureUI();
      renderPaper();
      cloudQueue("settings", () => ({ company, signature: signatureData }));
      showToast("Assinatura salva neste aparelho.");
    } catch {
      showToast("Não foi possível usar esta imagem. Tente outra foto ou PNG.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function removeSignature() {
    signatureData = "";
    await idb.del(SIGNATURE_KEY);
    renderSignatureUI();
    renderPaper();
    cloudQueue("settings", () => ({ company, signature: signatureData }));
    showToast("Assinatura removida.");
  }

  /* ---------------- drawn signature ---------------- */

  let signaturePadClear = () => {};

  function setupSignaturePad() {
    const canvas = $("#signaturePad");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const wrap = $("#signaturePadWrap");
    let drawing = false;
    let hasInk = false;

    const clear = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasInk = false;
      if (wrap) wrap.classList.remove("has-ink");
    };

    const sizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round((rect.height || 200) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        clear();
      }
    };

    const point = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * canvas.height
      };
    };

    const strokeStart = (event) => {
      event.preventDefault();
      sizeCanvas();
      drawing = true;
      try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
      const p = point(event);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(2.5, canvas.width * 0.006);
      ctx.strokeStyle = "#0a2a3a";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 0.1, p.y + 0.1);
      ctx.stroke();
      hasInk = true;
      if (wrap) wrap.classList.add("has-ink");
    };

    const strokeMove = (event) => {
      if (!drawing) return;
      event.preventDefault();
      const coalesced = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
      const events = coalesced && coalesced.length ? coalesced : [event];
      events.forEach((ev) => {
        const p = point(ev);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      });
    };

    const strokeEnd = () => { drawing = false; };

    canvas.addEventListener("pointerdown", strokeStart);
    canvas.addEventListener("pointermove", strokeMove);
    canvas.addEventListener("pointerup", strokeEnd);
    canvas.addEventListener("pointerleave", strokeEnd);
    canvas.addEventListener("pointercancel", strokeEnd);

    signaturePadClear = () => {
      sizeCanvas();
      clear();
    };

    const clearBtn = $("#signaturePadClear");
    if (clearBtn) clearBtn.addEventListener("click", () => signaturePadClear());

    const saveBtn = $("#signaturePadSave");
    if (saveBtn) {
      saveBtn.addEventListener("click", async () => {
        if (!hasInk) {
          showToast("Desenhe a assinatura antes de salvar.", "error");
          return;
        }
        try {
          signatureData = trimTransparentCanvas(canvas).toDataURL("image/png");
          await idb.set(SIGNATURE_KEY, signatureData);
          renderSignatureUI();
          renderPaper();
          cloudQueue("settings", () => ({ company, signature: signatureData }));
          clear();
          showToast("Assinatura salva neste aparelho.");
        } catch {
          showToast("Não foi possível salvar a assinatura. Tente novamente.", "error");
        }
      });
    }

    window.addEventListener("resize", () => {
      if (els.signatureDialog.open) sizeCanvas();
    });
  }

  /* ---------------- archive ---------------- */

  function loadArchive() {
    laudos = readJSON(LAUDOS_KEY, []);
    recibos = readJSON(RECIBOS_KEY, []);
    orcamentos = readJSON(ORCAMENTOS_KEY, []);
    termos = readJSON(TERMOS_KEY, []);
    clientes = readJSON(CLIENTES_KEY, []);
    agenda = readJSON(AGENDA_KEY, []);
    finances = readJSON(FINANCE_KEY, []);
    if (!Array.isArray(laudos)) laudos = [];
    if (!Array.isArray(recibos)) recibos = [];
    if (!Array.isArray(orcamentos)) orcamentos = [];
    if (!Array.isArray(termos)) termos = [];
    if (!Array.isArray(clientes)) clientes = [];
    if (!Array.isArray(agenda)) agenda = [];
    if (!Array.isArray(finances)) finances = [];
    laudos = laudos.filter((item) => item && item.id).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    recibos = recibos.filter((item) => item && item.id).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    orcamentos = orcamentos.filter((item) => item && item.id).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    termos = termos.filter((item) => item && item.id).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    clientes = clientes.filter((item) => item && item.id).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    agenda = agenda.filter((item) => item && item.id && item.date && item.time);
    finances = finances.filter((item) => item && item.id && item.amount);
    finances = finances.map((item) => {
      const category = financeCategoryName(item.category);
      return category === item.category ? item : { ...item, category };
    });
    finances.sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
    normalizeDocCityFields();
  }

  function loadImageFromSrc(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("thumb-load"));
      img.src = src;
    });
  }

  async function makeThumb(src) {
    if (!src) return "";
    try {
      const img = await loadImageFromSrc(src);
      const size = 180;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";
      ctx.fillStyle = "#eef5f8";
      ctx.fillRect(0, 0, size, size);
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size
      );
      return canvas.toDataURL("image/jpeg", 0.62);
    } catch {
      return "";
    }
  }

  function upsertCliente() {
    const name = (state.clientName || "").trim();
    if (!name) return;
    const existing = clientes.find((c) => norm(c.name) === norm(name));
    const rec = {
      id: existing ? existing.id : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      name,
      company: (state.clientCompany || "").trim(),
      cnpj: (state.clientCnpj || "").trim(),
      cep: (state.clientCep || "").trim(),
      address: (state.clientAddress || "").trim(),
      number: (state.clientNumber || "").trim(),
      complement: (state.clientComplement || "").trim(),
      neighborhood: (state.clientNeighborhood || "").trim(),
      city: (state.clientCity || "").trim(),
      email: (state.clientEmail || "").trim(),
      phone: (state.clientPhone || "").trim(),
      updatedAt: new Date().toISOString()
    };
    if (existing) clientes = clientes.map((c) => (c.id === existing.id ? rec : c));
    else clientes.unshift(rec);
    clientes.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    persistClientes();
    fillSavedClientSelect();
  }

  function upsertClienteFromReceipt() {
    const name = String(receipt.payerName || "").trim();
    if (!name) return;
    const existing = clientes.find((c) => norm(c.name) === norm(name));
    const rec = {
      id: existing ? existing.id : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      name,
      company: existing ? existing.company : "",
      cnpj: String(receipt.payerDoc || "").trim() || (existing ? existing.cnpj : ""),
      cep: String(receipt.payerCep || "").trim() || (existing ? existing.cep : ""),
      address: normalizeCityText(receipt.payerAddress || "").trim() || (existing ? existing.address : ""),
      number: String(receipt.payerNumber || "").trim() || (existing ? existing.number : ""),
      complement: existing ? existing.complement || "" : "",
      neighborhood: existing ? existing.neighborhood : "",
      city: existing ? existing.city : "",
      email: existing ? existing.email : "",
      phone: String(receipt.payerPhone || "").trim() || (existing ? existing.phone : ""),
      updatedAt: new Date().toISOString()
    };
    if (existing) clientes = clientes.map((c) => (c.id === existing.id ? rec : c));
    else clientes.unshift(rec);
    clientes.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    persistClientes();
    fillSavedClientSelect();
    fillReceiptClientSelect();
  }

  function bindReceiptForm() {
    ensureReceiptItems();
    Object.entries(RECEIPT_BIND).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = receipt[key] ?? "";
      el.classList.remove("invalid");
    });
    updateReciboPaymentUI(false);
    fillReceiptClientSelect();
    renderReceiptItemRows();
  }

  function fillReceiptClientSelect() {
    const sel = $("#reciboClientSelect");
    if (!sel) return;
    sel.innerHTML = `<option value="">Novo pagador</option>` + clientes
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join("");
    const match = clientes.find((c) => norm(c.name) === norm(receipt.payerName));
    sel.value = match ? match.id : "";
    syncClientPickerLabel("reciboClientSelect");
  }

  function renderReceiptPayerSummary() {
    const summary = $("#receiptPayerSummary");
    const fields = $("#receiptPayerFields");
    if (!summary || !fields) return;
    const collapsed = payerCollapsed && !!String(receipt.payerName || "").trim();
    summary.hidden = !collapsed;
    fields.hidden = collapsed;
    setText("receiptPayerSummaryName", String(receipt.payerName || "").trim() || "—");
    setText("receiptPayerSummaryDoc", [receipt.payerDoc, receipt.payerPhone].filter(Boolean).join(" · "));
    setText("receiptPayerSummaryAddress", receiptAddressWithNumber());
  }

  function updateReciboPaymentUI(focus = false) {    const wrap = $("#reciboPaymentCustomWrap");
    if (!wrap) return;
    const isOther = receipt.paymentMode === "Outro";
    wrap.hidden = !isOther;
    if (isOther && focus) {
      requestAnimationFrame(() => {
        const input = $("#reciboPaymentCustom");
        if (input) input.focus();
      });
    }
  }

  function focusReceiptField(id) {
    const input = document.getElementById(id);
    if (!input) return;
    input.classList.add("invalid");
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 220);
  }

  function validateRecibo() {
    $$(".invalid", els.reciboForm).forEach((el) => el.classList.remove("invalid"));
    if (body.classList.contains("preview-open")) closePreview();
    if (!String(receipt.payerName || "").trim()) {
      focusReceiptField("reciboPayerName");
      showToast("Informe o cliente/pagador do recibo.", "error");
      return false;
    }
    ensureReceiptItems();
    const items = receipt.items || [];
    const missingTitle = items.findIndex((item) => !String((item && item.title) || "").trim());
    if (missingTitle !== -1 || !items.length) {
      focusReceiptItemField(missingTitle === -1 ? 0 : missingTitle, ".receipt-item-title");
      showToast("Informe o serviço realizado.", "error");
      return false;
    }
    if (!(receiptTotalValue() > 0)) {
      focusReceiptItemField(0, ".receipt-item-unit");
      showToast("Informe o valor unitário do serviço.", "error");
      return false;
    }
    if (!String(receipt.date || "").trim()) {
      focusReceiptField("reciboDate");
      showToast("Defina a data do recibo.", "error");
      return false;
    }
    return true;
  }

  async function saveRecibo({ silent = false } = {}) {
    if (!validateRecibo()) return false;
    syncReceiptDerived();
    const isTeam = !!(teamEditing && teamEditing.kind === "recibos");
    const teamAuthorId = isTeam ? teamEditing.authorId : "";
    const existing = isTeam
      ? teamData.recibos.find((r) => r.id === currentReciboId && r.__authorId === teamAuthorId)
      : recibos.find((r) => r.id === currentReciboId);
    const now = new Date().toISOString();
    const id = currentReciboId || `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const rec = {
      id,
      number: String(receipt.number || "").trim(),
      date: receipt.date,
      payerName: String(receipt.payerName || "").trim(),
      amount: parseAmount(receipt.amount) ?? 0,
      amountText: formatBRL(receipt.amount) || "R$ 0,00",
      serviceTitle: String(receipt.serviceTitle || "").trim(),
      paymentMode: receiptPaymentText(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      state: { ...receipt, items: (receipt.items || []).map((item) => ({ ...item })) }
    };
    if (isTeam) {
      const saved = await saveTeamEditedItem("recibos", rec, { silent, authorId: teamAuthorId });
      if (!saved) return false;
      currentReciboId = id;
      renderReceipt();
      return true;
    }
    if (existing) recibos = recibos.map((item) => (item.id === id ? rec : item));
    else recibos.unshift(rec);
    recibos.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    bumpCounterFrom(rec.number);
    persistRecibos();
    currentReciboId = id;
    upsertClienteFromReceipt();
    renderHome();
    renderRecibos();
    renderClientes();
    renderReceipt();
    if (!silent) showToast("Recibo salvo.");
    return true;
  }

  function reciboCardHTML(rec) {
    const number = rec.number ? `Nº ${rec.number}` : "Recibo";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    const amount = rec.amountText || formatBRL(rec.amount) || "—";
    return `
      <article class="record-card recibo-card">
        <button type="button" class="record-main" data-open-recibo="${esc(rec.id)}">
          <span class="record-thumb recibo-thumb"><svg class="icon"><use href="#i-receipt"/></svg></span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.payerName || "Pagador não informado")}</strong>
            <span class="record-sub">${esc(rec.serviceTitle || "Serviço")}</span>
            <span class="record-foot"><span class="pill-soft pill-amount">${esc(amount)}</span><span class="record-link">Abrir <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
        <button type="button" class="record-del" data-del-recibo="${esc(rec.id)}" aria-label="Excluir recibo"><svg class="icon"><use href="#i-trash"/></svg></button>
      </article>`;
  }

  function focusServiceField(index = 0) {
    const input = $(`[data-service-title="${index}"]`, els.form) || $("[data-service-title]", els.form);
    if (!input) return;
    input.classList.add("invalid");
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 220);
  }

  function firstMissingServiceIndex() {
    if (!Array.isArray(state.services) || !state.services.length) return 0;
    const index = state.services.findIndex((svc) => !String((svc && svc.title) || "").trim());
    if (index !== -1) return index;
    return state.services.some((svc) => String((svc && svc.title) || "").trim()) ? -1 : 0;
  }

  async function saveLaudo({ silent = false } = {}) {
    if (!String(state.clientName || "").trim()) {
      setStep(0);
      if (body.classList.contains("preview-open")) closePreview();
      focusField("clientName");
      showToast("Informe o nome do cliente para salvar.", "error");
      return false;
    }
    const missingService = firstMissingServiceIndex();
    if (missingService !== -1) {
      setStep(1);
      if (body.classList.contains("preview-open")) closePreview();
      focusServiceField(missingService);
      showToast("Informe o serviço oferecido.", "error");
      return false;
    }
    if (!String(state.laudoDate || "").trim()) {
      setStep(LAST_STEP);
      focusField("laudoDate");
      showToast("Defina a data do laudo.", "error");
      return false;
    }

    syncLaudoDerivedState(state);
    const isTeam = !!(teamEditing && teamEditing.kind === "laudos");
    const existing = isTeam
      ? teamData.laudos.find((l) => l.id === currentLaudoId && l.__authorId === teamEditing.authorId)
      : laudos.find((l) => l.id === currentLaudoId);
    const now = new Date().toISOString();
    const id = currentLaudoId || `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const thumb = await makeThumb(photos.find(Boolean));
    const rec = {
      id,
      number: (state.laudoNumber || "").trim(),
      date: state.laudoDate,
      clientName: (state.clientName || "").trim(),
      clientCity: (state.clientCity || "").trim(),
      serviceTitle: (state.serviceTitle || "").trim(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      state: JSON.parse(JSON.stringify(state)),
      photoLabels: photoLabels.slice(),
      photoCount: photos.filter(Boolean).length,
      thumb
    };
    if (isTeam) {
      const canPushPhotos = teamEditing.photosLoaded !== false || photos.some(Boolean);
      return saveTeamEditedItem("laudos", rec, {
        silent,
        photos: canPushPhotos ? photos.slice() : null,
        photoLabels: canPushPhotos ? photoLabels.slice() : null,
        authorId: teamEditing.authorId
      });
    }

    if (existing) laudos = laudos.map((item) => (item.id === id ? rec : item));
    else laudos.unshift(rec);
    laudos.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    persistLaudos();

    await idb.set(`laudo:${id}`, { photos: photos.slice(), photoLabels: photoLabels.slice() });
    cloudPushPhotos(id);
    currentLaudoId = id;
    draftDirty = false;
    saveDraft();
    upsertCliente();
    renderHome();
    renderLaudos();
    renderClientes();
    if (!silent) showToast("Laudo salvo.");
    return true;
  }

  function clientLaudoCount(client) {
    const key = norm(client.name);
    return laudos.filter((l) => norm(l.clientName || (l.state && l.state.clientName)) === key).length;
  }

  /* ---------------- lists ---------------- */

  function laudoCardHTML(rec) {
    const number = rec.number ? `Nº ${rec.number}` : "Laudo";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    const thumb = rec.thumb
      ? `<img src="${rec.thumb}" alt="" loading="lazy" />`
      : `<svg class="icon"><use href="#i-file"/></svg>`;
    const photosLabel = rec.photoCount ? `${rec.photoCount} foto${rec.photoCount > 1 ? "s" : ""}` : "Sem fotos";
    return `
      <article class="record-card laudo-card">
        <button type="button" class="record-main" data-open-laudo="${esc(rec.id)}">
          <span class="record-thumb">${thumb}</span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.clientName || "Cliente não informado")}</strong>
            <span class="record-sub">${esc(rec.serviceTitle || "Serviço")}</span>
            <span class="record-foot"><span class="pill-soft">${esc(photosLabel)}</span><span class="record-link">Abrir <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
        <button type="button" class="record-del" data-del-laudo="${esc(rec.id)}" aria-label="Excluir laudo"><svg class="icon"><use href="#i-trash"/></svg></button>
      </article>`;
  }

  function clienteCardHTML(client) {
    const initials = String(client.name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
    const count = clientLaudoCount(client);
    const meta = [client.phone, client.city].filter(Boolean).join(" · ");
    return `
      <article class="record-card client-card">
        <button type="button" class="client-main" data-open-client="${esc(client.id)}">
          <span class="client-avatar">${esc(initials || "?")}</span>
          <span class="record-body">
            <strong class="record-title">${esc(client.name)}</strong>
            <span class="record-sub">${esc(meta || "Sem telefone ou cidade")}</span>
            <span class="record-foot"><span class="pill-soft">${count} laudo${count === 1 ? "" : "s"}</span><span class="record-link">Ver histórico <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
        <div class="client-actions">
          <button type="button" class="client-action" data-edit-client="${esc(client.id)}" aria-label="Editar cliente" title="Editar cliente"><svg class="icon"><use href="#i-pen"/></svg></button>
          <button type="button" class="client-action danger" data-del-client="${esc(client.id)}" aria-label="Excluir cliente" title="Excluir cliente"><svg class="icon"><use href="#i-trash"/></svg></button>
        </div>
      </article>`;
  }

  function emptyStateHTML({ icon, title, text, action = false, actionLabel = "Novo laudo", actionAttr = "data-new-laudo" }) {
    const actionHtml = action
      ? `<button type="button" class="btn btn-primary btn-sm" ${actionAttr}><svg class="icon"><use href="#i-plus"/></svg><span>${esc(actionLabel)}</span></button>`
      : "";
    return `
      <div class="empty-state">
        <span class="empty-icon"><svg class="icon"><use href="#${icon}"/></svg></span>
        <strong>${esc(title)}</strong>
        <p>${esc(text)}</p>
        ${actionHtml}
      </div>`;
  }

  function renderHome() {
    setText("homeLaudosCount", String(laudos.length));
    setText("homeRecibosCount", String(recibos.length));
    setText("homeOrcamentosCount", String(orcamentos.length));
    setText("homeClientesCount", String(clientes.length));
    setText("homeTermosCount", String(termos.length));

    if (homeCollectionKind && $("#homeCollectionDialog") && $("#homeCollectionDialog").open) {
      renderHomeCollectionDialog();
    }

    renderHomeAgenda();
    renderHomeFinance();
    renderHomeTeam();
    wireTeamUI();
    renderDraftBanner();
    renderSignatureUI();
    fillAgendaClientSelect();
  }

  /* ---------------- busca global da home ---------------- */

  function homeSearchTokens(query) {
    return norm(query || "")
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean)
      .map((token) => ({ norm: token, compact: token.replace(/[^a-z0-9]/g, "") }))
      .filter((token) => token.norm || token.compact);
  }

  function homeSearchItemMatches(text, tokens) {
    const hayNorm = norm(text);
    if (!hayNorm || !tokens.length) return false;
    let hayCompact = "";
    for (const token of tokens) {
      if (token.norm && hayNorm.includes(token.norm)) continue;
      if (!token.compact || token.compact.length < 2) return false;
      if (!hayCompact) hayCompact = hayNorm.replace(/[^a-z0-9]/g, "");
      if (!hayCompact.includes(token.compact)) return false;
    }
    return true;
  }

  function buildHomeSearchGroups(query) {
    const tokens = homeSearchTokens(query);
    if (!tokens.length) return [];
    const limit = 5;
    const laudoItems = [];
    laudos.forEach((rec) => {
      const st = rec.state || {};
      const text = [
        rec.number, rec.clientName, st.clientName, st.clientCnpj, st.clientPhone, st.clientEmail,
        st.propertyId, st.serviceTitle, st.report, st.clientAddress, st.clientNumber,
        st.clientComplement, st.clientNeighborhood, st.clientCity, st.laudoDate, rec.date
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const client = String(rec.clientName || st.clientName || "").trim();
      const sub = [
        formatDateBR(rec.date),
        rec.serviceTitle || st.serviceTitle,
        st.propertyId ? `Imóvel ${st.propertyId}` : ""
      ].filter(Boolean).join(" · ");
      laudoItems.push({
        type: "laudo",
        id: rec.id,
        icon: "i-file",
        tone: "is-laudo",
        title: `Laudo${rec.number ? ` Nº ${rec.number}` : ""}${client ? ` · ${client}` : ""}`,
        sub: sub || "Laudo"
      });
    });

    const reciboItems = [];
    recibos.forEach((rec) => {
      const st = rec.state || {};
      const itemTitles = Array.isArray(st.items)
        ? st.items.map((item) => (item && item.title) || "").filter(Boolean).join(" ")
        : "";
      const text = [
        rec.number, rec.payerName, st.payerName, st.payerDoc, st.payerPhone, st.payerAddress,
        st.payerCep, st.city, rec.serviceTitle, st.serviceTitle, itemTitles, rec.paymentMode,
        st.paymentMode, rec.amountText, rec.amount, st.amount
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const payer = String(rec.payerName || st.payerName || "").trim();
      const sub = [
        formatDateBR(rec.date),
        rec.serviceTitle || st.serviceTitle,
        rec.amountText || formatBRL(rec.amount)
      ].filter(Boolean).join(" · ");
      reciboItems.push({
        type: "recibo",
        id: rec.id,
        icon: "i-receipt",
        tone: "is-recibo",
        title: `Recibo${rec.number ? ` Nº ${rec.number}` : ""}${payer ? ` · ${payer}` : ""}`,
        sub: sub || "Recibo"
      });
    });

    const budgetItems = [];
    orcamentos.forEach((rec) => {
      const st = rec.state || {};
      const itemTitles = Array.isArray(st.items)
        ? st.items.map((item) => (item && item.description) || "").filter(Boolean).join(" ")
        : "";
      const text = [
        rec.number, rec.clientName, st.clientName, st.clientDoc, st.clientEmail, st.clientPhone,
        st.clientAddress, st.clientCity, rec.serviceSummary, itemTitles, rec.totalText,
        rec.total, st.notes, rec.date
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const client = String(rec.clientName || st.clientName || "").trim();
      const sub = [
        formatDateBR(rec.date),
        rec.serviceSummary || itemTitles,
        rec.totalText || formatBRL(rec.total)
      ].filter(Boolean).join(" · ");
      budgetItems.push({
        type: "orcamento",
        id: rec.id,
        icon: "i-clipboard",
        tone: "is-orcamento",
        title: `Orçamento${rec.number ? ` Nº ${rec.number}` : ""}${client ? ` · ${client}` : ""}`,
        sub: sub || "Orçamento"
      });
    });

    const termoItems = [];
    termos.forEach((rec) => {
      const st = rec.state || {};
      const text = [
        rec.number, rec.clientName, st.clientName, st.clientDoc, st.clientPhone,
        st.clientAddress, rec.service, st.service, st.text, rec.date
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const client = String(rec.clientName || st.clientName || "").trim();
      const sub = [
        formatDateBR(rec.date),
        rec.service || st.service,
        "Termo de responsabilidade"
      ].filter(Boolean).join(" · ");
      termoItems.push({
        type: "termo",
        id: rec.id,
        icon: "i-shield",
        tone: "is-termo",
        title: `Termo${rec.number ? ` Nº ${String(rec.number).replace(/^(\d+)-(\d{4})$/, "$1/$2")}` : ""}${client ? ` · ${client}` : ""}`,
        sub: sub || "Termo"
      });
    });

    const clientItems = [];
    clientes.forEach((client) => {
      const text = [
        client.name, client.company, client.cnpj, client.phone, client.email, client.cep,
        client.address, client.number, client.complement, client.neighborhood, client.city
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const sub = [client.phone, client.cnpj, client.city].filter(Boolean).join(" · ") || "Cliente";
      clientItems.push({
        type: "cliente",
        id: client.id,
        icon: "i-users",
        tone: "is-cliente",
        title: client.name || "Cliente",
        sub
      });
    });

    const agendaItems = [];
    agenda.forEach((item) => {
      const text = [
        item.name, item.phone, item.service, item.address, item.number, item.complement,
        item.date, item.time, item.status, item.notes, formatDateBR(item.date)
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const when = [formatDateBR(item.date), item.time].filter(Boolean).join(" · ");
      const sub = [when, item.service, item.address].filter(Boolean).join(" · ") || "Compromisso";
      agendaItems.push({
        type: "agenda",
        id: item.id,
        icon: "i-calendar",
        tone: "is-agenda",
        title: item.name || "Compromisso",
        sub
      });
    });

    const financeItems = [];
    finances.forEach((item) => {
      if (!item) return;
      const text = [
        item.description, item.note, item.category, financeCategoryOf(item), item.clientName, item.date,
        formatDateBR(item.date), item.amount, formatBRL(item.amount), financeTypeLabel(item.type)
      ].join(" ");
      if (!homeSearchItemMatches(text, tokens)) return;
      const sub = [
        financeTypeLabel(item.type),
        financeCategoryOf(item),
        formatDateBR(item.date),
        formatBRL(item.amount),
        item.clientName,
        financeNoteOf(item)
      ].filter(Boolean).join(" · ");
      financeItems.push({
        type: "financeiro",
        id: item.id,
        icon: "i-wallet",
        tone: "is-finance",
        title: String(item.description || financeCategoryOf(item) || "Lançamento"),
        sub
      });
    });

    return [
      { label: "Laudos", items: laudoItems.slice(0, limit) },
      { label: "Recibos", items: reciboItems.slice(0, limit) },
      { label: "Orçamentos", items: budgetItems.slice(0, limit) },
      { label: "Termos", items: termoItems.slice(0, limit) },
      { label: "Clientes", items: clientItems.slice(0, limit) },
      { label: "Agenda", items: agendaItems.slice(0, limit) },
      { label: "Financeiro", items: financeItems.slice(0, limit) }
    ].filter((group) => group.items.length);
  }

  function positionHomeSearchPanel() {
    const box = $("#homeSearchBox");
    const panel = $("#homeSearchPanel");
    if (!box || !panel || panel.hidden) return;
    const r = box.getBoundingClientRect();
    const margin = 12;
    const vw = document.documentElement.clientWidth;
    const width = Math.min(Math.max(r.width, 260), vw - margin * 2);
    const left = Math.min(Math.max(r.left, margin), Math.max(margin, vw - margin - width));
    if (r.bottom < -8 || r.top > window.innerHeight) {
      panel.hidden = true;
      return;
    }
    panel.style.left = `${Math.round(left)}px`;
    panel.style.width = `${Math.round(width)}px`;
    panel.style.top = `${Math.round(r.bottom + 8)}px`;
  }

  function renderHomeSearch(query) {
    const panel = $("#homeSearchPanel");
    const clearBtn = $("#homeSearchClear");
    const q = String(query || "").trim();
    if (clearBtn) clearBtn.hidden = !q;
    if (!panel) return;
    if (!q) {
      panel.hidden = true;
      panel.innerHTML = "";
      return;
    }
    const groups = buildHomeSearchGroups(q);
    const total = groups.reduce((sum, group) => sum + group.items.length, 0);
    if (!total) {
      panel.innerHTML = `<div class="d2-search-empty"><strong>Nenhum resultado</strong><span>Nada encontrado para “${esc(q)}”. Tente nome, número, matrícula ou telefone.</span></div>`;
    } else {
      panel.innerHTML = groups.map((group) => `
        <div class="d2-search-group">
          <div class="d2-search-group-title"><span>${esc(group.label)}</span><span>${group.items.length}</span></div>
          ${group.items.map((item) => `
            <button type="button" class="d2-search-item" data-search-type="${esc(item.type)}" data-search-id="${esc(item.id)}" role="option">
              <span class="d2-search-item-ico ${item.tone}"><svg class="ic"><use href="#${item.icon}"/></svg></span>
              <span class="d2-search-item-body"><strong>${esc(item.title)}</strong><small>${esc(item.sub)}</small></span>
              <span class="d2-search-item-go"><svg class="ic"><use href="#i-chevron-right"/></svg></span>
            </button>`).join("")}
        </div>`).join("");
    }
    panel.hidden = false;
    positionHomeSearchPanel();
  }

  function homeSearchFieldText(el) {
    return String((el && el.textContent) || "").replace(/\s+/g, " ");
  }

  function closeHomeSearch({ clear = true } = {}) {
    const panel = $("#homeSearchPanel");
    if (panel) {
      panel.hidden = true;
      panel.innerHTML = "";
    }
    if (clear) {
      const input = $("#homeSearchInput");
      if (input) {
        input.textContent = "";
        input.blur();
      }
      const clearBtn = $("#homeSearchClear");
      if (clearBtn) clearBtn.hidden = true;
    }
  }

  function openHomeSearchResult(type, id) {
    closeHomeSearch();
    if (type === "laudo") openLaudo(id);
    else if (type === "recibo") openRecibo(id);
    else if (type === "orcamento") openOrcamento(id);
    else if (type === "termo") openTermo(id);
    else if (type === "cliente") openClientBank(id);
    else if (type === "agenda") openAgendaDetail(id);
    else if (type === "financeiro") openFinanceDialog({ id });
  }

  function wireHomeSearch() {
    const input = $("#homeSearchInput");
    const clearBtn = $("#homeSearchClear");
    const panel = $("#homeSearchPanel");
    if (input) {
      let searchTimer = 0;
      input.addEventListener("input", () => {
        let value = homeSearchFieldText(input);
        if (value.startsWith(" ")) value = value.trimStart();
        if (!value) {
          if (input.innerHTML) input.innerHTML = "";
        } else if (input.textContent !== value) {
          input.textContent = value;
        }
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => renderHomeSearch(value), 70);
      });
      input.addEventListener("focus", () => {
        const value = homeSearchFieldText(input).trim();
        if (value) renderHomeSearch(value);
      });
      input.addEventListener("paste", (e) => {
        e.preventDefault();
        const raw = (e.clipboardData || window.clipboardData).getData("text") || "";
        const clean = raw.replace(/\s+/g, " ");
        const current = homeSearchFieldText(input);
        const next = `${current}${clean}`.slice(0, 120);
        input.textContent = next;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeHomeSearch();
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          const first = panel && !panel.hidden ? panel.querySelector(".d2-search-item") : null;
          if (first) first.click();
        }
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        closeHomeSearch();
        const field = $("#homeSearchInput");
        if (field) field.focus();
      });
    }
    if (panel) {
      panel.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-search-type]");
        if (!btn) return;
        e.preventDefault();
        openHomeSearchResult(btn.dataset.searchType, btn.dataset.searchId);
      });
    }
    window.addEventListener("resize", positionHomeSearchPanel);
    window.addEventListener("scroll", positionHomeSearchPanel, { passive: true });
  }

  function renderHomeCollectionDialog() {
    const configs = {
      laudos: {
        title: "Laudos",
        icon: "i-file",
        one: "laudo",
        many: "laudos",
        items: laudos,
        card: laudoCardHTML,
        emptyTitle: "Nenhum laudo ainda",
        emptyText: "Crie o primeiro laudo e ele aparece aqui, salvo neste aparelho."
      },
      recibos: {
        title: "Recibos",
        icon: "i-receipt",
        one: "recibo",
        many: "recibos",
        items: recibos,
        card: reciboCardHTML,
        emptyTitle: "Nenhum recibo ainda",
        emptyText: "Emita um recibo de pagamento em poucos campos."
      },
      orcamentos: {
        title: "Orçamentos",
        icon: "i-tag",
        one: "orçamento",
        many: "orçamentos",
        items: orcamentos,
        card: budgetCardHTML,
        emptyTitle: "Nenhum orçamento ainda",
        emptyText: "Crie a primeira proposta e ela aparece aqui, salva neste aparelho."
      },
      clientes: {
        title: "Clientes",
        icon: "i-users",
        one: "cliente",
        many: "clientes",
        items: clientes,
        card: clienteCardHTML,
        emptyTitle: "Nenhum cliente salvo",
        emptyText: "O cliente é salvo automaticamente quando você salva um laudo."
      }
    };
    const config = configs[homeCollectionKind];
    if (!config) return;
    const total = config.items.length;
    setText("homeCollectionTitle", config.title);
    setText("homeCollectionText", total
      ? `${total} ${total === 1 ? config.one : config.many} ${total === 1 ? "salvo" : "salvos"} neste aparelho.`
      : `Nenhum ${config.one} salvo neste aparelho.`);
    const icon = $("#homeCollectionIcon");
    if (icon) icon.setAttribute("href", `#${config.icon}`);
    const list = $("#homeCollectionList");
    if (list) {
      list.innerHTML = total
        ? config.items.map((item) => config.card(item)).join("")
        : emptyStateHTML({
            icon: config.icon,
            title: config.emptyTitle,
            text: config.emptyText,
            action: false
          });
    }
    const area = $("#homeCollectionArea");
    if (area) {
      area.innerHTML = `<span>Abrir área de ${config.many}</span><svg class="icon"><use href="#i-arrow-right"/></svg>`;
    }
  }

  function openHomeCollection(kind) {
    if (!["laudos", "recibos", "orcamentos", "clientes"].includes(kind)) return;
    homeCollectionKind = kind;
    renderHomeCollectionDialog();
    openDialog($("#homeCollectionDialog"));
  }

  function closeHomeCollection() {
    const dialog = $("#homeCollectionDialog");
    if (dialog && dialog.open) dialog.close();
    homeCollectionKind = "";
    body.classList.remove("modal-open");
  }

  function openHomeCollectionArea() {
    const kind = homeCollectionKind;
    closeHomeCollection();
    if (kind) navigate(kind);
  }

  function renderLaudos() {
    const list = $("#laudosList");
    if (!list) return;
    const query = norm($("#laudosSearch") ? $("#laudosSearch").value : "");
    const filtered = laudos.filter((rec) => {
      if (!query) return true;
      return norm(`${rec.number} ${rec.clientName} ${rec.serviceTitle} ${rec.clientCity}`).includes(query);
    });
    setText("laudosCount", `${filtered.length} laudo${filtered.length === 1 ? "" : "s"}`);
    list.innerHTML = filtered.length
      ? filtered.map(laudoCardHTML).join("")
      : emptyStateHTML({
          icon: "i-search",
          title: query ? "Nada encontrado" : "Nenhum laudo ainda",
          text: query ? "Tente outro nome, número ou serviço." : "Toque em Novo laudo para começar.",
          action: !query
        });
    renderLaudosTeam(query);
  }

  function renderRecibos() {
    const list = $("#recibosList");
    if (!list) return;
    const query = norm($("#recibosSearch") ? $("#recibosSearch").value : "");
    const filtered = recibos.filter((rec) => {
      if (!query) return true;
      return norm(`${rec.number} ${rec.payerName} ${rec.serviceTitle} ${rec.amountText}`).includes(query);
    });
    setText("recibosCount", `${filtered.length} recibo${filtered.length === 1 ? "" : "s"}`);
    list.innerHTML = filtered.length
      ? filtered.map(reciboCardHTML).join("")
      : emptyStateHTML({
          icon: "i-receipt",
          title: query ? "Nada encontrado" : "Nenhum recibo ainda",
          text: query ? "Tente outro pagador, número ou serviço." : "Toque em Novo recibo para começar.",
          action: !query,
          actionLabel: "Novo recibo",
          actionAttr: "data-new-receipt"
        });
    renderRecibosTeam(query);
  }

  /* ---------------- orçamentos ---------------- */

  function budgetQty(item) {
    const raw = String(item && item.qty != null ? item.qty : "1").replace(",", ".").replace(/[^\d.]/g, "");
    const n = parseFloat(raw);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function budgetLineTotal(item) {
    const unit = parseAmount(item && item.unit);
    if (unit === null) return 0;
    return budgetQty(item) * unit;
  }

  function budgetSubtotalValue() {
    return (budget.items || []).reduce((sum, item) => sum + budgetLineTotal(item), 0);
  }

  function budgetDiscountValue() {
    const value = parseAmount(budget.discount);
    return value && value > 0 ? value : 0;
  }

  function budgetTotalValue() {
    return Math.max(0, budgetSubtotalValue() - Math.min(budgetDiscountValue(), budgetSubtotalValue()));
  }

  function budgetDocLabel() {
    const digits = String(budget.clientDoc || "").replace(/\D/g, "");
    if (digits.length > 11) return "CNPJ";
    if (digits.length === 11) return "CPF";
    return "CPF/CNPJ";
  }

  function budgetYear() {
    return new Date().getFullYear();
  }

  function nextBudgetNumber() {
    let seq = parseInt(safeStorageGet(BUDGET_COUNTER_KEY) || "", 10);
    if (!Number.isFinite(seq) || seq < 1) {
      seq = 1;
      orcamentos.forEach((rec) => {
        const match = String(rec.number || "").match(/^(\d+)/);
        if (match) seq = Math.max(seq, parseInt(match[1], 10) + 1);
      });
    }
    return `${String(seq).padStart(3, "0")}-${budgetYear()}`;
  }

  function bumpBudgetCounterFrom(number) {
    const match = String(number || "").match(/^(\d+)/);
    if (!match) return;
    const seq = parseInt(match[1], 10);
    const current = parseInt(safeStorageGet(BUDGET_COUNTER_KEY) || "0", 10) || 0;
    if (!Number.isFinite(current) || seq >= current) {
      safeStorageSet(BUDGET_COUNTER_KEY, String(seq + 1));
    }
  }

  function budgetCardHTML(rec) {
    const number = rec.number ? `Nº ${rec.number}` : "Orçamento";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    const amount = rec.totalText || formatBRL(rec.total) || "—";
    return `
      <article class="record-card budget-card">
        <button type="button" class="record-main" data-open-orcamento="${esc(rec.id)}">
          <span class="record-thumb budget-thumb"><svg class="icon"><use href="#i-tag"/></svg></span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.clientName || "Cliente não informado")}</strong>
            <span class="record-sub">${esc(rec.serviceSummary || "Serviço")}</span>
            <span class="record-foot"><span class="pill-soft pill-budget">${esc(amount)}</span><span class="record-link">Abrir <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
        <button type="button" class="record-del" data-del-orcamento="${esc(rec.id)}" aria-label="Excluir orçamento"><svg class="icon"><use href="#i-trash"/></svg></button>
      </article>`;
  }

  function renderOrcamentos() {
    const list = $("#orcamentosList");
    if (!list) return;
    const query = norm($("#orcamentosSearch") ? $("#orcamentosSearch").value : "");
    const filtered = orcamentos.filter((rec) => {
      if (!query) return true;
      return norm(`${rec.number} ${rec.clientName} ${rec.serviceSummary} ${rec.totalText}`).includes(query);
    });
    setText("orcamentosCount", `${filtered.length} orçamento${filtered.length === 1 ? "" : "s"}`);
    list.innerHTML = filtered.length
      ? filtered.map(budgetCardHTML).join("")
      : emptyStateHTML({
          icon: "i-tag",
          title: query ? "Nada encontrado" : "Nenhum orçamento ainda",
          text: query ? "Tente outro cliente, número ou serviço." : "Toque em Novo orçamento para começar.",
          action: !query,
          actionLabel: "Novo orçamento",
          actionAttr: "data-new-orcamento"
        });
    renderOrcamentosTeam(query);
  }

  function fillBudgetClientSelect() {
    const sel = $("#budgetClientSelect");
    if (!sel) return;
    sel.innerHTML = `<option value="">Novo cliente</option>` + clientes
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join("");
    const match = clientes.find((c) => c.id === budget.clientId)
      || clientes.find((c) => norm(c.name) === norm(budget.clientName));
    sel.value = match ? match.id : "";
    syncClientPickerLabel("budgetClientSelect");
  }

  function applyClientToBudget(client) {
    if (!client) return;
    budget.clientId = client.id || "";
    budget.clientName = client.name || "";
    budget.clientCompany = client.company || "";
    budget.clientDoc = client.cnpj || "";
    budget.clientAddress = [client.address, client.number, client.complement, client.neighborhood]
      .filter(Boolean)
      .join(", ");
    budget.clientCity = client.city || "";
    budget.clientEmail = client.email || "";
    budget.clientPhone = client.phone || "";
  }

  function renderBudgetItemRows() {
    const box = $("#budgetItems");
    if (!box) return;
    box.innerHTML = (budget.items || []).map((item, index) => `
      <div class="budget-item" data-budget-item="${index}">
        <input class="budget-item-desc" data-budget-field="description" type="text" maxlength="120" value="${esc(item.description)}" placeholder="Descrição do serviço" aria-label="Descrição do serviço" />
        <input class="budget-item-qty" data-budget-field="qty" type="text" inputmode="numeric" maxlength="6" value="${esc(item.qty)}" placeholder="1" aria-label="Quantidade" />
        <input class="budget-item-unit" data-budget-field="unit" data-money type="text" inputmode="numeric" maxlength="18" value="${esc(formatMoneyStored(item.unit))}" placeholder="R$ 0,00" aria-label="Valor unitário" autocomplete="off" />
        <span class="budget-item-total">${formatBRL(budgetLineTotal(item)) || "R$ 0,00"}</span>
        <button type="button" class="budget-item-remove" data-budget-remove="${index}" aria-label="Remover serviço" ${(budget.items || []).length <= 1 ? "disabled" : ""}><svg class="icon"><use href="#i-trash"/></svg></button>
      </div>
    `).join("");
  }

  function updateBudgetRowTotals() {
    $$(".budget-item", $("#budgetItems") || document).forEach((row) => {
      const index = Number(row.dataset.budgetItem);
      const item = budget.items[index];
      const out = $(".budget-item-total", row);
      if (out) out.textContent = formatBRL(budgetLineTotal(item)) || "R$ 0,00";
    });
    const subtotal = budgetSubtotalValue();
    const discount = Math.min(budgetDiscountValue(), subtotal);
    setText("budgetTotalLive", formatBRL(Math.max(0, subtotal - discount)) || "R$ 0,00");
  }

  function budgetModelPaperHTML() {
    return `
      <header class="budget-head">
        <div class="budget-logo-wrap"><img class="doc-logo" src="assets/logo.jpg" alt="" /></div>
        <div class="budget-company">
          <div class="budget-company-name" id="budgetCompanyName"></div>
          <div class="budget-company-line" id="budgetCompanyLine2"></div>
          <div class="budget-company-line" id="budgetCompanyAddress"></div>
          <div class="budget-tagline" id="budgetTagline"></div>
        </div>
        <div class="budget-head-right">
          <div class="budget-head-date" id="budgetDateTop"></div>
          <div id="budgetCompanyEmail"></div>
          <div id="budgetCompanyPhone"></div>
        </div>
      </header>
      <div class="budget-title-band">
        <div class="budget-title" id="budgetNumberPaper"></div>
        <div class="budget-title-validity" id="budgetValidityPreview"></div>
      </div>
      <section class="budget-sec">
        <div class="budget-sec-head"><span class="budget-sec-n">1.</span> Cliente e local do serviço</div>
        <div class="budget-info-table">
          <div class="budget-info-row client-row">
            <div class="budget-info-cell label">Cliente</div>
            <div class="budget-info-cell value"><span id="budgetClientName">—</span><span class="budget-client-company" id="budgetClientCompany"></span></div>
            <div class="budget-info-cell label" id="budgetClientDocLabel">CNPJ</div>
            <div class="budget-info-cell value tabular" id="budgetClientDoc">—</div>
          </div>
          <div class="budget-info-row address-row">
            <div class="budget-info-cell label">Endereço</div>
            <div class="budget-info-cell value" id="budgetClientAddress">—</div>
          </div>
        </div>
      </section>
      <section class="budget-sec">
        <div class="budget-sec-head"><span class="budget-sec-n">2.</span> Escopo do serviço</div>
        <div class="budget-scope">
          <p>Serviço especializado de <strong>detecção e localização de vazamento de água</strong> na rede hidráulica, para identificar o ponto exato da ocorrência, minimizando quebras desnecessárias.</p>
          <ul>
            <li>Inspeção técnica da rede hidráulica e dos pontos de consumo;</li>
            <li>Testes de estanqueidade e verificação de pressão, quando aplicáveis;</li>
            <li>Localização por equipamentos eletrônicos de detecção acústica e/ou correlação;</li>
            <li>Marcação do ponto detectado e orientação técnica para o reparo.</li>
          </ul>
        </div>
      </section>
      <section class="budget-sec">
        <div class="budget-sec-head"><span class="budget-sec-n">3.</span> Investimento</div>
        <div class="budget-invest-table">
          <div class="budget-invest-head"><span>Item</span><span>Descrição</span><span>Valor</span></div>
          <div id="budgetItemsPreview" class="budget-invest-body"></div>
          <div class="budget-invest-total-row" id="budgetSubtotalRow" hidden>
            <span class="budget-invest-total-label">Subtotal</span>
            <strong id="budgetSubtotal">R$ 0,00</strong>
          </div>
          <div class="budget-invest-total-row budget-discount-row" id="budgetDiscountRow" hidden>
            <span class="budget-invest-total-label">Desconto</span>
            <strong id="budgetDiscountPreview">- R$ 0,00</strong>
          </div>
          <div class="budget-invest-grand-total">
            <span>VALOR TOTAL DA PROPOSTA</span>
            <strong id="budgetTotal">R$ 0,00</strong>
          </div>
        </div>
      </section>
      <section class="budget-sec">
        <div class="budget-sec-head"><span class="budget-sec-n">4.</span> Condições técnicas e comerciais</div>
        <ul class="budget-conditions">
          <li><strong>Ponto adicional:</strong> acima de 01 vazamento subterrâneo, adicional de <strong>30% por ponto extra</strong>, com aprovação prévia.</li>
          <li><strong>Reparo:</strong> não incluído; será orçado à parte após a detecção e avaliação do local.</li>
          <li><strong>Laudo técnico:</strong> fornecido após o reparo, para solicitação de abatimento junto à concessionária, quando aplicável.</li>
          <li><strong>Exclusões:</strong> reparo em tubulação de ferro, alvenaria, pisos, revestimentos, pintura e acabamentos.</li>
          <li><strong>Acesso:</strong> o cliente deve garantir acesso a registros, caixa d'água, hidrômetro e pontos de consumo.</li>
        </ul>
      </section>
      <section class="budget-sec">
        <div class="budget-sec-head"><span class="budget-sec-n">5.</span> Forma de pagamento</div>
        <div class="budget-payment-boxes" id="budgetPaymentPreview"></div>
        <p class="budget-payment-note">Condições de pagamento a confirmar no aceite da proposta.</p>
      </section>
      <section class="budget-sec budget-sec-notes" id="budgetNotesSection">
        <div class="budget-sec-head"><span class="budget-sec-n">6.</span> Informações adicionais</div>
        <div class="budget-notes-body" id="budgetNotes"></div>
      </section>
      <div class="doc-signature budget-signature">
        <div class="sign-date" id="budgetSignDate"></div>
        <div class="sign-image-wrap" id="budgetSignImageWrap" hidden>
          <img id="budgetSignature" alt="Assinatura do responsável" />
        </div>
        <div class="sign-line"></div>
        <div class="budget-sign-id" id="budgetSignIdentity"></div>
      </div>
      <div class="doc-footer budget-footer" id="budgetFooter"></div>`;
  }

  function ensureBudgetPaperMode() {
    const paper = $("#budgetPaper");
    if (!paper) return;
    if (!budgetClassicHTML) budgetClassicHTML = paper.innerHTML;
    const useModel = usesBudgetStandardModel();
    const mode = useModel ? "model" : "classic";
    if (budgetPaperMode !== mode) {
      if (mode === "model") {
        paper.classList.add("budget-model");
        paper.innerHTML = budgetModelPaperHTML();
      } else {
        paper.classList.remove("budget-model");
        paper.innerHTML = budgetClassicHTML;
      }
      budgetPaperMode = mode;
    }
    const field = $("#orcamentoPaymentField");
    if (field) field.hidden = !useModel;
  }

  function renderBudgetPreviewModel(fdate) {
    const companyName = companyDisplayName();
    setText("budgetCompanyName", companyName);
    const legal = String(company.legal || "").trim();
    const cnpj = String(company.cnpj || "").trim();
    const line2 = [legal, cnpj ? `CNPJ: ${cnpj}` : ""].filter(Boolean).join(" · ");
    setText("budgetCompanyLine2", line2);
    show($("#budgetCompanyLine2"), !!line2);

    const addr = String(company.address || "").trim();
    const neighborhood = String(company.neighborhood || "").trim();
    const companyCity = String(company.city || "").trim();
    const cep = String(company.cep || "").trim();
    let addressLine = [addr, neighborhood].filter(Boolean).join(" - ");
    if (companyCity) addressLine = addressLine ? `${addressLine}, ${companyCity}` : companyCity;
    if (cep) addressLine = addressLine ? `${addressLine} - CEP ${cep}` : `CEP ${cep}`;
    setText("budgetCompanyAddress", addressLine);
    show($("#budgetCompanyAddress"), !!addressLine);

    const tagline = String(company.tagline || "").trim();
    setText("budgetTagline", tagline);
    show($("#budgetTagline"), !!tagline);

    setText("budgetDateTop", fdate || "");
    const companyEmail = String(company.email || "").trim();
    setText("budgetCompanyEmail", companyEmail);
    show($("#budgetCompanyEmail"), !!companyEmail);
    const companyPhone = String(company.phone || "").trim();
    setText("budgetCompanyPhone", companyPhone);
    show($("#budgetCompanyPhone"), !!companyPhone);

    const numberDisplay = budgetNumberDisplay();
    setText("budgetNumberPaper", `Orçamento técnico Nº ${numberDisplay}`);
    const validity = String(budget.validity || "").trim();
    setText("budgetValidityPreview", validity ? `Validade: ${validity}` : "");
    show($("#budgetValidityPreview"), !!validity);

    const clientName = String(budget.clientName || "").trim() || "—";
    setText("budgetClientName", clientName);
    const clientCompany = String(budget.clientCompany || "").trim();
    setText("budgetClientCompany", clientCompany && norm(clientCompany) !== norm(clientName) ? ` — ${clientCompany}` : "");

    const docDigits = String(budget.clientDoc || "").replace(/\D/g, "");
    const docLabelText = docDigits.length > 11 ? "CNPJ" : docDigits.length === 11 ? "CPF" : "CPF/CNPJ";
    setText("budgetClientDocLabel", docLabelText);
    setText("budgetClientDoc", String(budget.clientDoc || "").trim() || "—");

    const clientAddress = String(budget.clientAddress || "").trim();
    const clientCity = String(budget.clientCity || "").trim();
    let fullAddress = clientAddress;
    if (clientCity && !norm(clientAddress).includes(norm(clientCity))) {
      fullAddress = [clientAddress, clientCity].filter(Boolean).join(", ");
    }
    setText("budgetClientAddress", fullAddress || "—");

    const items = (budget.items || []).filter((item) => String(item.description || "").trim());
    const itemsBox = $("#budgetItemsPreview");
    if (itemsBox) {
      itemsBox.innerHTML = items.length
        ? items.map((item, index) => {
            const qty = budgetQty(item);
            const unit = parseAmount(item.unit);
            const detail = qty !== 1
              ? ` <span class="budget-inv-detail">(${esc(String(qty).replace(".", ","))} × ${esc(formatBRL(unit) || "R$ 0,00")})</span>`
              : "";
            return `<div class="budget-inv-row">
              <span class="budget-inv-item">${String(index + 1).padStart(2, "0")}</span>
              <span class="budget-inv-desc"><strong>${esc(String(item.description || "").trim())}</strong>${detail}</span>
              <span class="budget-inv-value">${esc(formatBRL(budgetLineTotal(item)) || "R$ 0,00")}</span>
            </div>`;
          }).join("")
        : `<div class="budget-inv-row budget-inv-empty"><span class="budget-inv-item">—</span><span class="budget-inv-desc">—</span><span class="budget-inv-value">R$ 0,00</span></div>`;
    }

    const subtotal = budgetSubtotalValue();
    const discount = Math.min(budgetDiscountValue(), subtotal);
    const total = Math.max(0, subtotal - discount);
    show($("#budgetSubtotalRow"), items.length > 1 || discount > 0);
    setText("budgetSubtotal", formatBRL(subtotal) || "R$ 0,00");
    show($("#budgetDiscountRow"), discount > 0);
    setText("budgetDiscountPreview", `- ${formatBRL(discount) || "R$ 0,00"}`);
    setText("budgetTotal", formatBRL(total) || "R$ 0,00");

    const modes = normalizeBudgetPaymentModes(budget.paymentModes);
    budget.paymentModes = modes;
    const paymentBox = $("#budgetPaymentPreview");
    if (paymentBox) {
      const custom = String(budget.paymentCustom || "").trim();
      const labels = modes.map((mode) => {
        if (mode !== "Outro") return mode;
        return custom ? `Outro: ${custom}` : "Outro";
      });
      paymentBox.innerHTML = (labels.length ? labels : ["A combinar"])
        .map((label) => `<span class="budget-pay-box">${esc(label)}</span>`)
        .join("");
    }

    const notes = String(budget.notes || "").trim();
    setText("budgetNotes", notes);
    show($("#budgetNotesSection"), !!notes);

    const citySign = String(budget.city || "").trim();
    const longDate = formatLongDateBR(budget.date);
    let sign = "";
    if (citySign && longDate) sign = `${citySign}, ${longDate}.`;
    else if (citySign) sign = citySign;
    else if (longDate) sign = `${longDate}.`;
    setText("budgetSignDate", sign);
    const identity = $("#budgetSignIdentity");
    if (identity) {
      const signer = [String(company.signerName || "").trim(), String(company.signerRole || "").trim()].filter(Boolean).join(", ");
      identity.innerHTML = `<strong>${esc(companyName)}</strong>${signer ? ` - ${esc(signer)}` : ""}`;
    }
    applySignatureToBudget();

    setText("budgetFooter", `Orçamento nº ${numberDisplay}${cnpj ? ` · CNPJ ${cnpj}` : ""} · Página 1/1 - A4`);
  }

  function renderBudgetPreviewClassic(fdate) {
    setText("budgetDateTop", fdate || "—");
    setText("budgetNumberPaper", String(budget.number || "").trim() || "—");
    setText("budgetClientName", String(budget.clientName || "").trim() || "—");

    const company = String(budget.clientCompany || "").trim();
    setText("budgetClientCompany", company);
    const companyEl = $("#budgetClientCompany");
    if (companyEl) companyEl.hidden = !company;

    const doc = String(budget.clientDoc || "").trim();
    setText("budgetClientDoc", doc ? `${budgetDocLabel()}: ${doc}` : "");
    const docEl = $("#budgetClientDoc");
    if (docEl) docEl.hidden = !doc;

    const address = String(budget.clientAddress || "").trim();
    setText("budgetClientAddress", address);
    const addressEl = $("#budgetClientAddress");
    if (addressEl) addressEl.hidden = !address;

    const city = String(budget.clientCity || "").trim();
    setText("budgetClientCity", city);
    const cityEl = $("#budgetClientCity");
    if (cityEl) cityEl.hidden = !city;

    const email = String(budget.clientEmail || "").trim();
    setText("budgetClientEmail", email);
    show($("#budgetEmailRow"), !!email);
    const phone = String(budget.clientPhone || "").trim();
    setText("budgetClientPhone", phone);
    show($("#budgetPhoneRow"), !!phone);

    const items = (budget.items || []).filter((item) => String(item.description || "").trim());
    const itemsBox = $("#budgetItemsPreview");
    if (itemsBox) {
      itemsBox.innerHTML = items.length
        ? items.map((item) => {
            const qty = budgetQty(item);
            const unit = parseAmount(item.unit);
            const detail = qty !== 1 || (unit !== null && qty > 1)
              ? ` <span class="budget-line-qty">(${esc(String(qty).replace(".", ","))} × ${esc(formatBRL(unit) || "R$ 0,00")})</span>`
              : "";
            return `<div class="budget-line"><span class="budget-line-desc">${esc(String(item.description || "").trim())}${detail}</span><span class="budget-line-price">${esc(formatBRL(budgetLineTotal(item)) || "R$ 0,00")}</span></div>`;
          }).join("")
        : `<div class="budget-line budget-line-empty"><span class="budget-line-desc">—</span><span class="budget-line-price">R$ 0,00</span></div>`;
    }

    const subtotal = budgetSubtotalValue();
    const discount = Math.min(budgetDiscountValue(), subtotal);
    const total = Math.max(0, subtotal - discount);
    const showSubtotal = items.length > 1 || discount > 0;
    show($("#budgetSubtotalRow"), showSubtotal);
    setText("budgetSubtotal", formatBRL(subtotal) || "R$ 0,00");
    show($("#budgetDiscountRow"), discount > 0);
    setText("budgetDiscountPreview", `- ${formatBRL(discount) || "R$ 0,00"}`);
    setText("budgetTotal", formatBRL(total) || "R$ 0,00");

    const validity = String(budget.validity || "").trim();
    setText("budgetValidityPreview", validity ? `Validade: ${validity}` : "");
    show($("#budgetValidityPreview"), !!validity);

    const notes = String(budget.notes || "").trim();
    setText("budgetNotes", notes);
    show($("#budgetNotesSection"), !!notes);

    const citySign = String(budget.city || "").trim();
    let sign = "";
    if (citySign && fdate) sign = `${citySign}, ${fdate}`;
    else if (citySign) sign = citySign;
    else if (fdate) sign = fdate;
    setText("budgetSignDate", sign);
    applySignatureToBudget();
  }

  function renderBudgetPreview() {
    ensureBudgetPaperMode();
    applyCompany();
    const fdate = formatDateBR(budget.date);
    if (body.classList.contains("budget-model") || (els.budgetPaper && els.budgetPaper.classList.contains("budget-model"))) {
      renderBudgetPreviewModel(fdate);
    } else {
      renderBudgetPreviewClassic(fdate);
    }

    setText("orcamentoStatus", currentBudgetId
      ? `Editando orçamento ${String(budget.number || "").trim()}`.trim()
      : "Novo orçamento");

    updateBudgetRowTotals();

    requestAnimationFrame(() => {
      if (body.classList.contains("view-orcamento")) {
        applyBudgetFit();
        fitPreview();
      }
    });
  }

  function normalizeBudgetPaymentState() {
    budget.paymentModes = normalizeBudgetPaymentModes(budget.paymentModes);
    budget.paymentCustom = String(budget.paymentCustom || "").trim();
  }

  function updateBudgetPaymentUI(focus = false) {
    const isOther = (budget.paymentModes || []).includes("Outro");
    const wrap = $("#budgetPaymentCustomWrap");
    if (wrap) wrap.hidden = !isOther;
    if (isOther && focus) {
      requestAnimationFrame(() => {
        const input = $("#orcamentoPaymentCustom");
        if (input) input.focus();
      });
    }
  }

  function syncBudgetPaymentForm() {
    normalizeBudgetPaymentState();
    $$('#budgetPaymentGrid input[name="budgetPaymentModes"]').forEach((box) => {
      box.checked = budget.paymentModes.includes(box.value);
    });
    const custom = $("#orcamentoPaymentCustom");
    if (custom && custom.value !== (budget.paymentCustom || "")) custom.value = budget.paymentCustom || "";
    updateBudgetPaymentUI(false);
  }

  function bindBudgetForm() {
    Object.entries(BUDGET_BIND).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = budget[key] ?? "";
      el.classList.remove("invalid");
    });
    renderBudgetItemRows();
    const discountInput = $("#orcamentoDiscount");
    if (discountInput) discountInput.value = formatMoneyStored(budget.discount);
    fillBudgetClientSelect();
    const notes = $("#orcamentoNotes");
    if (notes) growTextarea(notes);
    syncBudgetPaymentForm();
    renderBudgetPreview();
  }

  function focusBudgetField(id) {
    const input = document.getElementById(id);
    if (!input) return;
    input.classList.add("invalid");
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 220);
  }

  function validateOrcamento() {
    $$(".invalid", els.budgetForm || $("#orcamentoForm") || document).forEach((el) => el.classList.remove("invalid"));
    if (body.classList.contains("preview-open")) closePreview();
    if (!String(budget.clientName || "").trim()) {
      focusBudgetField("orcamentoClientName");
      showToast("Informe o cliente do orçamento.", "error");
      return false;
    }
    if (!String(budget.date || "").trim()) {
      focusBudgetField("orcamentoDate");
      showToast("Defina a data do orçamento.", "error");
      return false;
    }
    const validItems = (budget.items || []).filter((item) => (
      String(item.description || "").trim() && budgetLineTotal(item) > 0
    ));
    if (!validItems.length) {
      const first = $(".budget-item-desc", $("#budgetItems") || document);
      if (first) {
        first.classList.add("invalid");
        setTimeout(() => {
          first.scrollIntoView({ behavior: "smooth", block: "center" });
          first.focus({ preventScroll: true });
        }, 220);
      }
      showToast("Informe ao menos um serviço com descrição e valor.", "error");
      return false;
    }
    return true;
  }

  function upsertClienteFromBudget() {
    const name = String(budget.clientName || "").trim();
    if (!name) return;
    const existing = clientes.find((c) => norm(c.name) === norm(name));
    const rec = {
      id: existing ? existing.id : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      name,
      company: String(budget.clientCompany || "").trim() || (existing ? existing.company : ""),
      cnpj: String(budget.clientDoc || "").trim() || (existing ? existing.cnpj : ""),
      cep: existing ? existing.cep : "",
      address: String(budget.clientAddress || "").trim() || (existing ? existing.address : ""),
      number: existing ? existing.number : "",
      complement: existing ? existing.complement || "" : "",
      neighborhood: existing ? existing.neighborhood : "",
      city: String(budget.clientCity || "").trim() || (existing ? existing.city : ""),
      email: String(budget.clientEmail || "").trim() || (existing ? existing.email : ""),
      phone: String(budget.clientPhone || "").trim() || (existing ? existing.phone : ""),
      updatedAt: new Date().toISOString()
    };
    if (existing) clientes = clientes.map((c) => (c.id === existing.id ? rec : c));
    else clientes.unshift(rec);
    clientes.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    persistClientes();
    fillSavedClientSelect();
    fillReceiptClientSelect();
    fillBudgetClientSelect();
  }

  async function saveOrcamento({ silent = false } = {}) {
    if (!validateOrcamento()) return false;
    const isTeam = !!(teamEditing && teamEditing.kind === "orcamentos");
    const teamAuthorId = isTeam ? teamEditing.authorId : "";
    const existing = isTeam
      ? teamData.orcamentos.find((r) => r.id === currentBudgetId && r.__authorId === teamAuthorId)
      : orcamentos.find((r) => r.id === currentBudgetId);
    const now = new Date().toISOString();
    const id = currentBudgetId || `o${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    if (!String(budget.number || "").trim()) budget.number = nextBudgetNumber();
    const items = (budget.items || [])
      .filter((item) => String(item.description || "").trim())
      .map((item) => ({
        description: String(item.description || "").trim(),
        qty: String(item.qty || "1").trim() || "1",
        unit: String(item.unit || "").trim()
      }));
    const subtotal = budgetSubtotalValue();
    const total = budgetTotalValue();
    const rec = {
      id,
      number: String(budget.number || "").trim(),
      date: budget.date,
      clientName: String(budget.clientName || "").trim(),
      total,
      totalText: formatBRL(total) || "R$ 0,00",
      serviceSummary: items.map((item) => item.description).join(" · "),
      subtotal,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      state: { ...budget, items }
    };
    if (isTeam) {
      const saved = await saveTeamEditedItem("orcamentos", rec, { silent, authorId: teamAuthorId });
      if (!saved) return false;
      currentBudgetId = id;
      renderBudgetPreview();
      return true;
    }
    if (existing) orcamentos = orcamentos.map((item) => (item.id === id ? rec : item));
    else orcamentos.unshift(rec);
    orcamentos.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    bumpBudgetCounterFrom(rec.number);
    persistOrcamentos();
    currentBudgetId = id;
    upsertClienteFromBudget();
    renderHome();
    renderOrcamentos();
    renderClientes();
    renderBudgetPreview();
    if (!silent) showToast("Orçamento salvo.");
    return true;
  }

  function startNewOrcamento(client = null) {
    teamEditing = null;
    renderTeamEditBars();
    budget = emptyBudget();
    budget.number = nextBudgetNumber();
    budget.date = todayISO();
    if (client) applyClientToBudget(client);
    currentBudgetId = null;
    cityManual.orcamento = false;
    if (body.classList.contains("preview-open")) closePreview();
    bindBudgetForm();
    renderBudgetPreview();
    navigate("orcamento");
    requestAnimationFrame(() => {
      const input = $(client ? "#orcamentoClientAddress" : "#orcamentoClientName");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    });
  }

  function openOrcamento(id) {
    const rec = orcamentos.find((r) => r.id === id);
    if (!rec) return;
    teamEditing = null;
    renderTeamEditBars();
    budget = { ...emptyBudget(), ...(rec.state || {}) };
    delete budget.paymentMode;
    if (!Array.isArray(budget.paymentModes)) budget.paymentModes = DEFAULT_BUDGET_PAYMENT_MODES.slice();
    normalizeBudgetPaymentState();
    if (!String(budget.number || "").trim()) budget.number = rec.number || "";
    if (!Array.isArray(budget.items) || !budget.items.length) budget.items = [emptyBudgetItem()];
    budget.items = budget.items.map((item) => ({ ...emptyBudgetItem(), ...item }));
    currentBudgetId = id;
    cityManual.orcamento = true;
    if (body.classList.contains("preview-open")) closePreview();
    bindBudgetForm();
    renderBudgetPreview();
    navigate("orcamento");
    showToast("Orçamento aberto.");
  }

  function requestDeleteOrcamento(id) {
    const rec = orcamentos.find((r) => r.id === id);
    if (!rec) return;
    askConfirm({
      title: "Excluir este orçamento?",
      text: `O orçamento ${rec.number ? `Nº ${rec.number} ` : ""}de ${rec.clientName || "cliente"} será removido deste aparelho.`,
      okLabel: "Excluir",
      danger: true
    }, () => {
      orcamentos = orcamentos.filter((item) => item.id !== id);
      persistOrcamentos();
      if (currentBudgetId === id) {
        currentBudgetId = null;
        budget = emptyBudget();
      }
      renderHome();
      renderOrcamentos();
      if (body.classList.contains("view-orcamento")) {
        startNewOrcamento();
      }
      refreshClientBankIfOpen();
      showToast("Orçamento excluído.");
    });
  }

  /* ---------------- termos ---------------- */

  function termoYear() {
    return new Date().getFullYear();
  }

  function nextTermoNumber() {
    let seq = parseInt(safeStorageGet(TERMO_COUNTER_KEY) || "", 10);
    if (!Number.isFinite(seq) || seq < 1) {
      seq = 1;
      termos.forEach((rec) => {
        const match = String(rec.number || "").match(/^(\d+)/);
        if (match) seq = Math.max(seq, parseInt(match[1], 10) + 1);
      });
    }
    return `${String(seq).padStart(3, "0")}-${termoYear()}`;
  }

  function bumpTermoCounterFrom(number) {
    const match = String(number || "").match(/^(\d+)/);
    if (!match) return;
    const seq = parseInt(match[1], 10);
    const current = parseInt(safeStorageGet(TERMO_COUNTER_KEY) || "0", 10) || 0;
    if (!Number.isFinite(current) || seq >= current) {
      safeStorageSet(TERMO_COUNTER_KEY, String(seq + 1));
    }
  }

  function termoNumberDisplay() {
    const raw = String(termo.number || "").trim();
    if (!raw) return "—";
    return raw.replace(/^(\d+)-(\d{4})$/, "$1/$2");
  }

  function termoDocLabel() {
    const digits = String(termo.clientDoc || "").replace(/\D/g, "");
    if (digits.length > 11) return "CNPJ";
    if (digits.length === 11) return "CPF";
    return "CPF/CNPJ";
  }

  function termoCardHTML(rec) {
    const number = rec.number ? `Nº ${String(rec.number).replace(/^(\d+)-(\d{4})$/, "$1/$2")}` : "Termo";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    return `
      <article class="record-card termo-card">
        <button type="button" class="record-main" data-open-termo="${esc(rec.id)}">
          <span class="record-thumb termo-thumb"><svg class="icon"><use href="#i-shield"/></svg></span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.clientName || "Cliente não informado")}</strong>
            <span class="record-sub">${esc(rec.service || "Termo de ciência e responsabilidade")}</span>
            <span class="record-foot"><span class="pill-soft pill-termo">Termo de responsabilidade</span><span class="record-link">Abrir <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
        <button type="button" class="record-del" data-del-termo="${esc(rec.id)}" aria-label="Excluir termo"><svg class="icon"><use href="#i-trash"/></svg></button>
      </article>`;
  }

  function renderTermos() {
    const list = $("#termosList");
    if (!list) return;
    const query = norm($("#termosSearch") ? $("#termosSearch").value : "");
    const filtered = termos.filter((rec) => {
      if (!query) return true;
      const st = rec.state || {};
      return norm(`${rec.number} ${rec.clientName} ${rec.service} ${st.text || ""}`).includes(query);
    });
    setText("termosCount", `${filtered.length} termo${filtered.length === 1 ? "" : "s"}`);
    list.innerHTML = filtered.length
      ? filtered.map(termoCardHTML).join("")
      : emptyStateHTML({
          icon: "i-shield",
          title: query ? "Nada encontrado" : "Nenhum termo ainda",
          text: query ? "Tente outro cliente, número ou serviço." : "Toque em Novo termo para preparar a ciência de responsabilidade.",
          action: !query,
          actionLabel: "Novo termo",
          actionAttr: "data-new-termo"
        });
  }

  function fillTermoClientSelect() {
    const sel = $("#termoClientSelect");
    if (!sel) return;
    sel.innerHTML = `<option value="">Novo cliente</option>` + clientes
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join("");
    const match = clientes.find((c) => c.id === termo.clientId)
      || clientes.find((c) => norm(c.name) === norm(termo.clientName));
    sel.value = match ? match.id : "";
    syncClientPickerLabel("termoClientSelect");
  }

  function applyClientToTermo(client) {
    if (!client) return;
    termo.clientId = client.id || "";
    termo.clientName = client.name || "";
    termo.clientDoc = client.cnpj || "";
    termo.clientAddress = normalizeCityText([client.address, client.number, client.complement, client.neighborhood, client.city]
      .filter(Boolean)
      .join(", "));
    termo.clientPhone = client.phone || "";
  }

  function bindTermoForm() {
    Object.entries(TERMO_BIND).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = termo[key] ?? "";
      el.classList.remove("invalid");
    });
    const text = $("#termoText");
    if (text) growTextarea(text);
    fillTermoClientSelect();
    renderTermoPreview();
  }

  function focusTermoField(id) {
    const input = document.getElementById(id);
    if (!input) return;
    input.classList.add("invalid");
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 220);
  }

  function validateTermo() {
    $$(".invalid", els.termoForm || $("#termoForm") || document).forEach((el) => el.classList.remove("invalid"));
    if (body.classList.contains("preview-open")) closePreview();
    if (!String(termo.clientName || "").trim()) {
      focusTermoField("termoClientName");
      showToast("Informe o cliente do termo.", "error");
      return false;
    }
    if (!String(termo.service || "").trim()) {
      focusTermoField("termoService");
      showToast("Informe o serviço executado.", "error");
      return false;
    }
    if (!String(termo.date || "").trim()) {
      focusTermoField("termoDate");
      showToast("Defina a data do termo.", "error");
      return false;
    }
    if (!String(termo.text || "").trim()) {
      focusTermoField("termoText");
      showToast("Informe o texto do termo.", "error");
      return false;
    }
    return true;
  }

  function upsertClienteFromTermo() {
    const name = String(termo.clientName || "").trim();
    if (!name) return;
    const existing = clientes.find((c) => norm(c.name) === norm(name));
    const rec = {
      id: existing ? existing.id : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      name,
      company: existing ? existing.company : "",
      cnpj: String(termo.clientDoc || "").trim() || (existing ? existing.cnpj : ""),
      cep: existing ? existing.cep : "",
      address: normalizeCityText(termo.clientAddress || "").trim() || (existing ? existing.address : ""),
      number: existing ? existing.number : "",
      complement: existing ? existing.complement || "" : "",
      neighborhood: existing ? existing.neighborhood : "",
      city: existing ? existing.city : "",
      email: existing ? existing.email : "",
      phone: String(termo.clientPhone || "").trim() || (existing ? existing.phone : ""),
      updatedAt: new Date().toISOString()
    };
    if (existing) clientes = clientes.map((c) => (c.id === existing.id ? rec : c));
    else clientes.unshift(rec);
    clientes.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    persistClientes();
    fillSavedClientSelect();
    fillReceiptClientSelect();
    fillBudgetClientSelect();
    fillTermoClientSelect();
  }

  function renderTermoPreview() {
    applyCompany();
    const fdate = formatDateBR(termo.date);
    const numberDisplay = termoNumberDisplay();
    setText("termoDateTop", fdate || "—");
    setText("termoNumberPaper", `Nº ${numberDisplay}`);

    const clientName = String(termo.clientName || "").trim() || "—";
    setText("termoClientNamePaper", clientName);
    setText("termoClientDocLabel", termoDocLabel());
    setText("termoClientDocPaper", String(termo.clientDoc || "").trim() || "—");
    setText("termoClientPhonePaper", String(termo.clientPhone || "").trim() || "—");
    setText("termoClientAddressPaper", normalizeCityText(termo.clientAddress || "").trim() || "—");
    setText("termoServicePaper", String(termo.service || "").trim() || "—");
    setText("termoServiceDate", fdate || "—");

    const bodyText = String(termo.text || "").trim();
    const bodyEl = $("#termoTextPaper");
    if (bodyEl) {
      bodyEl.innerHTML = bodyText
        ? bodyText.split(/\n\s*\n/).map((paragraph) => {
            const clean = paragraph.trim();
            return clean ? `<p>${esc(clean).replace(/\n/g, "<br>")}</p>` : "";
          }).join("")
        : `<p class="termo-empty">—</p>`;
    }

    const citySign = String(termo.city || "").trim();
    const longDate = formatLongDateBR(termo.date);
    let sign = "";
    if (citySign && longDate) sign = `${citySign}, ${longDate}.`;
    else if (citySign) sign = citySign;
    else if (longDate) sign = `${longDate}.`;
    setText("termoSignDate", sign);

    setText("termoSignCompany", companyDisplayName());
    const signer = [String(company.signerName || "").trim(), String(company.signerRole || "").trim()].filter(Boolean).join(" · ");
    setText("termoSignRole", signer);
    setText("termoSignClientName", String(termo.clientName || "").trim() || "Cliente");
    const doc = String(termo.clientDoc || "").trim();
    setText("termoSignClientDoc", doc ? `${termoDocLabel()}: ${doc}` : "");
    applySignatureToTermo();

    const cnpj = String(company.cnpj || "").trim();
    setText("termoFooter", `Termo${numberDisplay !== "—" ? ` nº ${numberDisplay}` : ""}${cnpj ? ` · CNPJ ${cnpj}` : ""} · Página 1/1 - A4`);
    setText("termoStatus", currentTermoId
      ? `Editando termo ${String(termo.number || "").trim()}`.trim()
      : "Novo termo");

    requestAnimationFrame(() => {
      if (body.classList.contains("view-termo")) {
        applyTermoFit();
        fitPreview();
      }
    });
  }

  function useTermoClient(id) {
    const client = clientes.find((c) => c.id === id);
    if (!client) return;
    applyClientToTermo(client);
    bindTermoForm();
    showToast(`Dados de ${client.name} preenchidos.`);
  }

  async function saveTermo({ silent = false } = {}) {
    if (!validateTermo()) return false;
    const existing = termos.find((rec) => rec.id === currentTermoId);
    const now = new Date().toISOString();
    const id = currentTermoId || `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    if (!String(termo.number || "").trim()) termo.number = nextTermoNumber();
    termo.clientName = String(termo.clientName || "").trim();
    termo.clientDoc = String(termo.clientDoc || "").trim();
    termo.clientAddress = normalizeCityText(termo.clientAddress || "").trim();
    termo.clientPhone = String(termo.clientPhone || "").trim();
    termo.service = String(termo.service || "").trim();
    termo.text = String(termo.text || "").trim();
    const rec = {
      id,
      number: String(termo.number || "").trim(),
      date: termo.date,
      clientName: termo.clientName,
      service: termo.service,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      state: JSON.parse(JSON.stringify(termo))
    };
    if (existing) termos = termos.map((item) => (item.id === id ? rec : item));
    else termos.unshift(rec);
    termos.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    bumpTermoCounterFrom(rec.number);
    persistTermos();
    currentTermoId = id;
    upsertClienteFromTermo();
    renderHome();
    renderTermos();
    renderClientes();
    renderTermoPreview();
    if (!silent) showToast("Termo salvo.");
    return true;
  }

  function startNewTermo(client = null) {
    teamEditing = null;
    renderTeamEditBars();
    termo = emptyTermo();
    termo.number = nextTermoNumber();
    termo.date = todayISO();
    termo.city = defaultCity();
    if (client) applyClientToTermo(client);
    currentTermoId = null;
    if (body.classList.contains("preview-open")) closePreview();
    bindTermoForm();
    renderTermoPreview();
    navigate("termo");
    requestAnimationFrame(() => {
      const input = $(client ? "#termoService" : "#termoClientName");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    });
  }

  function openTermo(id) {
    const rec = termos.find((item) => item.id === id);
    if (!rec) return;
    if (id === currentTermoId && body.classList.contains("view-termo")) {
      navigate("termo");
      return;
    }
    teamEditing = null;
    renderTeamEditBars();
    termo = { ...emptyTermo(), ...(rec.state || {}) };
    if (!String(termo.number || "").trim()) termo.number = rec.number || "";
    if (!String(termo.date || "").trim()) termo.date = rec.date || todayISO();
    if (!String(termo.clientName || "").trim()) termo.clientName = rec.clientName || "";
    if (!String(termo.service || "").trim()) termo.service = rec.service || "";
    if (!String(termo.text || "").trim()) termo.text = TERMO_DEFAULT_TEXT;
    currentTermoId = id;
    if (body.classList.contains("preview-open")) closePreview();
    bindTermoForm();
    renderTermoPreview();
    navigate("termo");
    showToast("Termo aberto.");
  }

  function requestDeleteTermo(id) {
    const rec = termos.find((item) => item.id === id);
    if (!rec) return;
    askConfirm({
      title: "Excluir este termo?",
      text: `O termo ${rec.number ? `Nº ${String(rec.number).replace(/^(\d+)-(\d{4})$/, "$1/$2")} ` : ""}de ${rec.clientName || "cliente"} será removido deste aparelho.`,
      okLabel: "Excluir",
      danger: true
    }, () => {
      termos = termos.filter((item) => item.id !== id);
      persistTermos();
      if (currentTermoId === id) {
        currentTermoId = null;
        termo = emptyTermo();
      }
      renderHome();
      renderTermos();
      if (body.classList.contains("view-termo")) startNewTermo();
      showToast("Termo excluído.");
    });
  }

  function termoPdfFilename() {
    const number = slugify(termo.number) || "termo";
    const client = slugify(termo.clientName) || "cliente";
    const date = termo.date || todayISO();
    return `Termo-${number}-${client}-${date}.pdf`;
  }

  async function downloadTermoPdf() {
    if (!validateTermo()) return;
    if (!(await requirePdfLibraries())) return;

    const buttons = [$("#termoDownload"), $("#termoPreviewDownloadBtn")];
    buttons.forEach((b) => { if (b) b.disabled = true; });
    setBusy(true);
    await nextFrame();

    try {
      const saved = await saveTermo({ silent: true });
      if (!saved) return;

      const { overflowing, pdf, filename } = await exportPaper(els.termoPaper, {
        filename: termoPdfFilename(),
        title: termo.number ? `Termo ${termo.number}` : "Termo de responsabilidade",
        subject: "Termo de ciência e responsabilidade",
        keywords: "termo, ciência, responsabilidade, serviço hidráulico",
        fit: applyTermoFit
      });

      const message = `Termo${termo.number ? ` ${termo.number}` : ""} de ${termo.clientName || "cliente"} — ${companyDisplayName()}`;
      openDocShareDialog({
        kind: "termo",
        pdf,
        filename,
        overflowing,
        contactName: termo.clientName || "cliente",
        phone: sharePhoneFor(termo.clientName, termo.clientPhone),
        message
      });
    } catch (err) {
      console.error(err);
      showToast("Não foi possível gerar o PDF. Tente novamente.", "error");
    } finally {
      setBusy(false);
      buttons.forEach((b) => { if (b) b.disabled = false; });
    }
  }

  function renderClientes() {
    const list = $("#clientesList");
    if (!list) return;
    const query = norm($("#clientesSearch") ? $("#clientesSearch").value : "");
    const filtered = clientes.filter((client) => {
      if (!query) return true;
      return norm(`${client.name} ${client.phone} ${client.city} ${client.email}`).includes(query);
    });
    setText("clientesCount", `${filtered.length} cliente${filtered.length === 1 ? "" : "s"}`);
    list.innerHTML = filtered.length
      ? filtered.map(clienteCardHTML).join("")
      : emptyStateHTML({
          icon: "i-search",
          title: query ? "Nada encontrado" : "Nenhum cliente salvo",
          text: query ? "Tente outro nome, telefone ou cidade." : "Salve um laudo para guardar o cliente automaticamente.",
          action: !query
        });
    renderClientesTeam(query);
  }

  function renderDraftBanner() {
    const banner = $("#draftBanner");
    if (!banner) return;
    if (teamEditing) { banner.hidden = true; return; }
    const visible = draftHasContent() && (!currentLaudoId || draftDirty);
    banner.hidden = !visible;
    if (!visible) return;
    const meta = [];
    if (state.clientName.trim()) meta.push(state.clientName.trim());
    if (state.laudoNumber.trim()) meta.push(`Nº ${state.laudoNumber.trim()}`);
    meta.push(currentLaudoId ? "laudo salvo em edição" : "rascunho ainda não salvo");
    setText("draftTitle", currentLaudoId ? "Laudo em edição" : "Laudo em andamento");
    setText("draftMeta", meta.join(" · "));
  }

  function draftHasContent() {
    return !!(
      (state.clientName || "").trim() ||
      (state.clientCompany || "").trim() ||
      (state.clientPhone || "").trim() ||
      (state.clientEmail || "").trim() ||
      (state.clientAddress || "").trim() ||
      (state.clientCep || "").trim() ||
      (state.report || "").trim() ||
      (state.additionalInfo || "").trim() ||
      photos.some(Boolean)
    );
  }

  /* ---------------- navigation ---------------- */

  let homeEnterTimer = 0;

  function stopHomeEntrance() {
    clearTimeout(homeEnterTimer);
    homeEnterTimer = 0;
    body.classList.remove("home-entering");
  }

  function replayHomeEntrance() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    clearTimeout(homeEnterTimer);
    body.classList.remove("home-entering");
    // Força o navegador a reiniciar as animações CSS quando a home reaparece.
    void body.offsetWidth;
    body.classList.add("home-entering");
    homeEnterTimer = setTimeout(() => {
      body.classList.remove("home-entering");
      homeEnterTimer = 0;
    }, 1500);
  }

  function navigate(view, { updateHash = true } = {}) {
    if (!VIEWS.includes(view)) view = "home";
    const wasHome = body.classList.contains("view-home");
    VIEWS.forEach((name) => {
      const el = document.getElementById(`view-${name}`);
      if (el) el.hidden = name !== view;
    });
    body.classList.remove(...VIEWS.map((name) => `view-${name}`));
    body.classList.add(`view-${view}`);
    if (view !== "home") stopHomeEntrance();
    if (view !== "novo") {
      preparedLaudo = null;
      clearTimeout(prepareLaudoTimer);
      prepareLaudoTimer = null;
    }
    $$(".nav-link").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.nav === view));
    $$(".bottom-nav button").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.nav === view);
    });

    if (updateHash) {
      const hash = `#/${view}`;
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }

    if (view !== "novo" && view !== "recibo" && view !== "orcamento" && view !== "termo") closePreview();
    window.scrollTo(0, 0);

    if (view === "home") {
      renderHome();
      if (!wasHome) replayHomeEntrance();
    }
    if (view === "laudos") renderLaudos();
    if (view === "recibos") renderRecibos();
    if (view === "orcamentos") renderOrcamentos();
    if (view === "termos") renderTermos();
    if (view === "agenda") {
      renderAgenda();
      fillAgendaClientSelect();
      updateAgendaNotifyStatus();
    }
    if (view === "clientes") renderClientes();
    if (view === "financeiro") renderFinance();
    if (view === "novo") {
      requestAnimationFrame(() => {
        fitPreview();
        applyFit();
      });
    }
    if (view === "recibo") {
      if (!currentReciboId && !String(receipt.number || "").trim()) {
        receipt.number = nextDocumentNumber();
        receipt.date = receipt.date || todayISO();
        bindReceiptForm();
      }
      requestAnimationFrame(() => {
        renderReceipt();
        fitPreview();
        applyReceiptFit();
      });
    }
    if (view === "orcamento") {
      if (!currentBudgetId && !String(budget.number || "").trim()) {
        budget.number = nextBudgetNumber();
        budget.date = budget.date || todayISO();
        bindBudgetForm();
      }
      requestAnimationFrame(() => {
        renderBudgetPreview();
        fitPreview();
        applyBudgetFit();
      });
    }
    if (view === "termo") {
      if (!currentTermoId && !String(termo.number || "").trim()) {
        termo.number = nextTermoNumber();
        termo.date = termo.date || todayISO();
        bindTermoForm();
      }
      requestAnimationFrame(() => {
        renderTermoPreview();
        fitPreview();
        applyTermoFit();
      });
    }
    if (view === "novo" && !currentLaudoId && !cityManual.laudo) {
      refreshCityFromGeo("laudo");
    } else if (view === "recibo" && !currentReciboId && !cityManual.recibo) {
      refreshCityFromGeo("recibo");
    } else if (view === "orcamento" && !currentBudgetId && !cityManual.orcamento) {
      refreshCityFromGeo("orcamento");
    }
  }

  /* ---------------- wizard ---------------- */

  function setStep(step) {
    currentStep = Math.max(0, Math.min(LAST_STEP, step));
    draftStep = currentStep;
    $$("[data-step-panel]", els.form).forEach((panel) => {
      panel.hidden = Number(panel.dataset.stepPanel) !== currentStep;
    });
    $$(".stepper .step").forEach((btn) => {
      const index = Number(btn.dataset.step);
      btn.classList.toggle("is-active", index === currentStep);
      btn.classList.toggle("is-done", index < currentStep);
      btn.setAttribute("aria-selected", index === currentStep ? "true" : "false");
    });
    if (els.wizardBack) els.wizardBack.disabled = currentStep === 0;
    if (els.wizardNext) els.wizardNext.hidden = currentStep === LAST_STEP;
    if (els.wizardSave) els.wizardSave.hidden = currentStep !== LAST_STEP;
    if (els.wizardDownload) els.wizardDownload.hidden = currentStep !== LAST_STEP;
    const wizardActions = els.wizardBack ? els.wizardBack.closest(".wizard-actions") : null;
    if (wizardActions) wizardActions.classList.toggle("is-last", currentStep === LAST_STEP);
    if (els.wizardStatus) els.wizardStatus.textContent = `Etapa ${currentStep + 1} de ${STEP_LABELS.length} · ${STEP_LABELS[currentStep]}`;
    if (currentStep === LAST_STEP) renderReview();
    saveDraft();
    invalidatePreparedLaudo();
    requestAnimationFrame(() => {
      growAllTextareas();
      applyFit();
      fitPreview();
    });
  }

  function focusField(key) {
    const input = $(`[data-bind="${key}"]`, els.form);
    if (!input) return;
    input.classList.add("invalid");
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 220);
  }

  function validate() {
    const checks = [
      { key: "clientName", step: 0, msg: "Informe o nome do cliente." },
      { key: "laudoDate", step: LAST_STEP, msg: "Defina a data do laudo." }
    ];
    $$(".invalid", els.form).forEach((el) => el.classList.remove("invalid"));

    if (!String(state.clientName || "").trim()) {
      setStep(0);
      if (body.classList.contains("preview-open")) closePreview();
      focusField("clientName");
      showToast("Informe o nome do cliente.", "error");
      return false;
    }
    const missingService = firstMissingServiceIndex();
    if (missingService !== -1) {
      setStep(1);
      if (body.classList.contains("preview-open")) closePreview();
      focusServiceField(missingService);
      showToast("Informe o serviço oferecido.", "error");
      return false;
    }
    if (!String(state.laudoDate || "").trim()) {
      setStep(LAST_STEP);
      if (body.classList.contains("preview-open")) closePreview();
      focusField("laudoDate");
      showToast("Defina a data do laudo.", "error");
      return false;
    }
    return true;
  }

  function startNewLaudo() {
    teamEditing = null;
    renderTeamEditBars();
    state = emptyState();
    state.laudoNumber = nextDocumentNumber();
    state.laudoDate = todayISO();
    photos = [null, null, null];
    photoLabels = [...DEFAULT_LABELS];
    currentLaudoId = null;
    draftDirty = false;
    draftStep = 0;
    cityManual.laudo = false;
    if (body.classList.contains("preview-open")) closePreview();
    renderAll();
    setStep(0);
    saveDraft();
    schedulePhotoSave();
    navigate("novo");
    requestAnimationFrame(() => {
      const input = $("#clientName");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    });
  }

  function draftNeedsConfirm() {
    if (teamEditing && teamEditing.kind === "laudos") return false;
    return draftHasContent() && (!currentLaudoId || draftDirty);
  }

  function newLaudo() {
    if (draftNeedsConfirm()) {
      askConfirm({
        title: "Começar um novo laudo?",
        text: "O rascunho atual será substituído. Os laudos já salvos continuam guardados.",
        okLabel: "Começar novo"
      }, startNewLaudo);
      return;
    }
    startNewLaudo();
  }

  async function openLaudo(id) {
    if (id === currentLaudoId) {
      navigate("novo");
      setStep(LAST_STEP);
      return;
    }
    if (draftNeedsConfirm()) {
      askConfirm({
        title: "Abrir outro laudo?",
        text: "Você tem um laudo em andamento. Ele será substituído pelo laudo escolhido.",
        okLabel: "Abrir laudo"
      }, () => doOpenLaudo(id));
      return;
    }
    await doOpenLaudo(id);
  }

  async function doOpenLaudo(id) {
    const rec = laudos.find((l) => l.id === id);
    if (!rec) return;
    setBusy(true);
    try {
      let stored = await idb.get(`laudo:${id}`);
      if (!stored) {
        const remote = await cloudPullPhotos(id);
        if (remote) {
          stored = {
            photos: remote.photos,
            photoLabels: remote.photoLabels || (Array.isArray(rec.photoLabels) ? rec.photoLabels : [...DEFAULT_LABELS])
          };
          await idb.set(`laudo:${id}`, stored);
        }
      }
      teamEditing = null;
      state = normalizeLaudoState(rec.state || {});
      photoLabels = Array.isArray(rec.photoLabels) && rec.photoLabels.length === 3
        ? rec.photoLabels.slice()
        : [...DEFAULT_LABELS];
      photos = [null, null, null];
      if (stored && Array.isArray(stored.photos)) {
        for (let i = 0; i < 3; i++) photos[i] = stored.photos[i] || null;
        if (Array.isArray(stored.photoLabels) && stored.photoLabels.length === 3) {
          photoLabels = stored.photoLabels.slice();
        }
      }
      currentLaudoId = id;
      draftDirty = false;
      draftStep = LAST_STEP;
      cityManual.laudo = true;
      renderAll();
      saveDraft();
      schedulePhotoSave();
      navigate("novo");
      setStep(LAST_STEP);
      showToast("Laudo aberto para revisão.");
    } finally {
      setBusy(false);
    }
  }

  function requestDeleteLaudo(id) {
    const rec = laudos.find((l) => l.id === id);
    if (!rec) return;
    askConfirm({
      title: "Excluir este laudo?",
      text: `O laudo ${rec.number ? `Nº ${rec.number} ` : ""}de ${rec.clientName || "cliente"} será removido deste aparelho.`,
      okLabel: "Excluir",
      danger: true
    }, async () => {
      laudos = laudos.filter((l) => l.id !== id);
      persistLaudos();
      await idb.del(`laudo:${id}`);
      if (currentLaudoId === id) {
        currentLaudoId = null;
        saveDraft();
      }
      renderHome();
      renderLaudos();
      renderClientes();
      refreshClientBankIfOpen();
      showToast("Laudo excluído.");
    });
  }

  function startNewRecibo() {
    teamEditing = null;
    renderTeamEditBars();
    receipt = emptyReceipt();
    receipt.number = nextDocumentNumber();
    receipt.date = todayISO();
    currentReciboId = null;
    payerCollapsed = false;
    cityManual.recibo = false;
    if (body.classList.contains("preview-open")) closePreview();
    bindReceiptForm();
    renderReceipt();
    navigate("recibo");
    requestAnimationFrame(() => {
      const input = $("#reciboPayerName");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    });
  }

  function startReciboForClient(client) {
    if (!client) return startNewRecibo();
    teamEditing = null;
    renderTeamEditBars();
    receipt = emptyReceipt();
    receipt.number = nextDocumentNumber();
    receipt.date = todayISO();
    receipt.city = String(state.city || receipt.city || defaultCity());
    receipt.payerName = client.name || "";
    receipt.payerDoc = client.cnpj || "";
    receipt.payerCep = client.cep || "";
    receipt.payerPhone = client.phone || "";
    receipt.payerNumber = String(client.number || "").trim();
    receipt.payerAddress = normalizeCityText([client.address, client.complement, client.neighborhood, client.city]
      .filter(Boolean)
      .join(", "));
    currentReciboId = null;
    cityManual.recibo = false;
    payerCollapsed = true;
    if (body.classList.contains("preview-open")) closePreview();
    bindReceiptForm();
    renderReceipt();
    navigate("recibo");
    requestAnimationFrame(() => {
      const row = $(".receipt-item", $("#reciboItems") || document);
      const input = row ? $(".receipt-item-title", row) : null;
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    });
  }

  function startReciboFromLaudo() {
    const client = clientes.find((c) => norm(c.name) === norm(state.clientName));
    teamEditing = null;
    renderTeamEditBars();
    receipt = emptyReceipt();
    receipt.number = nextDocumentNumber();
    receipt.date = todayISO();
    receipt.city = String(state.city || receipt.city || defaultCity());
    receipt.payerName = state.clientName || (client && client.name) || "";
    receipt.payerDoc = state.clientCnpj || (client && client.cnpj) || "";
    receipt.payerCep = state.clientCep || (client && client.cep) || "";
    receipt.payerPhone = state.clientPhone || (client && client.phone) || "";
    receipt.payerNumber = String(state.clientNumber || (client && client.number) || "").trim();
    receipt.sourceLaudoId = currentLaudoId || "";
    receipt.financeOffered = false;
    syncLaudoDerivedState(state);
    receipt.payerAddress = normalizeCityText([paperAddress(), state.clientNeighborhood, state.clientCity]
      .filter(Boolean)
      .join(", "));
    const laudoServices = Array.isArray(state.services) && state.services.length
      ? state.services
      : [{ title: state.serviceTitle || "", qty: "1", amount: "" }];
    receipt.items = laudoServices.map((svc) => ({
      title: String((svc && svc.title) || "").trim(),
      qty: String(serviceQty(svc)),
      warranty: "90 DIAS",
      unit: svc && svc.amount ? (formatBRL(svc.amount) || "") : ""
    }));
    if (!receipt.items.length) receipt.items = [emptyReceiptItem()];
    receipt.serviceDescription = state.report || "";
    syncReceiptDerived();
    currentReciboId = null;
    cityManual.recibo = false;
    payerCollapsed = true;
    if (body.classList.contains("preview-open")) closePreview();
    bindReceiptForm();
    renderReceipt();
    navigate("recibo");
    const servicesTotal = receiptTotalValue();
    const missingUnit = (receipt.items || []).some((item) => !(parseAmount(item.unit) > 0));
    showToast(servicesTotal > 0 && !missingUnit
      ? "Recibo criado com os dados do laudo. Confira os serviços e valores."
      : "Recibo criado com os dados do laudo. Confira os serviços e informe os valores.");
    requestAnimationFrame(() => {
      if (servicesTotal > 0 && !missingUnit) {
        const saveBtn = $("#reciboSave");
        if (saveBtn) setTimeout(() => saveBtn.focus({ preventScroll: true }), 420);
      } else {
        const missingIndex = (receipt.items || []).findIndex((item) => !(parseAmount(item.unit) > 0));
        focusReceiptItemField(missingIndex === -1 ? 0 : missingIndex, ".receipt-item-unit");
      }
    });
  }

  function offerReciboAfterLaudo() {
    askConfirm({
      title: "Laudo concluído!",
      text: `Quer emitir um recibo de pagamento para ${state.clientName || "este cliente"} agora?`,
      okLabel: "Criar recibo",
      cancelLabel: "Agora não"
    }, startReciboFromLaudo, offerFinanceAfterLaudo);
  }

  function openDocChoice(clientId = null) {
    pendingClientId = clientId || null;
    const client = clientes.find((c) => c.id === pendingClientId);
    setText("docChoiceTitle", client ? `O que criar para ${client.name}?` : "O que você quer criar?");
    setText("docChoiceText", client
      ? "Os dados do cliente entram preenchidos no documento."
      : "Escolha o documento para começar.");
    body.classList.add("modal-open");
    openDialog(els.docChoiceDialog);
  }

  function closeDocChoice() {
    if (els.docChoiceDialog.open) els.docChoiceDialog.close();
    body.classList.remove("modal-open");
  }

  function openRecibo(id) {
    if (id === currentReciboId) {
      navigate("recibo");
      return;
    }
    doOpenRecibo(id);
  }

  function doOpenRecibo(id) {
    const rec = recibos.find((r) => r.id === id);
    if (!rec) return;
    receipt = { ...emptyReceipt(), ...(rec.state || {}) };
    ensureReceiptItems(receipt);
    if (!receipt.number) receipt.number = rec.number || "";
    receipt.payerAddress = normalizeCityText(receipt.payerAddress);
    receipt.city = normalizeCityText(receipt.city);
    teamEditing = null;
    renderTeamEditBars();
    currentReciboId = id;
    payerCollapsed = false;
    cityManual.recibo = true;
    bindReceiptForm();
    renderReceipt();
    navigate("recibo");
    showToast("Recibo aberto.");
  }

  function requestDeleteRecibo(id) {
    const rec = recibos.find((r) => r.id === id);
    if (!rec) return;
    askConfirm({
      title: "Excluir este recibo?",
      text: `O recibo ${rec.number ? `Nº ${rec.number} ` : ""}de ${rec.payerName || "pagador"} será removido deste aparelho.`,
      okLabel: "Excluir",
      danger: true
    }, () => {
      recibos = recibos.filter((r) => r.id !== id);
      persistRecibos();
      if (currentReciboId === id) {
        currentReciboId = null;
        receipt = emptyReceipt();
        bindReceiptForm();
        renderReceipt();
      }
      renderHome();
      renderRecibos();
      if (body.classList.contains("view-recibo")) navigate("recibos");
      refreshClientBankIfOpen();
      showToast("Recibo excluído.");
    });
  }

  function useReceiptClient(id) {
    const client = clientes.find((c) => c.id === id);
    if (!client) return;
    receipt.payerName = client.name || "";
    receipt.payerDoc = client.cnpj || "";
    receipt.payerCep = client.cep || "";
    receipt.payerPhone = client.phone || "";
    receipt.payerNumber = String(client.number || "").trim();
    receipt.payerAddress = normalizeCityText([client.address, client.complement, client.neighborhood, client.city]
      .filter(Boolean)
      .join(", "));
    payerCollapsed = true;
    bindReceiptForm();
    renderReceipt();
    showToast(`Dados de ${client.name} preenchidos.`);
  }

  function useCliente(id) {
    if (draftNeedsConfirm()) {
      askConfirm({
        title: "Começar um laudo para este cliente?",
        text: "O rascunho atual será substituído pelos dados do cliente escolhido.",
        okLabel: "Continuar"
      }, () => doUseCliente(id));
      return;
    }
    doUseCliente(id);
  }

  function doUseCliente(id) {
    const client = clientes.find((c) => c.id === id);
    if (!client) return;
    teamEditing = null;
    renderTeamEditBars();
    state = {
      ...emptyState(),
      laudoNumber: nextDocumentNumber(),
      laudoDate: todayISO(),
      clientName: client.name || "",
      clientCompany: client.company || "",
      clientCnpj: client.cnpj || "",
      clientCep: client.cep || "",
      clientAddress: client.address || "",
      clientNumber: client.number || "",
      clientComplement: client.complement || "",
      clientNeighborhood: client.neighborhood || "",
      clientCity: client.city || "",
      clientEmail: client.email || "",
      clientPhone: client.phone || "",
      fromClient: true
    };
    photos = [null, null, null];
    photoLabels = [...DEFAULT_LABELS];
    currentLaudoId = null;
    draftDirty = false;
    draftStep = 0;
    cityManual.laudo = false;
    if (body.classList.contains("preview-open")) closePreview();
    renderAll();
    setStep(0);
    saveDraft();
    schedulePhotoSave();
    navigate("novo");
    showToast(`Dados de ${client.name} preenchidos.`);
  }

  /* ---------------- client editing ---------------- */

  const CLIENT_EDIT_FIELDS = {
    clientEditName: "name",
    clientEditCompany: "company",
    clientEditCnpj: "cnpj",
    clientEditCep: "cep",
    clientEditAddress: "address",
    clientEditNumber: "number",
    clientEditComplement: "complement",
    clientEditNeighborhood: "neighborhood",
    clientEditCity: "city",
    clientEditEmail: "email",
    clientEditPhone: "phone"
  };

  function setClientCepStatus(message, tone = "") {
    const el = $("#clientEditCepStatus");
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("is-ok", tone === "ok");
    el.classList.toggle("is-error", tone === "error");
  }

  function fillClientDialogFields(client) {
    Object.entries(CLIENT_EDIT_FIELDS).forEach(([fieldId, key]) => {
      const input = document.getElementById(fieldId);
      if (input) input.value = client[key] || "";
    });
    cnpjStatus($("#clientEditCnpjStatus"), "");
    setClientCepStatus("");
  }

  function openClientDialog(id) {
    const client = clientes.find((c) => c.id === id);
    if (!client) return;
    if (teamEditing && teamEditing.kind === "clientes") {
      teamEditing = null;
      renderTeamEditBars();
    }
    editingClientId = id;
    const title = $("#clientDialogTitle");
    if (title) title.textContent = "Editar cliente";
    const deleteBtn = $("#clientDeleteBtn");
    if (deleteBtn) deleteBtn.hidden = false;
    fillClientDialogFields(client);
    body.classList.add("modal-open");
    openDialog(els.clientDialog);
  }

  function openNewClientDialog() {
    if (teamEditing && teamEditing.kind === "clientes") {
      teamEditing = null;
      renderTeamEditBars();
    }
    editingClientId = null;
    const title = $("#clientDialogTitle");
    if (title) title.textContent = "Novo cliente";
    const deleteBtn = $("#clientDeleteBtn");
    if (deleteBtn) deleteBtn.hidden = true;
    fillClientDialogFields({});
    body.classList.add("modal-open");
    openDialog(els.clientDialog);
    requestAnimationFrame(() => {
      const input = $("#clientEditName");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 80);
    });
  }

  /* ---------------- seletor pesquisável de cliente salvo ---------------- */

  function syncClientPickerLabel(selectId) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const trigger = document.querySelector(`[data-client-picker="${selectId}"]`);
    if (!trigger) return;
    const selected = sel.options[sel.selectedIndex] || sel.options[0] || null;
    const valueEl = trigger.querySelector(".client-picker-value");
    const goEl = trigger.querySelector(".client-picker-go span");
    const hasValue = !!sel.value;
    if (valueEl) valueEl.textContent = selected ? selected.textContent : "";
    if (goEl) goEl.textContent = hasValue ? "Trocar" : "Pesquisar";
    trigger.classList.toggle("has-value", hasValue);
  }

  function renderClientPickerList() {
    const list = $("#clientPickerList");
    if (!list) return;
    const search = $("#clientPickerSearch");
    const rawQuery = search ? search.value : "";
    const tokens = homeSearchTokens(rawQuery);
    const sel = clientPickerSelectId ? document.getElementById(clientPickerSelectId) : null;
    const selectedId = sel ? sel.value : "";
    const filtered = clientes.filter((client) => {
      if (!tokens.length) return true;
      const hay = [
        client.name, client.phone, client.city, client.email,
        client.cnpj, client.address, client.neighborhood, client.number
      ].filter(Boolean).join(" ");
      return homeSearchItemMatches(hay, tokens);
    });
    const total = clientes.length;
    const subtitle = $("#clientPickerSubtitle");
    if (subtitle) {
      if (!total) subtitle.textContent = "Os clientes salvos nos seus documentos aparecem aqui.";
      else if (tokens.length) subtitle.textContent = `${filtered.length} de ${total} cliente${total === 1 ? "" : "s"} encontrado${filtered.length === 1 ? "" : "s"}.`;
      else subtitle.textContent = `${total} cliente${total === 1 ? "" : "s"} cadastrado${total === 1 ? "" : "s"}. Pesquise pelo nome, telefone ou cidade.`;
    }
    if (!filtered.length) {
      list.innerHTML = tokens.length
        ? `<div class="client-picker-empty"><svg class="icon"><use href="#i-search"/></svg><strong>Nenhum cliente encontrado</strong><span>Tente buscar por outro nome, telefone ou cidade.</span></div>`
        : `<div class="client-picker-empty"><svg class="icon"><use href="#i-users"/></svg><strong>Nenhum cliente salvo ainda</strong><span>Os clientes são guardados ao salvar laudos ou recibos. Você também pode cadastrar um na aba Clientes.</span></div>`;
      return;
    }
    list.innerHTML = filtered.map((client) => {
      const initials = String(client.name || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "?";
      const meta = [client.phone, client.city].filter(Boolean).join(" · ");
      const doc = String(client.cnpj || "").trim();
      const metaLine = meta || doc || "Sem telefone ou cidade";
      const docLine = meta && doc ? `<span class="client-picker-doc">${esc(doc)}</span>` : "";
      const selected = client.id === selectedId;
      return `
        <button type="button" class="client-picker-item${selected ? " is-selected" : ""}" data-pick-client="${esc(client.id)}" role="option" aria-selected="${selected ? "true" : "false"}">
          <span class="client-avatar client-picker-avatar">${esc(initials)}</span>
          <span class="client-picker-info">
            <strong>${esc(client.name || "Sem nome")}</strong>
            <span>${esc(metaLine)}</span>
            ${docLine}
          </span>
          <span class="client-picker-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
        </button>`;
    }).join("");
  }

  function openClientPicker(selectId) {
    const sel = document.getElementById(selectId);
    const dialog = $("#clientPickerDialog");
    if (!sel || !dialog) return;
    clientPickerSelectId = selectId;
    setText("clientPickerTitle", selectId === "reciboClientSelect" ? "Escolher pagador" : "Escolher cliente");
    const search = $("#clientPickerSearch");
    if (search) search.value = "";
    renderClientPickerList();
    openDialog(dialog);
    requestAnimationFrame(() => {
      if (!search) return;
      try { search.focus({ preventScroll: true }); } catch { search.focus(); }
    });
  }

  function closeClientPicker() {
    const dialog = $("#clientPickerDialog");
    if (dialog && dialog.open) dialog.close();
    body.classList.toggle("modal-open", !!document.querySelector("dialog[open]"));
  }

  function pickClientFromPicker(clientId) {
    const selectId = clientPickerSelectId;
    const sel = selectId ? document.getElementById(selectId) : null;
    const client = clientes.find((c) => c.id === clientId);
    if (!sel || !client) return;
    sel.value = client.id;
    syncClientPickerLabel(selectId);
    closeClientPicker();
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function wireClientPicker() {
    $$("[data-client-picker]").forEach((btn) => {
      btn.addEventListener("click", () => openClientPicker(btn.dataset.clientPicker));
    });
    const dialog = $("#clientPickerDialog");
    const search = $("#clientPickerSearch");
    const list = $("#clientPickerList");
    const closeBtn = $("#clientPickerClose");
    const doneBtn = $("#clientPickerDone");
    if (closeBtn) closeBtn.addEventListener("click", closeClientPicker);
    if (doneBtn) doneBtn.addEventListener("click", closeClientPicker);
    if (search) search.addEventListener("input", renderClientPickerList);
    if (list) {
      list.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pick-client]");
        if (btn) pickClientFromPicker(btn.dataset.pickClient);
      });
    }
    if (dialog) {
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) closeClientPicker();
      });
      dialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        closeClientPicker();
      });
      dialog.addEventListener("close", () => {
        clientPickerSelectId = "";
        body.classList.toggle("modal-open", !!document.querySelector("dialog[open]"));
      });
    }
    ["savedClientSelect", "reciboClientSelect", "budgetClientSelect", "agendaClientSelect", "termoClientSelect"].forEach(syncClientPickerLabel);
  }

  function clientHasName(client, value) {
    const key = norm(value);
    if (!key) return false;
    const names = [norm(client.name), norm(client.company)].filter(Boolean);
    return names.includes(key);
  }

  function clientBankFinance(client) {
    const names = [norm(client.name), norm(client.company)].filter(Boolean);
    return finances.filter((item) => {
      if (!item) return false;
      if (item.clientId && item.clientId === client.id) return true;
      if (item.clientName && clientHasName(client, item.clientName)) return true;
      const desc = norm(item.description || "");
      return names.some((name) => name.length >= 5 && desc.includes(name));
    }).sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
  }

  function bankDeleteButton(kind, id, label) {
    return `<button type="button" class="bank-del" data-bank-delete="${esc(kind)}" data-bank-id="${esc(id)}" aria-label="Excluir ${esc(label)}" title="Excluir ${esc(label)}"><svg class="icon"><use href="#i-trash"/></svg></button>`;
  }

  function refreshClientBankIfOpen() {
    if (!clientBankId) return;
    const dlg = $("#clientBankDialog");
    if (dlg && dlg.open) renderClientBank();
  }

  function renderClientBank() {
    const client = clientes.find((c) => c.id === clientBankId);
    const box = $("#clientBankBody");
    if (!client || !box) return;
    const laudosList = laudos.filter((l) => clientHasName(client, l.clientName || (l.state && l.state.clientName)));
    const recibosList = recibos.filter((r) => clientHasName(client, r.payerName || (r.state && r.state.payerName)));
    const orcamentosList = orcamentos.filter((o) => (
      clientHasName(client, o.clientName || (o.state && o.state.clientName))
      || (o.clientId && o.clientId === client.id)
    ));
    const financeList = clientBankFinance(client);
    const receivedTotal = recibosList.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const refundTotal = financeList
      .filter((f) => f.type !== "income" && financeCategoryOf(f) === "Reembolso")
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

    setText("clientBankName", String(client.name || "Cliente").trim() || "Cliente");
    setText("clientBankMeta", [client.phone, client.cnpj, client.city].filter(Boolean).join(" · ") || "Histórico do cliente");

    const laudosHtml = laudosList.length
      ? laudosList.map((l) => `
          <div class="bank-row">
            <button type="button" class="bank-item" data-bank-laudo="${esc(l.id)}">
              <span class="bank-item-ico is-laudo"><svg class="icon"><use href="#i-file"/></svg></span>
              <span class="bank-item-body">
                <strong>${esc(l.number ? `Laudo Nº ${l.number}` : "Laudo")}</strong>
                <small>${esc([formatDateBR(l.date), l.serviceTitle || "Serviço"].filter(Boolean).join(" · "))}</small>
              </span>
              <span class="bank-item-side"><svg class="icon"><use href="#i-arrow-right"/></svg></span>
            </button>
            ${bankDeleteButton("laudo", l.id, "laudo")}
          </div>`).join("")
      : `<div class="bank-empty">Nenhum laudo deste cliente ainda.</div>`;
    const recibosHtml = recibosList.length
      ? recibosList.map((r) => `
          <div class="bank-row">
            <button type="button" class="bank-item" data-bank-recibo="${esc(r.id)}">
              <span class="bank-item-ico is-recibo"><svg class="icon"><use href="#i-receipt"/></svg></span>
              <span class="bank-item-body">
                <strong>${esc(r.number ? `Recibo Nº ${r.number}` : "Recibo")}</strong>
                <small>${esc([formatDateBR(r.date), r.serviceTitle || "Serviço"].filter(Boolean).join(" · "))}</small>
              </span>
              <span class="bank-item-amount is-income">${esc(r.amountText || formatBRL(r.amount) || "—")}</span>
            </button>
            ${bankDeleteButton("recibo", r.id, "recibo")}
          </div>`).join("")
      : `<div class="bank-empty">Nenhum recibo deste cliente ainda.</div>`;
    const orcamentosHtml = orcamentosList.length
      ? orcamentosList.map((o) => `
          <div class="bank-row">
            <button type="button" class="bank-item" data-bank-orcamento="${esc(o.id)}">
              <span class="bank-item-ico is-orcamento"><svg class="icon"><use href="#i-tag"/></svg></span>
              <span class="bank-item-body">
                <strong>${esc(o.number ? `Orçamento Nº ${o.number}` : "Orçamento")}</strong>
                <small>${esc([formatDateBR(o.date), o.serviceSummary || "Serviços"].filter(Boolean).join(" · "))}</small>
              </span>
              <span class="bank-item-amount">${esc(o.totalText || formatBRL(o.total) || "—")}</span>
            </button>
            ${bankDeleteButton("orcamento", o.id, "orçamento")}
          </div>`).join("")
      : `<div class="bank-empty">Nenhum orçamento deste cliente ainda.</div>`;
    const financeHtml = financeList.length
      ? financeList.map((f) => {
          const isIncome = f.type === "income";
          const note = financeNoteOf(f);
          const meta = [formatDateBR(f.date), f.clientName ? `Cliente: ${f.clientName}` : "", note ? `Obs.: ${note}` : ""].filter(Boolean).join(" · ");
          const title = [financeCategoryOf(f), f.description || ""].filter(Boolean).join(" · ");
          return `
            <div class="bank-row">
              <button type="button" class="bank-item bank-finance ${isIncome ? "is-income" : "is-expense"}" data-bank-finance="${esc(f.id)}">
                <span class="bank-item-ico ${isIncome ? "is-income" : "is-expense"}"><svg class="icon"><use href="#i-trend-${isIncome ? "up" : "down"}"/></svg></span>
                <span class="bank-item-body">
                  <strong>${esc(title)}</strong>
                  <small>${esc(meta)}</small>
                </span>
                <span class="bank-item-amount ${isIncome ? "is-income" : "is-expense"}">${isIncome ? "+" : "−"} ${esc(formatBRL(f.amount) || "R$ 0,00")}</span>
              </button>
              ${bankDeleteButton("finance", f.id, "lançamento")}
            </div>`;
        }).join("")
      : `<div class="bank-empty">Nenhum pagamento ou reembolso registrado para este cliente.</div>`;

    const section = (icon, title, count, inner) => `
      <section class="bank-section">
        <div class="bank-section-head">
          <h4><svg class="icon"><use href="#${icon}"/></svg>${esc(title)}<span class="bank-count">${count}</span></h4>
        </div>
        <div class="bank-list">${inner}</div>
      </section>`;

    box.innerHTML = `
      <div class="bank-summary">
        <div class="bank-stat"><span>Laudos</span><strong>${laudosList.length}</strong></div>
        <div class="bank-stat"><span>Recibos</span><strong>${recibosList.length}</strong><small>${esc(formatBRL(receivedTotal) || "R$ 0,00")}</small></div>
        <div class="bank-stat"><span>Orçamentos</span><strong>${orcamentosList.length}</strong></div>
        <div class="bank-stat is-refund"><span>Reembolsos</span><strong>${esc(formatBRL(refundTotal) || "R$ 0,00")}</strong></div>
      </div>
      ${section("i-file", "Laudos", laudosList.length, laudosHtml)}
      ${section("i-receipt", "Recibos", recibosList.length, recibosHtml)}
      ${section("i-tag", "Orçamentos", orcamentosList.length, orcamentosHtml)}
      ${section("i-wallet", "Pagamentos e reembolsos", financeList.length, financeHtml)}
    `;
  }

  function openClientBank(id) {
    const client = clientes.find((c) => c.id === id);
    if (!client) return;
    clientBankId = id;
    renderClientBank();
    body.classList.add("modal-open");
    openDialog($("#clientBankDialog"));
  }

  function closeClientBank() {
    const dlg = $("#clientBankDialog");
    if (dlg && dlg.open) dlg.close();
    clientBankId = "";
    body.classList.remove("modal-open");
  }

  function openTeamClientEdit(item, ctx) {
    if (!item) return;
    teamEditing = { ...ctx, kind: "clientes", authorId: ctx.authorId, id: item.id };
    renderTeamEditBars();
    editingClientId = item.id;
    const title = $("#clientDialogTitle");
    if (title) title.textContent = "Editar cliente";
    const deleteBtn = $("#clientDeleteBtn");
    if (deleteBtn) deleteBtn.hidden = true;
    fillClientDialogFields(item);
    body.classList.add("modal-open");
    openDialog(els.clientDialog);
  }

  function closeClientDialog() {
    const ctx = teamEditing && teamEditing.kind === "clientes" ? { ...teamEditing } : null;
    if (els.clientDialog.open) els.clientDialog.close();
    if (ctx) {
      editingClientId = null;
      teamEditing = null;
      renderTeamEditBars();
      body.classList.remove("modal-open");
      finishTeamEdit(ctx, "clientes");
      showToast("Edição cancelada.");
      return;
    }
    body.classList.remove("modal-open");
  }

  function fillClientDialogFromCnpj(data) {
    const info = addressFromCnpj(data);
    const companyName = String(data.razao_social || "").trim();
    const tradeName = String(data.nome_fantasia || "").trim();
    const set = (id, value) => {
      const input = document.getElementById(id);
      if (input && value) input.value = value;
    };
    const nameInput = document.getElementById("clientEditName");
    if (nameInput && !nameInput.value.trim()) nameInput.value = tradeName || companyName;
    const companyInput = document.getElementById("clientEditCompany");
    if (companyInput && !companyInput.value.trim()) companyInput.value = companyName;
    set("clientEditAddress", info.street);
    set("clientEditNumber", info.number);
    set("clientEditNeighborhood", info.neighborhood);
    set("clientEditCity", info.city);
    set("clientEditCep", info.cep);
    set("clientEditPhone", info.phone);
    set("clientEditEmail", info.email);
  }

  async function lookupClientEditCep(cep) {
    setClientCepStatus("Buscando endereço…");
    if (!navigator.onLine) {
      setClientCepStatus("Sem conexão para buscar o CEP.", "error");
      return;
    }
    const controller = new AbortController();
    clientCepController = controller;
    try {
      const data = await requestCepData(cep, controller.signal);
      if (clientCepController !== controller) return;
      clientCepController = null;
      if (!data) {
        setClientCepStatus("CEP não encontrado. Confira o número.", "error");
        return;
      }
      const set = (id, value) => {
        const input = document.getElementById(id);
        if (input && value) input.value = value;
      };
      set("clientEditAddress", data.street);
      set("clientEditNeighborhood", data.neighborhood);
      set("clientEditCity", data.city);
      setClientCepStatus("Endereço preenchido pelo CEP.", "ok");
    } catch {
      if (clientCepController === controller) {
        clientCepController = null;
        setClientCepStatus("Não foi possível buscar o CEP agora.", "error");
      }
    }
  }

  function scheduleClientCepLookup(value) {
    clearTimeout(clientCepTimer);
    if (clientCepController) clientCepController.abort();
    clientCepController = null;
    const cep = String(value || "").replace(/\D/g, "");
    if (cep.length !== 8) {
      setClientCepStatus("");
      return;
    }
    clientCepTimer = setTimeout(() => lookupClientEditCep(cep), 350);
  }

  async function saveClientDialog() {
    const isTeam = !!(teamEditing && teamEditing.kind === "clientes");
    const teamCtx = isTeam ? { ...teamEditing } : null;
    const client = isTeam
      ? teamData.clientes.find((c) => c.id === editingClientId && c.__authorId === teamCtx.authorId)
      : clientes.find((c) => c.id === editingClientId);
    const creating = !isTeam && !editingClientId;
    if (!client && !creating) {
      closeClientDialog();
      return;
    }
    const values = {};
    Object.entries(CLIENT_EDIT_FIELDS).forEach(([fieldId, key]) => {
      const input = document.getElementById(fieldId);
      values[key] = input ? input.value.trim() : "";
    });
    if (!values.name) {
      const input = $("#clientEditName");
      if (input) {
        input.classList.add("invalid");
        input.focus();
      }
      showToast("Informe o nome do cliente.", "error");
      return;
    }
    values.cnpj = formatCpfCnpj(values.cnpj);
    values.cep = formatCep(values.cep);
    if (creating) {
      const rec = {
        id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
        ...values,
        updatedAt: new Date().toISOString()
      };
      clientes.unshift(rec);
      clientes.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
      persistClientes();
      renderHome();
      renderClientes();
      fillSavedClientSelect();
      fillReceiptClientSelect();
      fillBudgetClientSelect();
      closeClientDialog();
      showToast("Cliente salvo.");
      return;
    }
    const rec = { ...client, ...values, updatedAt: new Date().toISOString() };
    if (isTeam) {
      const saved = await saveTeamEditedItem("clientes", rec, { authorId: teamCtx.authorId });
      if (!saved) return;
      if (els.clientDialog.open) els.clientDialog.close();
      body.classList.remove("modal-open");
      finishTeamEdit(teamCtx, "clientes");
      return;
    }
    clientes = clientes.map((c) => (c.id === client.id ? rec : c));
    clientes.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    persistClientes();
    renderHome();
    renderClientes();
    fillSavedClientSelect();
    fillReceiptClientSelect();
    closeClientDialog();
    showToast("Cliente atualizado.");
  }

  function requestDeleteClient(id, { fromDialog = false } = {}) {
    const client = clientes.find((c) => c.id === id);
    if (!client) return;
    if (fromDialog) closeClientDialog();
    const countLaudos = laudos.filter((l) => norm(l.clientName || (l.state && l.state.clientName)) === norm(client.name)).length;
    const countRecibos = recibos.filter((r) => norm(r.payerName || (r.state && r.state.payerName)) === norm(client.name)).length;
    const docs = [];
    if (countLaudos) docs.push(`${countLaudos} laudo${countLaudos === 1 ? "" : "s"}`);
    if (countRecibos) docs.push(`${countRecibos} recibo${countRecibos === 1 ? "" : "s"}`);
    askConfirm({
      title: "Excluir este cliente?",
      text: `${client.name} será removido da lista.${docs.length ? ` Os ${docs.join(" e ")} já salvos continuam guardados.` : ""}`,
      okLabel: "Excluir",
      danger: true
    }, () => {
      clientes = clientes.filter((c) => c.id !== id);
      persistClientes();
      renderHome();
      renderClientes();
      fillSavedClientSelect();
      fillReceiptClientSelect();
      showToast("Cliente excluído.");
    });
  }

  /* ---------------- agenda ---------------- */

  const AGENDA_FIELDS = {
    agendaName: "name",
    agendaPhone: "phone",
    agendaService: "service",
    agendaDate: "date",
    agendaTime: "time",
    agendaDuration: "duration",
    agendaStatus: "status",
    agendaCep: "cep",
    agendaAddress: "address",
    agendaNumber: "number",
    agendaComplement: "complement"
  };

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function agendaDateTime(item) {
    if (!item || !item.date || !item.time) return null;
    const date = new Date(`${item.date}T${item.time}:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function agendaEndDate(item) {
    const date = agendaDateTime(item);
    if (!date) return null;
    return new Date(date.getTime() + (Number(item.duration) || 60) * 60000);
  }

  function agendaIsPast(item) {
    const end = agendaEndDate(item);
    return !end || end.getTime() < Date.now();
  }

  function agendaWhenText(item) {
    const date = agendaDateTime(item);
    if (!date) return item.date || "";
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diff = Math.round((day - today) / 86400000);
    let label;
    if (diff === 0) label = "Hoje";
    else if (diff === 1) label = "Amanhã";
    else if (diff === -1) label = "Ontem";
    else label = date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
    return `${label} · ${item.time}`;
  }

  function agendaPhoneDigits(phone) {
    let digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) digits = digits.replace(/^0+/, "");
    if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
    return digits;
  }

  function agendaWhatsAppUrl(item) {
    const phone = agendaPhoneDigits(item.phone);
    if (!phone) return "";
    const when = `${formatDateBR(item.date)} às ${item.time}`;
    const service = String(item.service || "").trim();
    const text = [
      `Olá, ${String(item.name || "").trim() || "tudo bem"}!`,
      `Aqui é da ${companyDisplayName()}.`,
      `Confirmando seu atendimento ${when}${service ? ` — ${service}` : ""}.`,
      `Qualquer dúvida, é só responder esta mensagem.`
    ].join(" ");
    return `whatsapp://send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}`;
  }

  function agendaWazeUrl(item) {
    const address = String(item.address || "").trim();
    if (!address) return "";
    return `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;
  }

  function agendaMapsUrl(item) {
    const address = String(item.address || "").trim();
    if (!address) return "";
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }

  function setAgendaCepStatus(message, tone = "") {
    const el = $("#agendaCepStatus");
    if (!el) return;
    el.textContent = message || "";
    if (tone) el.dataset.state = tone;
    else delete el.dataset.state;
  }

  function cancelAgendaCepLookup() {
    clearTimeout(agendaCepTimer);
    agendaCepTimer = null;
    if (agendaCepController) {
      agendaCepController.abort();
      agendaCepController = null;
    }
  }

  function toggleAgendaNumber(show) {
    const field = $("#agendaNumberField");
    if (!field) return;
    field.hidden = !show;
    const compField = $("#agendaComplementField");
    if (compField) compField.hidden = !show;
    if (!show) {
      const input = $("#agendaNumber");
      if (input) input.value = "";
      const comp = $("#agendaComplement");
      if (comp) comp.value = "";
    }
  }

  function composeAgendaAddress({ address, number, complement, cep, data }) {
    const street = String(address || "").trim();
    const num = String(number || "").trim();
    const comp = String(complement || "").trim();
    const line1 = [[street, num].filter(Boolean).join(", "), comp].filter(Boolean).join(", ");
    if (!cep || !data) return line1;
    const city = data.city ? (data.state ? `${data.city}-${data.state}` : data.city) : "";
    const line2 = [String(data.neighborhood || "").trim(), city].filter(Boolean).join(", ");
    return [line1, line2].filter(Boolean).join(" - ");
  }

  function applyAgendaCepData(data) {
    agendaCepData = data;
    const addressInput = $("#agendaAddress");
    if (addressInput && data.street) {
      addressInput.value = data.street;
      addressInput.classList.remove("invalid");
      flashCepField(addressInput);
    }
    toggleAgendaNumber(true);
    const numberInput = $("#agendaNumber");
    if (numberInput) {
      requestAnimationFrame(() => {
        if (!numberInput.value) numberInput.focus({ preventScroll: true });
      });
    }
  }

  async function lookupAgendaCep(cep) {
    agendaCepTimer = null;
    setAgendaCepStatus("Buscando endereço…", "loading");
    if (!navigator.onLine) {
      setAgendaCepStatus("Sem conexão para buscar o CEP. Preencha o endereço manualmente.", "error");
      return;
    }
    const controller = new AbortController();
    agendaCepController = controller;
    try {
      const data = await requestCepData(cep, controller.signal);
      if (agendaCepController !== controller) return;
      agendaCepController = null;
      if (!data) {
        setAgendaCepStatus("CEP não encontrado. Confira o número ou preencha manualmente.", "error");
        return;
      }
      writeCepCache(cep, data);
      agendaCepDataCep = cep;
      applyAgendaCepData(data);
      if (data.street) {
        setAgendaCepStatus("Endereço preenchido. Informe apenas o número.", "success");
      } else {
        setAgendaCepStatus("CEP localizado, mas sem rua. Complete o endereço e o número.", "error");
      }
    } catch (err) {
      if (agendaCepController === controller) agendaCepController = null;
      if (err && err.name === "AbortError") return;
      setAgendaCepStatus("Não foi possível buscar o CEP agora.", "error");
    }
  }

  function scheduleAgendaCepLookup(value) {
    const cep = String(value || "").replace(/\D/g, "");
    cancelAgendaCepLookup();

    if (!cep.length) {
      setAgendaCepStatus("");
      if (agendaCepData) {
        const addressInput = $("#agendaAddress");
        const numberInput = $("#agendaNumber");
        const complementInput = $("#agendaComplement");
        if (addressInput) {
          addressInput.value = composeAgendaAddress({
            address: addressInput.value,
            number: numberInput ? numberInput.value : "",
            complement: complementInput ? complementInput.value : "",
            cep: "clear",
            data: agendaCepData
          });
        }
        agendaCepData = null;
        agendaCepDataCep = "";
        toggleAgendaNumber(false);
      }
      return;
    }

    if (cep.length < 8) {
      setAgendaCepStatus("Digite os 8 números do CEP.");
      return;
    }

    const cached = readCepCache(cep);
    if (cached) {
      agendaCepDataCep = cep;
      applyAgendaCepData(cached);
      setAgendaCepStatus("Endereço preenchido. Informe apenas o número.", "success");
      return;
    }

    setAgendaCepStatus("Buscando endereço…", "loading");
    agendaCepTimer = setTimeout(() => lookupAgendaCep(cep), 360);
  }

  function agendaStatusInfo(item) {
    const label = String((item && item.status) || "Agendado").trim() || "Agendado";
    const key = norm(label);
    const map = {
      agendado: "is-agendado",
      confirmado: "is-confirmado",
      reagendado: "is-reagendado",
      concluido: "is-concluido",
      cancelado: "is-cancelado"
    };
    return { label, className: map[key] || "is-agendado", key };
  }

  const AGENDA_ACTIVE_STATUSES = new Set(["agendado", "confirmado"]);

  function agendaIsActive(item) {
    return AGENDA_ACTIVE_STATUSES.has(agendaStatusInfo(item).key);
  }

  function agendaStatusValue(item) {
    const map = {
      agendado: "Agendado",
      confirmado: "Confirmado",
      reagendado: "Reagendado",
      concluido: "Concluído",
      cancelado: "Cancelado"
    };
    return map[agendaStatusInfo(item).key] || "Agendado";
  }

  function agendaCardHTML(item, { compact = false } = {}) {
    const past = agendaIsPast(item);
    const phone = String(item.phone || "").trim();
    const waze = agendaWazeUrl(item);
    const maps = agendaMapsUrl(item);
    const whats = agendaWhatsAppUrl(item);
    const meta = [item.service, phone].filter(Boolean).join(" · ");
    const status = agendaStatusInfo(item);
    const weekday = formatWeekdayBR(item.date);
    const weekdayShort = formatWeekdayLabelBR(item.date);
    if (compact) {
      return `
        <article class="agenda-row${past ? " is-past" : ""}" data-agenda-open="${esc(item.id)}">
          <span class="agenda-row-time">${esc(item.time || "-")}</span>
          <button type="button" class="agenda-row-body" data-agenda-open="${esc(item.id)}" aria-label="Abrir compromisso de ${esc(item.name || "cliente")}">
            <strong>${esc(item.name || "Cliente")}</strong>
            <span>${esc([agendaWhenText(item), item.service].filter(Boolean).join(" · "))}</span>
          </button>
          <span class="agenda-status ${status.className}">${esc(status.label)}</span>
          ${waze ? `<a class="agenda-row-go" href="${esc(waze)}" target="_blank" rel="noopener" aria-label="Abrir no Waze"><svg class="icon"><use href="#i-navigation"/></svg></a>` : ""}
        </article>`;
    }
    return `
      <article class="agenda-card${past ? " is-past" : ""}" data-agenda-open="${esc(item.id)}">
        <div class="agenda-time-block">
          <strong>${esc(item.time || "-")}</strong>
          <span>${esc(formatDateBR(item.date) || "")}</span>
          ${weekdayShort ? `<span class="agenda-weekday${weekdayShort.length > 5 ? " is-long" : ""}" title="${esc(weekday)}">${esc(weekdayShort)}</span>` : ""}
        </div>
        <button type="button" class="agenda-card-body" data-agenda-open="${esc(item.id)}" aria-label="Abrir compromisso de ${esc(item.name || "cliente")}">
          <span class="agenda-card-kicker">
            <span class="agenda-status ${status.className}">${esc(status.label)}</span>
            ${item.duration ? `<span class="agenda-card-duration">${Number(item.duration)} min</span>` : ""}
          </span>
          <strong class="agenda-card-name">${esc(item.name || "Cliente")}</strong>
          ${meta ? `<span class="agenda-card-meta">${esc(meta)}</span>` : ""}
          ${item.address ? `<span class="agenda-card-address"><svg class="icon"><use href="#i-map"/></svg>${esc(item.address)}</span>` : ""}
        </button>
        <div class="agenda-card-actions">
          ${waze ? `<a class="agenda-action primary" href="${esc(waze)}" target="_blank" rel="noopener"><svg class="icon"><use href="#i-navigation"/></svg><span>Waze</span></a>` : ""}
          ${maps ? `<a class="agenda-action" href="${esc(maps)}" target="_blank" rel="noopener" title="Abrir no Google Maps" aria-label="Abrir no Google Maps"><svg class="icon"><use href="#i-map"/></svg><span>Maps</span></a>` : ""}
          ${whats ? `<a class="agenda-action whats" href="${esc(whats)}" title="Abrir no WhatsApp" aria-label="Abrir no WhatsApp"><svg class="icon"><use href="#i-whatsapp"/></svg><span>WhatsApp</span></a>` : ""}
          <button type="button" class="agenda-action" data-agenda-edit="${esc(item.id)}" aria-label="Editar compromisso" title="Editar compromisso"><svg class="icon"><use href="#i-pen"/></svg></button>
          <button type="button" class="agenda-action danger" data-agenda-del="${esc(item.id)}" aria-label="Excluir compromisso" title="Excluir compromisso"><svg class="icon"><use href="#i-trash"/></svg></button>
        </div>
      </article>`;
  }

  function homeSlideCardHTML(item) {
    const status = agendaStatusInfo(item);
    const past = agendaIsPast(item);
    const name = String(item.name || "Cliente").trim() || "Cliente";
    const service = String(item.service || "").trim();
    const address = String(item.address || "").trim();
    const dateText = formatDateBR(item.date || "");
    const weekdayText = formatWeekdayLabelBR(item.date || "");
    const attrs = agendaWazeUrl(item)
      ? `role="button" tabindex="0" data-home-agenda-route="${esc(item.id)}" title="Abrir rota no Waze ou Google Maps"`
      : `data-agenda-open="${esc(item.id)}"`;
    return `
      <article class="d2-slide-card${past ? " is-past" : ""}" ${attrs}>
        <div class="d2-slide-top">
          <span class="d2-slide-when">
            <span class="d2-slide-time">${esc(item.time || "—")}</span>
            <span class="d2-slide-date">${esc(dateText)}</span>
            ${weekdayText ? `<span class="d2-slide-weekday">${esc(weekdayText)}</span>` : ""}
          </span>
          <span class="d2-slide-tag ${status.className}">${esc(status.label)}</span>
        </div>
        <span class="d2-slide-main">
          <strong class="d2-slide-name">${esc(name)}</strong>
          <span class="d2-slide-service">${esc(service || "Serviço não informado")}</span>
          <span class="d2-slide-address"><svg class="ic ic-xs"><use href="#i-map"/></svg>${esc(address || "Sem endereço")}</span>
        </span>
      </article>`;
  }

  function openAgendaRouteDialog(id) {
    const item = agenda.find((a) => a.id === id);
    if (!item) return;
    const waze = agendaWazeUrl(item);
    const maps = agendaMapsUrl(item);
    if (!waze && !maps) {
      openAgendaDetail(id);
      return;
    }
    setText("routeTitle", String(item.name || "Compromisso").trim() || "Compromisso");
    setText("routeMeta", [formatDateBR(item.date), item.time].filter(Boolean).join(" · "));
    setText("routeAddress", String(item.address || "").trim());
    const wazeLink = $("#routeWaze");
    if (wazeLink) {
      if (waze) {
        wazeLink.href = waze;
        wazeLink.hidden = false;
      } else {
        wazeLink.hidden = true;
      }
    }
    const mapsLink = $("#routeMaps");
    if (mapsLink) {
      if (maps) {
        mapsLink.href = maps;
        mapsLink.hidden = false;
      } else {
        mapsLink.hidden = true;
      }
    }
    body.classList.add("modal-open");
    openDialog($("#routeDialog"));
  }

  function closeAgendaRouteDialog() {
    const dialog = $("#routeDialog");
    if (dialog && dialog.open) dialog.close();
    body.classList.remove("modal-open");
  }

  function renderHomeAgenda() {
    const box = $("#homeAgenda");
    if (!box) return;
    const upcoming = agenda
      .filter((item) => agendaIsActive(item) && !agendaIsPast(item))
      .sort((a, b) => (agendaDateTime(a) || 0) - (agendaDateTime(b) || 0));
    setText("homeAgendaCount", String(upcoming.length));
    renderHomeAgendaDots(upcoming.length);
    if (!upcoming.length) {
      box.innerHTML = `
        <div class="d2-slider-empty">
          <span class="d2-slider-empty-ico"><svg class="ic"><use href="#i-calendar"/></svg></span>
          <div>
            <strong>Nenhum compromisso hoje</strong>
            <span>Agende um horário e receba lembrete com atalho para o Waze.</span>
          </div>
        </div>`;
      return;
    }
    box.innerHTML = upcoming.map(homeSlideCardHTML).join("") + `<span class="d2-slide-peek" aria-hidden="true"></span>`;
    box.scrollLeft = 0;
    requestAnimationFrame(syncHomeAgendaDots);
  }

  function renderHomeAgendaDots(count) {
    const dots = $("#homeAgendaDots");
    if (!dots) return;
    dots.innerHTML = count > 1
      ? Array.from({ length: count }, (_, i) => `<button type="button" class="d2-slide-dot${i === 0 ? " is-active" : ""}" data-home-agenda-dot="${i}" aria-label="Ir para o compromisso ${i + 1}"></button>`).join("")
      : "";
  }

  function syncHomeAgendaDots() {
    const box = $("#homeAgenda");
    const dots = $("#homeAgendaDots");
    if (!box || !dots) return;
    const cards = $$(".d2-slide-card", box);
    if (!cards.length) return;
    let active = 0;
    let best = Infinity;
    const boxLeft = box.getBoundingClientRect().left;
    cards.forEach((card, index) => {
      const dist = Math.abs(card.getBoundingClientRect().left - boxLeft);
      if (dist < best) { best = dist; active = index; }
    });
    $$(".d2-slide-dot", dots).forEach((dot, index) => dot.classList.toggle("is-active", index === active));
  }

  function scrollHomeAgendaTo(index) {
    const box = $("#homeAgenda");
    if (!box) return;
    const card = $$(".d2-slide-card", box)[index];
    if (card) box.scrollTo({ left: card.offsetLeft - box.offsetLeft, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  function agendaArchivedGroups() {
    const groups = { concluido: [], reagendado: [], cancelado: [] };
    agenda.forEach((item) => {
      const key = agendaStatusInfo(item).key;
      if (groups[key]) groups[key].push(item);
    });
    Object.values(groups).forEach((items) => {
      items.sort((a, b) => (agendaDateTime(b) || 0) - (agendaDateTime(a) || 0));
    });
    return groups;
  }

  function agendaArchiveBreakdownHTML(groups) {
    return [
      [groups.concluido.length, "concluído", "concluídos", "is-done"],
      [groups.reagendado.length, "reagendado", "reagendados", ""],
      [groups.cancelado.length, "cancelado", "cancelados", ""]
    ].filter(([count]) => count > 0)
      .map(([count, singular, plural, className]) => `<span class="agenda-archive-count ${className}">${count} ${count === 1 ? singular : plural}</span>`)
      .join('<span class="agenda-archive-sep"> · </span>');
  }

  function agendaArchiveSummaryHTML(groups) {
    const total = groups.concluido.length + groups.reagendado.length + groups.cancelado.length;
    if (!total) return "";
    const breakdown = agendaArchiveBreakdownHTML(groups);
    return `
      <button type="button" class="agenda-archive-card" data-agenda-archive-open aria-label="Abrir ${total} compromisso${total === 1 ? "" : "s"} arquivado${total === 1 ? "" : "s"}">
        <span class="agenda-archive-icon"><svg class="icon"><use href="#i-list"/></svg></span>
        <span class="agenda-archive-copy">
          <strong>${total} arquivado${total === 1 ? "" : "s"}</strong>
          <span>${breakdown}</span>
        </span>
        <span class="agenda-archive-go"><svg class="icon"><use href="#i-arrow-right"/></svg></span>
      </button>`;
  }

  function agendaArchiveItemHTML(item) {
    const status = agendaStatusInfo(item);
    const when = [formatDateBR(item.date), item.time].filter(Boolean).join(" às ");
    const meta = [item.service, item.phone].filter(Boolean).join(" · ");
    return `
      <article class="agenda-archive-item" data-agenda-open="${esc(item.id)}">
        <button type="button" class="agenda-archive-item-body" data-agenda-open="${esc(item.id)}" aria-label="Abrir compromisso de ${esc(item.name || "cliente")}">
          <span class="agenda-archive-item-top">
            <span class="agenda-status ${status.className}">${esc(status.label)}</span>
            <span class="agenda-archive-item-when">${esc(when)}</span>
          </span>
          <strong>${esc(item.name || "Cliente")}</strong>
          <span class="agenda-archive-item-meta">${esc(meta || "Sem serviço ou telefone")}</span>
          ${item.address ? `<span class="agenda-archive-item-address"><svg class="icon"><use href="#i-map"/></svg>${esc(item.address)}</span>` : ""}
        </button>
        <span class="agenda-archive-item-go"><svg class="icon"><use href="#i-arrow-right"/></svg></span>
      </article>`;
  }

  function renderAgendaArchiveDialog() {
    const groups = agendaArchivedGroups();
    const total = groups.concluido.length + groups.reagendado.length + groups.cancelado.length;
    const text = $("#agendaArchiveText");
    if (text) {
      if (total) text.innerHTML = agendaArchiveBreakdownHTML(groups);
      else text.textContent = "Nenhum compromisso arquivado.";
    }
    const list = $("#agendaArchiveList");
    if (!list) return;
    if (!total) {
      list.innerHTML = emptyStateHTML({
        icon: "i-calendar",
        title: "Nada arquivado",
        text: "Compromissos concluídos, reagendados ou cancelados aparecem aqui.",
        action: false
      });
      return;
    }
    list.innerHTML = [
      ["Concluídos", groups.concluido, "is-done"],
      ["Reagendados", groups.reagendado, ""],
      ["Cancelados", groups.cancelado, ""]
    ].filter(([, items]) => items.length).map(([title, items, className]) => `
      <section class="agenda-archive-section ${className}">
        <h4 class="agenda-archive-section-title"><span>${title}</span><span>${items.length}</span></h4>
        <div class="agenda-archive-items">${items.map(agendaArchiveItemHTML).join("")}</div>
      </section>`).join("");
  }

  function openAgendaArchive() {
    renderAgendaArchiveDialog();
    openDialog($("#agendaArchiveDialog"));
  }

  function closeAgendaArchive() {
    const dialog = $("#agendaArchiveDialog");
    if (dialog && dialog.open) dialog.close();
    body.classList.remove("modal-open");
  }

  function renderAgenda() {
    const list = $("#agendaList");
    if (!list) return;
    const active = agenda.filter(agendaIsActive);
    const upcoming = active
      .filter((item) => !agendaIsPast(item))
      .sort((a, b) => (agendaDateTime(a) || 0) - (agendaDateTime(b) || 0));
    const past = active
      .filter((item) => agendaIsPast(item))
      .sort((a, b) => (agendaDateTime(b) || 0) - (agendaDateTime(a) || 0));
    const archived = agendaArchivedGroups();
    const archivedTotal = archived.concluido.length + archived.reagendado.length + archived.cancelado.length;

    const countParts = [`${upcoming.length} compromisso${upcoming.length === 1 ? "" : "s"} ativo${upcoming.length === 1 ? "" : "s"}`];
    if (past.length) countParts.push(`${past.length} já passaram`);
    if (archivedTotal) countParts.push(`${archivedTotal} arquivado${archivedTotal === 1 ? "" : "s"}`);
    setText("agendaCount", countParts.join(" · "));

    if (!agenda.length) {
      list.innerHTML = emptyStateHTML({
        icon: "i-calendar",
        title: "Sua agenda está vazia",
        text: "Salve o cliente, o horário e o endereço para ir direto pelo Waze.",
        action: true,
        actionLabel: "Novo compromisso",
        actionAttr: "data-agenda-new"
      });
      renderAgendaTeam();
      return;
    }

    const parts = [];
    if (upcoming.length) {
      parts.push(`<div class="agenda-group"><h3 class="agenda-group-title">Próximos</h3>${upcoming.map((item) => agendaCardHTML(item)).join("")}</div>`);
    }
    if (past.length) {
      parts.push(`<div class="agenda-group"><h3 class="agenda-group-title">Já passaram</h3>${past.map((item) => agendaCardHTML(item)).join("")}</div>`);
    }
    const archiveCard = agendaArchiveSummaryHTML(archived);
    if (archiveCard) parts.push(archiveCard);
    if (!parts.length) {
      list.innerHTML = emptyStateHTML({
        icon: "i-calendar",
        title: "Nenhum compromisso ativo",
        text: "Crie um novo compromisso para começar.",
        action: true,
        actionLabel: "Novo compromisso",
        actionAttr: "data-agenda-new"
      });
    } else {
      list.innerHTML = parts.join("");
    }
    renderAgendaTeam();
  }

  function fillAgendaClientSelect() {
    const sel = $("#agendaClientSelect");
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = `<option value="">Novo cliente</option>` + clientes
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join("");
    if (current && clientes.some((c) => c.id === current)) sel.value = current;
    syncClientPickerLabel("agendaClientSelect");
  }

  function defaultAgendaDateTime() {
    const date = new Date();
    date.setMinutes(0, 0, 0);
    date.setHours(date.getHours() + 1);
    return {
      date: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
      time: `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    };
  }

  function revealAgendaForm() {
    const dialog = $("#agendaFormDialog");
    if (!dialog) return;
    openDialog(dialog);
    requestAnimationFrame(() => {
      const input = $("#agendaCep");
      if (input && !input.value) input.focus({ preventScroll: true });
    });
  }

  function closeAgendaFormDialog() {
    const dialog = $("#agendaFormDialog");
    if (dialog && dialog.open) dialog.close();
    body.classList.remove("modal-open");
    cancelAgendaCepLookup();
  }

  function dismissAgendaForm() {
    if (teamEditing && teamEditing.kind === "agenda") {
      cancelTeamEdit();
      closeAgendaFormDialog();
      return;
    }
    closeAgendaFormDialog();
    resetAgendaForm();
  }

  function resetAgendaForm() {
    if (teamEditing && teamEditing.kind === "agenda") {
      teamEditing = null;
      renderTeamEditBars();
    }
    agendaEditingId = null;
    agendaCepData = null;
    agendaCepDataCep = "";
    cancelAgendaCepLookup();
    const when = defaultAgendaDateTime();
    const values = {
      agendaId: "",
      agendaName: "",
      agendaPhone: "",
      agendaService: "",
      agendaDate: when.date,
      agendaTime: when.time,
      agendaDuration: "60",
      agendaStatus: "Agendado",
      agendaCep: "",
      agendaAddress: "",
      agendaNumber: "",
      agendaComplement: ""
    };
    Object.entries(values).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.value = value;
    });
    toggleAgendaNumber(false);
    setAgendaCepStatus("");
    const sel = $("#agendaClientSelect");
    if (sel) sel.value = "";
    setText("agendaFormTitle", "Novo compromisso");
    const cancel = $("#agendaCancelEdit");
    if (cancel) cancel.hidden = true;
    fillAgendaClientSelect();
  }

  function fillAgendaFormFromClient(client) {
    if (!client) return;
    cancelAgendaCepLookup();
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = value || "";
    };
    const cep = formatCep(client.cep || "");
    set("agendaName", client.name);
    set("agendaPhone", client.phone);
    set("agendaCep", cep);
    set("agendaNumber", cep ? client.number || "" : "");
    set("agendaComplement", cep ? client.complement || "" : "");
    set("agendaAddress", cep
      ? client.address || ""
      : [client.address, client.number, client.complement, client.neighborhood, client.city].filter(Boolean).join(", "));
    agendaCepData = cep
      ? {
          street: client.address || "",
          neighborhood: client.neighborhood || "",
          city: client.city || "",
          state: ""
        }
      : null;
    agendaCepDataCep = cep;
    toggleAgendaNumber(Boolean(cep));
    setAgendaCepStatus(cep ? "Endereço preenchido pelo CEP. Informe apenas o número." : "");
  }

  function fillAgendaFormFromItem(item) {
    if (!item) return;
    agendaEditingId = item.id;
    cancelAgendaCepLookup();
    Object.entries(AGENDA_FIELDS).forEach(([fieldId, key]) => {
      const el = document.getElementById(fieldId);
      if (el) el.value = item[key] ?? "";
    });
    const statusSelect = $("#agendaStatus");
    if (statusSelect) statusSelect.value = item.status || "Agendado";
    const setValue = (fieldId, value) => {
      const el = document.getElementById(fieldId);
      if (el) el.value = value || "";
    };
    const cep = formatCep(item.cep || "");
    setValue("agendaCep", cep);
    setValue("agendaNumber", cep ? item.number || "" : "");
    setValue("agendaAddress", cep ? item.street || item.address || "" : item.address || "");
    agendaCepData = cep
      ? {
          street: item.street || "",
          neighborhood: item.neighborhood || "",
          city: item.city || "",
          state: item.state || ""
        }
      : null;
    agendaCepDataCep = cep;
    toggleAgendaNumber(Boolean(cep));
    setAgendaCepStatus(cep ? "Endereço preenchido pelo CEP. Informe apenas o número." : "");
    const idInput = $("#agendaId");
    if (idInput) idInput.value = item.id;
    const sel = $("#agendaClientSelect");
    if (sel) sel.value = item.clientId || "";
    syncClientPickerLabel("agendaClientSelect");
    setText("agendaFormTitle", teamEditing && teamEditing.kind === "agenda" ? `Editar compromisso de ${item.__authorName || "dependente"}` : "Editar compromisso");
    const cancel = $("#agendaCancelEdit");
    if (cancel) cancel.hidden = false;
  }

  function editAgenda(id) {
    const item = agenda.find((entry) => entry.id === id);
    if (!item) return;
    if (teamEditing) {
      teamEditing = null;
      renderTeamEditBars();
    }
    fillAgendaFormFromItem(item);
    navigate("agenda");
    revealAgendaForm();
  }

  function openTeamAgendaEdit(item, ctx) {
    if (!item) return;
    teamEditing = { ...ctx, kind: "agenda", authorId: ctx.authorId, id: item.id };
    renderTeamEditBars();
    fillAgendaFormFromItem(item);
    navigate("agenda");
    revealAgendaForm();
  }

  function openAgendaDetail(id) {
    const item = agenda.find((entry) => entry.id === id);
    if (!item) return;
    agendaDetailId = id;
    setText("agendaDetailTitle", item.name || "Compromisso");
    const when = [formatDateBR(item.date), item.time].filter(Boolean).join(" às ");
    setText("agendaDetailText", [when, item.service].filter(Boolean).join(" · ") || "Data, horário e serviço");
    const statusSelect = $("#agendaDetailStatus");
    if (statusSelect) statusSelect.value = agendaStatusValue(item);
    openDialog($("#agendaDetailDialog"));
  }

  function closeAgendaDetail() {
    const dialog = $("#agendaDetailDialog");
    if (dialog && dialog.open) dialog.close();
    body.classList.remove("modal-open");
  }

  function saveAgendaStatus() {
    const item = agenda.find((entry) => entry.id === agendaDetailId);
    if (!item) {
      closeAgendaDetail();
      return;
    }
    const statusSelect = $("#agendaDetailStatus");
    const status = (statusSelect && statusSelect.value) || "Agendado";
    agenda = agenda.map((entry) => (entry.id === item.id ? { ...entry, status, updatedAt: new Date().toISOString() } : entry));
    persistAgenda();
    closeAgendaDetail();
    renderAgenda();
    renderHomeAgenda();
    showToast(status === "Agendado" || status === "Confirmado" ? "Compromisso de volta à agenda ativa." : `Compromisso movido para ${status.toLowerCase()}.`);
  }

  function editAgendaFromDetail() {
    const id = agendaDetailId;
    if (!id) return;
    closeAgendaDetail();
    editAgenda(id);
  }

  function deleteAgendaFromDetail() {
    const id = agendaDetailId;
    if (!id) return;
    closeAgendaDetail();
    requestDeleteAgenda(id);
  }

  async function saveAgendaForm() {
    const isTeam = !!(teamEditing && teamEditing.kind === "agenda");
    const teamCtx = isTeam ? { ...teamEditing } : null;
    const values = {};
    Object.entries(AGENDA_FIELDS).forEach(([fieldId, key]) => {
      const el = document.getElementById(fieldId);
      values[key] = el ? el.value.trim() : "";
    });
    const pick = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : "";
    };
    const clientId = pick("agendaClientSelect");
    values.duration = Number(values.duration) || 60;
    values.phone = formatPhoneBR(values.phone);
    const cep = formatCep(values.cep || "");
    const number = String(values.number || "").trim();
    const complement = String(values.complement || "").trim();
    const street = String(values.address || "").trim();
    const cepData = cep && cep === agendaCepDataCep ? agendaCepData : null;
    values.cep = cep;
    values.number = cep ? number : "";
    values.complement = cep ? complement : "";
    values.address = composeAgendaAddress({ address: street, number, complement, cep, data: cepData });
    values.street = cep ? street : "";
    values.neighborhood = cepData ? String(cepData.neighborhood || "").trim() : "";
    values.city = cepData ? String(cepData.city || "").trim() : "";
    values.state = cepData ? String(cepData.state || "").trim() : "";
    if (!values.name && clientId) {
      const client = clientes.find((entry) => entry.id === clientId);
      if (client) values.name = client.name || "";
    }
    if (!values.date || !values.time) {
      const input = $("#agendaDate");
      if (input) {
        input.classList.add("invalid");
        input.focus();
      }
      showToast("Informe a data e o horário.", "error");
      return false;
    }

    const existing = isTeam
      ? teamData.agenda.find((item) => item.id === agendaEditingId && item.__authorId === teamCtx.authorId)
      : agenda.find((item) => item.id === agendaEditingId);
    if (isTeam && !existing) {
      showToast("Compromisso não encontrado. Atualize a equipe.", "error");
      return false;
    }
    const now = new Date().toISOString();
    const rec = {
      id: existing ? existing.id : `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      clientId: clientId || "",
      ...values,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      notifiedReminders: []
    };
    if (isTeam) {
      const ok = await saveTeamEditedItem("agenda", rec, { authorId: teamCtx.authorId });
      if (!ok) return false;
      resetAgendaForm();
      closeAgendaFormDialog();
      finishTeamEdit(teamCtx, "agenda");
      return true;
    }
    if (existing) agenda = agenda.map((item) => (item.id === rec.id ? rec : item));
    else agenda.unshift(rec);
    persistAgenda();
    resetAgendaForm();
    closeAgendaFormDialog();
    renderAgenda();
    renderHomeAgenda();
    checkAgendaReminders();
    showToast(existing ? "Compromisso atualizado." : "Compromisso salvo na agenda.");
    return true;
  }

  function requestDeleteAgenda(id) {
    const item = agenda.find((entry) => entry.id === id);
    if (!item) return;
    askConfirm({
      title: "Excluir este compromisso?",
      text: `${item.name || "O compromisso"} de ${formatDateBR(item.date)} às ${item.time} será removido da agenda.`,
      okLabel: "Excluir",
      danger: true
    }, () => {
      agenda = agenda.filter((entry) => entry.id !== id);
      persistAgenda();
      if (agendaEditingId === id) resetAgendaForm();
      renderAgenda();
      renderHomeAgenda();
      showToast("Compromisso excluído.");
    });
  }

  function notificationSupported() {
    return "Notification" in window;
  }

  function updateAgendaNotifyStatus() {
    const status = $("#agendaNotifyStatus");
    const button = $("#agendaNotifyBtn");
    if (!status || !button) return;
    if (!notificationSupported()) {
      status.textContent = "Este navegador não mostra notificações. Os avisos aparecem dentro do app.";
      button.textContent = "Somente no app";
      button.disabled = true;
      return;
    }
    button.disabled = false;
    if (Notification.permission === "granted") {
      status.textContent = "Lembretes ativos: 1 hora antes e a cada 10 minutos até o horário.";
      button.textContent = "Testar lembrete";
    } else if (Notification.permission === "denied") {
      status.textContent = "Notificações bloqueadas. Libere nas configurações do navegador para receber os avisos.";
      button.textContent = "Como ativar";
    } else {
      status.textContent = "Ative para avisar 1 hora antes e a cada 10 minutos.";
      button.textContent = "Ativar lembretes";
    }
  }

  async function enableAgendaNotifications() {
    if (!notificationSupported()) {
      showToast("Seu navegador não permite notificações. Os avisos aparecem no app.", "error");
      return;
    }
    if (Notification.permission === "granted") {
      const ok = showLocalNotification("G Laudos — teste", "Os lembretes da agenda estão funcionando.", "glaudos-test");
      if (!ok) showToast("Pedido enviado. Se não aparecer, confira as permissões do sistema.", "error");
      else showToast("Lembrete de teste enviado.");
      return;
    }
    if (Notification.permission === "denied") {
      showToast("As notificações estão bloqueadas. Abra as configurações do site no navegador e permita notificações.", "error");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      safeStorageSet(NOTIFY_PREF_KEY, permission);
      updateAgendaNotifyStatus();
      if (permission === "granted") {
        showToast("Lembretes ativados.");
        showLocalNotification("G Laudos — lembretes ativos", "Você será avisado 1 hora antes e a cada 10 minutos até o horário do compromisso.", "glaudos-welcome");
        checkAgendaReminders();
      } else {
        showToast("Sem permissão, os avisos só aparecem com o app aberto.", "error");
      }
    } catch {
      showToast("Não foi possível ativar as notificações agora.", "error");
    }
  }

  function showLocalNotification(title, body, tag = "glaudos-agenda") {
    if (!notificationSupported() || Notification.permission !== "granted") return false;
    const iconUrl = new URL("assets/icons/icon-192.png", location.href).href;
    const badgeUrl = new URL("assets/icons/favicon-32.png", location.href).href;
    const appUrl = new URL("index.html#/agenda", location.href).href;
    const options = {
      body,
      icon: iconUrl,
      badge: badgeUrl,
      tag,
      renotify: true,
      data: { url: appUrl }
    };
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => registration.showNotification(title, options))
        .catch(() => {
          try { new Notification(title, options); } catch { /* ignore */ }
        });
      return true;
    }
    try {
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }

  function notifyAgendaItem(item, kind, minutesLeft = 60) {
    const name = item.name || "Compromisso";
    const time = item.time || "";
    const service = item.service ? ` · ${item.service}` : "";
    const beforeLabel = minutesLeft >= 60 ? "Em 1 hora" : `Em ${Math.max(1, minutesLeft)} min`;
    const title = kind === "at" ? `Agora: ${name}` : `${beforeLabel}: ${name}`;
    const body = `${time}${service}${item.address ? ` — ${item.address}` : ""}`;
    const shown = showLocalNotification(title, body, `glaudos-agenda-${item.id}-${kind}`);
    if (!shown && !document.hidden) {
      showToast(`${kind === "at" ? "Agora" : beforeLabel}: ${name} às ${time}.`);
    } else if (shown && !document.hidden) {
      showToast(`${kind === "at" ? "Compromisso agora" : "Lembrete enviado"}: ${name} às ${time}.`);
    }
  }

  function agendaReminderSlot(startMs, now) {
    let slot = null;
    for (const minutes of AGENDA_REMINDER_OFFSETS) {
      if (now >= startMs - minutes * 60000) slot = minutes;
      else break;
    }
    return slot;
  }

  function checkAgendaReminders() {
    const now = Date.now();
    let changed = false;
    agenda.forEach((item) => {
      const statusKey = agendaStatusInfo(item).key;
      if (statusKey === "cancelado" || statusKey === "concluido") return;
      const start = agendaDateTime(item);
      if (!start) return;
      const startMs = start.getTime();
      if (now < startMs - 60 * 60000 || now - startMs > 10 * 60000) return;

      if (!Array.isArray(item.notifiedReminders)) {
        item.notifiedReminders = [];
        if (item.notifiedBefore) item.notifiedReminders.push(60);
        if (item.notifiedAt) item.notifiedReminders.push(0);
        delete item.notifiedBefore;
        delete item.notifiedAt;
        changed = true;
      }

      const slot = agendaReminderSlot(startMs, now);
      if (slot === null || item.notifiedReminders.includes(slot)) return;
      item.notifiedReminders.push(slot);
      changed = true;
      notifyAgendaItem(item, slot === 0 ? "at" : "before", Math.round((startMs - now) / 60000));
    });
    if (changed) {
      persistAgenda();
      if (body.classList.contains("view-agenda")) renderAgenda();
      else if (body.classList.contains("view-home")) renderHomeAgenda();
    }
  }

  function startAgendaWatcher() {
    clearInterval(agendaNotifyTimer);
    agendaNotifyTimer = setInterval(checkAgendaReminders, 30000);
    checkAgendaReminders();
  }

  /* ---------------- financeiro ---------------- */

  const FINANCE_CATEGORIES = {
    expense: ["Transporte", "Alimentação", "Materiais", "Ferramentas", "Pagamentos", "Reembolso", "Serviços", "Outros"],
    income: ["Serviços", "Recebimento de cliente", "Venda", "Pagamentos", "Outros"]
  };

  const FINANCE_CATEGORY_RULES = [
    {
      category: "Reembolso",
      words: ["reembolso", "reembolsei", "reembolsar", "reembolsado"]
    },
    {
      category: "Pagamentos",
      words: ["pagamento", "paguei", "pagar", "salario", "comissao", "diaria", "aula", "enzo", "repasse", "adiantamento"]
    },
    {
      category: "Transporte",
      words: ["gasolina", "combustivel", "diesel", "etanol", "alcool", "posto", "uber", "taxi", "onibus", "passagem", "pedagio", "estacionamento", "lavagem", "manutencao", "mecanico", "carro", "pneu", "oleo", "revisao", "moto", "van", "caminhao", "guincho", "oficina", "peca", "pecas", "seguro", "ipva", "multa", "borracharia", "alinhamento", "balanceamento", "gnv", "carreta", "reboque", "combustivel", "estacionamento"]
    },
    {
      category: "Alimentação",
      words: ["almoco", "janta", "jantar", "lanche", "mercado", "supermercado", "padaria", "restaurante", "cafe", "cafeteria", "comida", "ifood", "refeicao", "suco", "marmita", "pizza", "acougue", "hamburguer", "lanchonete", "sorvete", "doceria", "feira", "hortifruti", "padoca", "cesta basica", "agua mineral", "refrigerante", "cerveja"]
    },
    {
      category: "Materiais",
      words: ["material", "materiais", "tubo", "cano", "conexao", "joelho", "registro", "cola", "adesivo", "fita", "tinta", "cimento", "areia", "brita", "ferragem", "parafuso", "vedante", "mangueira", "valvula", "luva", "reducao", "torneira", "caixa", "agua", "esgoto"]
    },
    {
      category: "Ferramentas",
      words: ["ferramenta", "bomba", "maquina", "equipamento", "detector", "martelo", "chave", "furadeira", "serra", "esmerilhadeira", "compressor"]
    },
    {
      category: "Serviços",
      words: ["servico", "servicos", "laudo", "vistoria", "conserto", "mano", "ajudante", "terceirizado", "frete", "instalacao", "reparo"]
    }
  ];

  const FINANCE_LEGACY_CATEGORIES = {
    automovel: "Transporte",
    transporte: "Transporte"
  };

  const FINANCE_MONTHS = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  function financeMonthKey(value) {
    return String(value || todayISO()).slice(0, 7);
  }

  function financeCurrentMonthKey() {
    return todayISO().slice(0, 7);
  }

  function financeMonthLabel(key) {
    const [year, month] = String(key || financeCurrentMonthKey()).split("-");
    const name = FINANCE_MONTHS[Number(month) - 1];
    return name ? `${name} de ${year}` : "Este mês";
  }

  function financeYearLabel(year) {
    return `Ano de ${year || todayISO().slice(0, 4)}`;
  }

  function financePickerClamp() {
    const todayKey = todayISO();
    const curMonth = todayKey.slice(0, 7);
    const curYear = todayKey.slice(0, 4);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(financeSelectedDate) || financeSelectedDate > todayKey) financeSelectedDate = todayKey;
    if (!/^\d{4}-\d{2}$/.test(financeSelectedMonth) || financeSelectedMonth > curMonth) financeSelectedMonth = curMonth;
    if (!/^\d{4}$/.test(String(financeSelectedYear)) || String(financeSelectedYear) > curYear) financeSelectedYear = curYear;
  }

  function financeEntriesForPeriod() {
    financePickerClamp();
    let list;
    if (financePeriodFilter === "today") {
      list = finances.filter((item) => item.date === financeSelectedDate);
    } else if (financePeriodFilter === "year") {
      list = finances.filter((item) => String(item.date || "").slice(0, 4) === String(financeSelectedYear));
    } else {
      list = finances.filter((item) => financeMonthKey(item.date) === financeSelectedMonth);
    }
    return list
      .slice()
      .sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
  }

  function syncFinancePeriodPicker() {
    financePickerClamp();
    const todayKey = todayISO();
    const dateInput = $("#financePeriodDate");
    if (dateInput) {
      dateInput.max = todayKey;
      if (dateInput.value !== financeSelectedDate) dateInput.value = financeSelectedDate;
      dateInput.hidden = financePeriodFilter !== "today";
    }
    const monthInput = $("#financePeriodMonth");
    if (monthInput) {
      monthInput.max = todayKey.slice(0, 7);
      if (monthInput.value !== financeSelectedMonth) monthInput.value = financeSelectedMonth;
      monthInput.hidden = financePeriodFilter !== "month";
    }
    const yearSel = $("#financePeriodYear");
    if (yearSel) {
      const curYear = Number(todayKey.slice(0, 4));
      const dataYears = finances
        .map((item) => Number(String(item.date || "").slice(0, 4)))
        .filter((year) => Number.isFinite(year) && year > 1990 && year <= curYear);
      const earliest = Math.min(curYear - 5, ...(dataYears.length ? dataYears : [curYear]));
      const years = [];
      for (let year = curYear; year >= earliest; year--) years.push(String(year));
      const sig = years.join(",");
      if (yearSel.dataset.sig !== sig) {
        yearSel.dataset.sig = sig;
        yearSel.innerHTML = years.map((year) => `<option value="${year}">${year}</option>`).join("");
      }
      yearSel.value = String(financeSelectedYear);
      yearSel.hidden = financePeriodFilter !== "year";
    }
  }

  function financeMonthEntries() {
    const key = financeCurrentMonthKey();
    return finances.filter((item) => financeMonthKey(item.date) === key);
  }

  function financeTotals(entries) {
    let income = 0;
    let expense = 0;
    entries.forEach((item) => {
      const amount = Number(item.amount) || 0;
      if (item.type === "income") income += amount;
      else expense += amount;
    });
    return { income, expense, net: income - expense };
  }

  function financeTypeLabel(type) {
    return type === "income" ? "Entrada" : "Gasto";
  }

  function financeCategoryName(category) {
    const name = String(category || "").trim() || "Outros";
    return FINANCE_LEGACY_CATEGORIES[norm(name)] || name;
  }

  function categorizeFinance(text, type = "expense") {
    const key = norm(text);
    if (key) {
      const rule = FINANCE_CATEGORY_RULES.find((item) => item.words.some((word) => key.includes(norm(word))));
      if (rule) return rule.category;
    }
    return type === "income" ? "Serviços" : "Outros";
  }

  function extractFinanceAmount(text) {
    const source = String(text || "").replace(/r\$\s*/gi, " ");
    const matches = [...source.matchAll(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g)];
    if (!matches.length) return null;
    const last = matches[matches.length - 1];
    const intPart = last[1].replace(/\./g, "");
    const dec = last[2] ? `.${last[2]}` : "";
    const value = Number(`${intPart}${dec}`);
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  function financeDescriptionFromText(text) {
    return String(text || "")
      .replace(/r\$\s*/gi, " ")
      .replace(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?/g, " ")
      .replace(/\b(reais|real|conto|pila|mil)\b/gi, " ")
      .replace(/^\s*(?:gasto|gastei|despesa|entrada|receita)\b\s*(?:de|do|da|em|no|na|com)?\s*/i, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectFinanceType(text) {
    const key = norm(text);
    if (!key) return "";
    const income = /\b(entrada|entrou|recebi|recebimento|receita|ganhei|vendi|venda|faturei|cliente pagou)\b/.test(key);
    const expense = /\b(gasto|gastei|despesa|paguei|comprei|compra|custo|saida)\b/.test(key);
    if (income && !expense) return "income";
    if (expense && !income) return "expense";
    return "";
  }

  function financeCategoryOptions(type, selected) {
    const list = FINANCE_CATEGORIES[type] || FINANCE_CATEGORIES.expense;
    const categories = selected && !list.includes(selected) ? [selected, ...list] : list;
    return categories
      .map((category) => `<option value="${esc(category)}"${category === selected ? " selected" : ""}>${esc(category)}</option>`)
      .join("");
  }

  function financeRefundActive() {
    const sel = $("#financeCategory");
    return financeType === "expense" && !!sel && financeCategoryName(sel.value) === "Reembolso";
  }

  function fillFinanceClientSelect(clientId, clientName) {
    const sel = $("#financeClient");
    if (!sel) return;
    const options = [`<option value="">Selecione o cliente...</option>`];
    clientes.forEach((client) => options.push(`<option value="${esc(client.id)}">${esc(client.name)}</option>`));
    options.push(`<option value="__other">Outro (digitar nome)</option>`);
    sel.innerHTML = options.join("");
    const id = String(clientId || "");
    const name = String(clientName || "").trim();
    let value = "";
    if (id && clientes.some((client) => client.id === id)) value = id;
    else if (name) value = "__other";
    sel.value = value;
    const other = $("#financeClientOther");
    if (other) other.value = value === "__other" ? name : "";
  }

  function updateFinanceRefundUI() {
    const wrap = $("#financeRefundClientWrap");
    if (!wrap) return;
    const active = financeRefundActive();
    wrap.hidden = !active;
    const sel = $("#financeClient");
    const otherWrap = $("#financeRefundOtherWrap");
    if (otherWrap) otherWrap.hidden = !active || !sel || sel.value !== "__other";
  }

  function matchFinanceRefundClient(text) {
    const key = norm(text);
    if (!key) return false;
    const sel = $("#financeClient");
    if (!sel) return false;
    const match = clientes.find((client) => {
      const nameKey = norm(client.name);
      return nameKey && nameKey.length >= 4 && key.includes(nameKey);
    });
    if (!match || ![...sel.options].some((opt) => opt.value === match.id)) return false;
    sel.value = match.id;
    const other = $("#financeClientOther");
    if (other) other.value = "";
    return true;
  }

  function updateFinanceQuickHint(raw, amount, category) {
    const hint = $("#financeQuickHint");
    if (!hint) return;
    const text = String(raw || "").trim();
    if (!text) {
      hint.textContent = "A categoria e o valor são preenchidos automaticamente. Você pode ajustar abaixo.";
      hint.classList.remove("is-ok");
      return;
    }
    const bits = [];
    if (amount !== null && amount !== undefined) bits.push(formatBRL(amount));
    if (category) bits.push(category);
    hint.textContent = bits.length
      ? `Entendi: ${bits.join(" · ")}. Ajuste se precisar.`
      : "Não identifiquei o valor. Informe abaixo.";
    hint.classList.toggle("is-ok", bits.length > 0);
  }

  function setFinanceType(type) {
    financeType = type === "income" ? "income" : "expense";
    $$(".finance-type-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.financeType === financeType);
    });
    const quick = $("#financeQuick");
    if (quick) {
      quick.placeholder = financeType === "income" ? "Ex.: recebimento cliente 500" : "Ex.: gasolina 100";
    }
    const sel = $("#financeCategory");
    if (sel) {
      const list = FINANCE_CATEGORIES[financeType] || FINANCE_CATEGORIES.expense;
      const current = sel.value;
      let next = list.includes(current) ? current : (financeType === "income" ? "Serviços" : "Outros");
      if (!next || !list.includes(next)) next = list[0];
      sel.innerHTML = financeCategoryOptions(financeType, next);
      sel.value = next;
    }
    updateFinanceRefundUI();
    updateFinanceDialogCopy();
  }

  function updateFinanceDialogCopy() {
    const isIncome = financeType === "income";
    setText("financeDialogTitle", financeEditingId ? "Editar lançamento" : (isIncome ? "Nova entrada" : "Novo gasto"));
    setText("financeDialogText", isIncome ? "Registre um recebimento deste mês." : "Registre um gasto deste mês.");
    const save = $("#financeSave span");
    if (save) save.textContent = financeEditingId ? "Salvar alterações" : "Salvar lançamento";
  }

  function resetFinanceForm(data = {}) {
    financeEditingId = data.id || null;
    financeType = data.type === "income" ? "income" : "expense";
    $$(".finance-type-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.financeType === financeType);
    });
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = value ?? "";
    };
    set("financeQuick", "");
    set("financeAmount", data.amount ? formatBRL(data.amount) : "");
    set("financeDate", data.date || todayISO());
    set("financeDesc", data.description || "");
    set("financeNote", data.note || "");
    const sel = $("#financeCategory");
    if (sel) {
      const defaultCategory = financeCategoryName(data.category || (financeType === "income" ? "Serviços" : "Outros"));
      sel.innerHTML = financeCategoryOptions(financeType, defaultCategory);
      sel.value = defaultCategory;
    }
    fillFinanceClientSelect(data.clientId || "", data.clientName || "");
    if (financeRefundActive()) {
      const selClient = $("#financeClient");
      if (selClient && !selClient.value) {
        matchFinanceRefundClient(`${data.description || ""} ${data.clientName || ""}`);
      }
    }
    updateFinanceRefundUI();
    const quick = $("#financeQuick");
    if (quick) quick.placeholder = financeType === "income" ? "Ex.: recebimento cliente 500" : "Ex.: gasolina 100";
    updateFinanceQuickHint("");
    updateFinanceDialogCopy();
  }

  function openFinanceDialog(options = {}) {
    if (teamEditing && teamEditing.kind === "financeiro") {
      teamEditing = null;
      renderTeamEditBars();
    }
    const entry = options.id ? finances.find((item) => item.id === options.id) : null;
    const data = entry ? { ...entry } : { ...options };
    financeSource = entry ? entry.source || "manual" : (options.source || "manual");
    financeSourceId = entry ? String(entry.sourceId || "") : String(options.sourceId || "");
    resetFinanceForm({ ...data, id: entry ? entry.id : null });
    openDialog(els.financeDialog);
    requestAnimationFrame(() => {
      const target = data.amount ? $("#financeCategory") : $("#financeQuick");
      if (target) target.focus({ preventScroll: true });
    });
  }

  function openTeamFinanceDialog(item, ctx) {
    if (!item) return;
    teamEditing = { ...ctx, kind: "financeiro", authorId: ctx.authorId, id: item.id };
    renderTeamEditBars();
    const data = { ...item };
    financeSource = item.source || "manual";
    financeSourceId = String(item.sourceId || "");
    resetFinanceForm({ ...data, id: item.id });
    openDialog(els.financeDialog);
    requestAnimationFrame(() => {
      const target = data.amount ? $("#financeCategory") : $("#financeQuick");
      if (target) target.focus({ preventScroll: true });
    });
  }

  function closeFinanceDialog() {
    const ctx = teamEditing && teamEditing.kind === "financeiro" ? { ...teamEditing } : null;
    if (els.financeDialog && els.financeDialog.open) els.financeDialog.close();
    if (ctx) {
      financeEditingId = null;
      teamEditing = null;
      renderTeamEditBars();
      body.classList.remove("modal-open");
      finishTeamEdit(ctx, "financeiro");
      showToast("Edição cancelada.");
      return;
    }
    body.classList.remove("modal-open");
  }

  function applyFinanceQuick(raw) {
    const text = String(raw || "").trim();
    if (!text) {
      updateFinanceQuickHint("");
      return;
    }
    const detectedType = detectFinanceType(text);
    if (detectedType && detectedType !== financeType) setFinanceType(detectedType);
    const amount = extractFinanceAmount(text);
    const category = categorizeFinance(text, financeType);
    const description = financeDescriptionFromText(text);
    if (amount !== null) {
      const amountEl = $("#financeAmount");
      if (amountEl) amountEl.value = formatBRL(amount);
    }
    const sel = $("#financeCategory");
    if (sel) {
      if (![...sel.options].some((option) => option.value === category)) {
        sel.innerHTML = financeCategoryOptions(financeType, category);
      }
      sel.value = category;
    }
    const descEl = $("#financeDesc");
    if (descEl) {
      const fallback = detectedType === "income" ? "Entrada" : detectedType === "expense" ? "Gasto" : text;
      descEl.value = description || fallback;
    }
    updateFinanceRefundUI();
    if (financeRefundActive()) {
      const selClient = $("#financeClient");
      if (selClient && selClient.value !== "__other") matchFinanceRefundClient(`${text} ${descEl ? descEl.value : ""}`);
    }
    updateFinanceQuickHint(text, amount, category);
  }

  function findFinanceDuplicate(entry) {
    const description = norm(entry.description || "");
    const client = norm(entry.clientName || "");
    if (!description && !client) return null;
    return finances.find((item) => {
      if (!item || item.id === entry.id) return false;
      if (item.type !== entry.type) return false;
      if (item.date !== entry.date) return false;
      if (Number(item.amount) !== Number(entry.amount)) return false;
      return norm(item.description || "") === description
        && norm(item.clientName || "") === client;
    }) || null;
  }

  async function saveFinanceEntry({ force = false } = {}) {
    const isTeam = !!(teamEditing && teamEditing.kind === "financeiro");
    const teamCtx = isTeam ? { ...teamEditing } : null;
    const amount = parseAmount($("#financeAmount") ? $("#financeAmount").value : "");
    if (!amount || amount <= 0) {
      const input = $("#financeAmount");
      if (input) {
        input.classList.add("invalid");
        input.focus();
      }
      showToast("Informe um valor maior que zero.", "error");
      return false;
    }
    const date = $("#financeDate") && $("#financeDate").value ? $("#financeDate").value : todayISO();
    const category = financeCategoryName(($("#financeCategory") && $("#financeCategory").value) || (financeType === "income" ? "Serviços" : "Outros"));
    const description = (($("#financeDesc") && $("#financeDesc").value) || "").trim();
    const note = (($("#financeNote") && $("#financeNote").value) || "").trim();
    let refundClientId = "";
    let refundClientName = "";
    if (financeRefundActive()) {
      const clientSel = $("#financeClient");
      const chosen = clientSel ? clientSel.value : "";
      if (!chosen) {
        showToast("Escolha para qual cliente é o reembolso.", "error");
        if (clientSel) {
          clientSel.classList.add("invalid");
          clientSel.focus();
        }
        return false;
      }
      if (chosen === "__other") {
        const otherInput = $("#financeClientOther");
        refundClientName = ((otherInput && otherInput.value) || "").trim();
        if (!refundClientName) {
          showToast("Informe o nome de quem recebeu o reembolso.", "error");
          if (otherInput) {
            otherInput.classList.add("invalid");
            otherInput.focus();
          }
          return false;
        }
      } else {
        const client = clientes.find((c) => c.id === chosen);
        refundClientId = chosen;
        refundClientName = client ? client.name : "";
      }
    }
    const existing = isTeam
      ? teamData.financeiro.find((item) => item.id === financeEditingId && item.__authorId === teamCtx.authorId)
      : (financeEditingId ? finances.find((item) => item.id === financeEditingId) : null);
    if (isTeam && !existing) {
      showToast("Lançamento não encontrado. Atualize a equipe.", "error");
      return false;
    }
    const now = new Date().toISOString();
    const entry = {
      id: existing ? existing.id : `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      type: financeType,
      amount,
      category,
      description,
      note,
      date,
      clientId: refundClientId,
      clientName: refundClientName,
      source: existing ? existing.source || "manual" : financeSource,
      sourceId: existing ? String(existing.sourceId || "") : financeSourceId,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };

    if (isTeam) {
      const ok = await saveTeamEditedItem("financeiro", entry, { authorId: teamCtx.authorId });
      if (!ok) return false;
      financeEditingId = null;
      if (els.financeDialog && els.financeDialog.open) els.financeDialog.close();
      teamEditing = null;
      renderTeamEditBars();
      body.classList.remove("modal-open");
      finishTeamEdit(teamCtx, "financeiro");
      return true;
    }

    if (!force && !existing) {
      const duplicate = findFinanceDuplicate(entry);
      if (duplicate) {
        askConfirm({
          title: "Lançamento parecido",
          text: `Já existe ${financeTypeLabel(duplicate.type).toLowerCase()} de ${formatBRL(duplicate.amount)} em ${formatDateBR(duplicate.date)} (${duplicate.category}). É engano ou deseja registrar de novo?`,
          okLabel: "Registrar mesmo assim"
        }, () => saveFinanceEntry({ force: true }));
        return false;
      }
    }

    if (existing) finances = finances.map((item) => (item.id === entry.id ? entry : item));
    else finances.unshift(entry);
    finances.sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
    persistFinances();
    financeEditingId = null;
    closeFinanceDialog();
    renderFinance();
    renderHomeFinance();
    showToast(existing ? "Lançamento atualizado." : (financeType === "income" ? "Entrada registrada." : "Gasto registrado."));
    return true;
  }

  function financeNoteOf(item) {
    return String((item && item.note) || "").trim();
  }

  function financeNoteHTML(note) {
    const text = String(note || "").trim();
    if (!text) return "";
    return `<span class="finance-note-line"><svg class="icon"><use href="#i-info"/></svg><span>${esc(text)}</span></span>`;
  }

  function financeCardHTML(item) {
    const isIncome = item.type === "income";
    const amount = formatBRL(item.amount) || "R$ 0,00";
    const note = financeNoteOf(item);
    return `
      <article class="finance-item ${isIncome ? "income" : "expense"}">
        <span class="finance-item-icon"><svg class="icon"><use href="#i-trend-${isIncome ? "up" : "down"}"/></svg></span>
        <button type="button" class="finance-item-body" data-finance-edit="${esc(item.id)}">
          <span class="finance-item-top">
            <span class="finance-item-cat">${esc(financeCategoryOf(item))}</span>
            <span class="finance-item-date">${esc(formatDateShort(item.date))}</span>
          </span>
          <strong class="finance-item-desc">${esc(item.description || financeCategoryOf(item) || "Lançamento")}</strong>
          ${item.clientName ? `<span class="finance-item-client">Cliente: ${esc(item.clientName)}</span>` : ""}
          ${financeNoteHTML(note)}
        </button>
        <span class="finance-item-amount">${isIncome ? "+" : "-"} ${esc(amount)}</span>
        <button type="button" class="finance-item-del" data-finance-del="${esc(item.id)}" aria-label="Excluir lançamento"><svg class="icon"><use href="#i-trash"/></svg></button>
      </article>`;
  }

  function financeGroupKey(item) {
    return [item.type, norm(financeCategoryOf(item)), norm(item.description || ""), norm(item.clientName || ""), norm(financeNoteOf(item))].join("|");
  }

  function financeCategoryOf(item) {
    return financeCategoryName(item && item.category);
  }

  function financeCategoryTabs(entries) {
    const counts = new Map();
    entries.forEach((item) => {
      const category = financeCategoryOf(item);
      counts.set(category, (counts.get(category) || 0) + 1);
    });
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
      .map(([category, count]) => ({ category, count }));
  }

  function financeGroupedEntries(entries) {
    const map = new Map();
    entries.forEach((item) => {
      const key = financeGroupKey(item);
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          type: item.type,
          category: financeCategoryOf(item),
          description: item.description || "",
          note: financeNoteOf(item),
          items: [],
          total: 0
        };
        map.set(key, group);
      }
      group.items.push(item);
      group.total += Number(item.amount) || 0;
    });
    return [...map.values()]
      .map((group) => {
        group.items.sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
        group.count = group.items.length;
        group.latest = group.items[0];
        return group;
      })
      .sort((a, b) => `${b.latest.date}${b.latest.createdAt || ""}`.localeCompare(`${a.latest.date}${a.latest.createdAt || ""}`));
  }

  function financeGroupCardHTML(group) {
    const isIncome = group.type === "income";
    const amount = formatBRL(group.total) || "R$ 0,00";
    const description = group.description || group.category || "Lançamento";
    const dateText = `${group.count} lançamentos · ${formatDateShort(group.latest.date)}`;
    return `
      <article class="finance-item is-group ${isIncome ? "income" : "expense"}">
        <span class="finance-item-icon"><svg class="icon"><use href="#i-trend-${isIncome ? "up" : "down"}"/></svg></span>
        <button type="button" class="finance-item-body" data-finance-group="${esc(group.key)}" aria-label="Ver extrato de ${esc(description)}">
          <span class="finance-item-top">
            <span class="finance-item-cat">${esc(financeCategoryName(group.category))}</span>
            <span class="finance-item-date">${esc(dateText)}</span>
          </span>
          <strong class="finance-item-desc">${esc(description)}</strong>
          ${financeNoteHTML(group.note)}
        </button>
        <span class="finance-item-amount">${isIncome ? "+" : "-"} ${esc(amount)}</span>
        <span class="finance-item-open"><svg class="icon"><use href="#i-arrow-right"/></svg></span>
      </article>`;
  }

  const FINANCE_COLLAPSED_LIMIT = 5;

  function syncFinanceFilterButtons() {
    const setPressed = (el, active) => {
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-pressed", active ? "true" : "false");
    };
    $$("[data-finance-type-filter]").forEach((btn) => {
      setPressed(btn, (btn.dataset.financeTypeFilter || "") === financeTypeFilter);
    });
    $$("[data-finance-period-filter]").forEach((btn) => {
      setPressed(btn, (btn.dataset.financePeriodFilter || "month") === financePeriodFilter);
    });
    $$(".finance-kpi-btn").forEach((btn) => {
      const main = btn.querySelector("[data-finance-open]");
      const kind = main ? main.dataset.financeOpen : btn.dataset.financeOpen;
      const active = kind === financeTypeFilter;
      btn.classList.toggle("is-active", active);
      if (main) main.setAttribute("aria-pressed", active ? "true" : "false");
    });
    $$("[data-finance-today]").forEach((btn) => {
      const kind = btn.dataset.financeToday;
      setPressed(btn, financePeriodFilter === "today" && ((kind === "all" && !financeTypeFilter) || kind === financeTypeFilter));
    });
  }

  function openFinanceHomeFilter(kind) {
    financeTypeFilter = kind === "income" || kind === "expense" ? kind : "";
    financePeriodFilter = "month";
    financeSelectedMonth = financeCurrentMonthKey();
    financeCategoryFilter = "";
    financeSearchQuery = "";
    financeShowAll = false;
    navigate("financeiro");
  }

  function renderFinance() {
    const list = $("#financeList");
    if (!list) return;
    const todayKey = todayISO();
    const isYear = financePeriodFilter === "year";
    const isMonth = financePeriodFilter === "month";
    const isToday = financePeriodFilter === "today";
    const periodWord = isToday ? "dia" : isYear ? "ano" : "mês";
    const entries = financeEntriesForPeriod();
    const totals = financeTotals(entries);
    const todayEntries = finances.filter((item) => item.date === todayKey);
    const todayTotals = financeTotals(todayEntries);

    setAnimatedMoney($("#financeIncome"), totals.income, { prefix: "R$ ", hide: hideBalance });
    setAnimatedMoney($("#financeExpense"), totals.expense, { prefix: "R$ ", hide: hideBalance });
    const financeNetEl = $("#financeProfit");
    setAnimatedMoney(financeNetEl, Math.abs(totals.net), {
      prefix: hideBalance ? "" : (totals.net < 0 ? "− " : ""),
      hide: hideBalance
    });
    if (financeNetEl) financeNetEl.classList.toggle("is-negative", totals.net < 0);
    setText("financeProfitLabel", totals.net < 0 ? `Prejuízo do ${periodWord}` : `Lucro do ${periodWord}`);
    setText("financeProfitNote", totals.net < 0 ? "Gastos maiores que entradas" : "Entradas menos gastos");
    setText("financeIncomeLabel", `Entradas do ${periodWord}`);
    setText("financeExpenseLabel", `Gastos do ${periodWord}`);
    const incomeKpiMain = document.querySelector('[data-finance-open="income"]');
    if (incomeKpiMain) incomeKpiMain.setAttribute("aria-label", `Ver só entradas do ${periodWord}`);
    const expenseKpiMain = document.querySelector('[data-finance-open="expense"]');
    if (expenseKpiMain) expenseKpiMain.setAttribute("aria-label", `Ver só gastos do ${periodWord}`);
    setText("financeIncomeCount", `${entries.filter((i) => i.type === "income").length} lançamentos`);
    setText("financeExpenseCount", `${entries.filter((i) => i.type === "expense").length} lançamentos`);

    setAnimatedMoney($("#financeTodayIncome"), todayTotals.income, { prefix: "R$ ", hide: hideBalance });
    setAnimatedMoney($("#financeTodayExpense"), todayTotals.expense, { prefix: "R$ ", hide: hideBalance });
    setAnimatedMoney($("#financeTodayNet"), Math.abs(todayTotals.net), {
      prefix: hideBalance ? "R$ " : (todayTotals.net < 0 ? "− R$ " : "R$ "),
      hide: hideBalance
    });
    setText("financeTodayLabel", todayEntries.length ? `${todayEntries.length} lançamento${todayEntries.length === 1 ? "" : "s"}` : "Sem lançamentos");

    const periodText = isToday
      ? `Dia · ${formatDateBR(financeSelectedDate)}`
      : isMonth
        ? financeMonthLabel(financeSelectedMonth)
        : financeYearLabel(financeSelectedYear);
    setText("financeMonthLabel", periodText);
    setText("financeHeroMonth", periodText);
    syncFinancePeriodPicker();

    const periodEntries = entries;
    const typeEntries = financeTypeFilter
      ? periodEntries.filter((item) => item.type === financeTypeFilter)
      : periodEntries;
    const tabs = financeCategoryTabs(typeEntries);
    if (financeCategoryFilter && !tabs.some((tab) => tab.category === financeCategoryFilter)) {
      financeCategoryFilter = "";
    }
    const categoryEntries = financeCategoryFilter
      ? typeEntries.filter((item) => financeCategoryOf(item) === financeCategoryFilter)
      : typeEntries;
    const query = norm(financeSearchQuery);
    const filtered = query
      ? categoryEntries.filter((item) => norm(`${item.description || ""} ${financeNoteOf(item)} ${financeCategoryOf(item)} ${financeTypeLabel(item.type)} ${formatBRL(item.amount)}`).includes(query))
      : categoryEntries;

    setText("financeCount", `${filtered.length} lançamento${filtered.length === 1 ? "" : "s"}${query ? ` na busca “${financeSearchQuery.trim()}”` : ""}`);

    syncFinanceFilterButtons();

    const extractTools = $("#financeExtractTools");
    if (extractTools) extractTools.hidden = !financeShowAll;
    const searchInput = $("#financeSearch");
    if (searchInput && searchInput.value !== financeSearchQuery) searchInput.value = financeSearchQuery;
    const tabsBox = $("#financeTabs");
    if (tabsBox) {
      tabsBox.hidden = !financeShowAll || !typeEntries.length;
      tabsBox.innerHTML = financeShowAll && typeEntries.length
        ? [`<button type="button" class="finance-tab${financeCategoryFilter ? "" : " is-active"}" data-finance-filter="" role="tab" aria-selected="${financeCategoryFilter ? "false" : "true"}">Tudo <span>${typeEntries.length}</span></button>`,
            ...tabs.map(({ category, count: total }) => `<button type="button" class="finance-tab${financeCategoryFilter === category ? " is-active" : ""}" data-finance-filter="${esc(category)}" role="tab" aria-selected="${financeCategoryFilter === category ? "true" : "false"}">${esc(category)} <span>${total}</span></button>`)
          ].join("")
        : "";
    }

    if (financeShowAll) {
      list.innerHTML = filtered.length
        ? filtered.map(financeCardHTML).join("")
        : emptyStateHTML({
            icon: "i-wallet",
            title: "Nenhum lançamento encontrado",
            text: "Ajuste o tipo, o período, a categoria ou a busca para ver outros lançamentos.",
            action: false
          });
    } else {
      const groups = financeGroupedEntries(filtered).slice(0, FINANCE_COLLAPSED_LIMIT);
      list.innerHTML = groups.length
        ? groups.map((group) => (group.count > 1 ? financeGroupCardHTML(group) : financeCardHTML(group.latest))).join("")
        : emptyStateHTML({
            icon: "i-wallet",
            title: typeEntries.length && financePeriodFilter !== "today" ? "Nenhum lançamento com esses filtros" : "Nenhum lançamento neste período",
            text: financeTypeFilter
              ? "Toque em Todos ou mude o tipo para ver os demais lançamentos."
              : "Registre gastos e recebimentos para acompanhar o lucro do dia e do mês.",
            action: false
          });
    }

    const moreRow = $("#financeMoreRow");
    if (moreRow) moreRow.hidden = financeShowAll ? false : filtered.length <= FINANCE_COLLAPSED_LIMIT;
    const showAllBtn = $("#financeShowAllBtn");
    if (showAllBtn) showAllBtn.hidden = financeShowAll;
    setText("financeShowAllLabel", `Ver todos os lançamentos (${filtered.length})`);
    const showLessBtn = $("#financeShowLessBtn");
    if (showLessBtn) showLessBtn.hidden = !financeShowAll;

    renderFinanceTeam();
  }

  function financeExtractItemHTML(item) {
    return `
      <article class="finance-extract-item">
        <div class="finance-extract-info">
          <strong>${esc(formatBRL(item.amount) || "R$ 0,00")}</strong>
          <span>${esc(formatDateBR(item.date))}</span>
        </div>
        <div class="finance-extract-text">
          <span class="finance-extract-desc">${esc(item.description || financeCategoryOf(item) || "Lançamento")}</span>
          ${financeNoteHTML(financeNoteOf(item))}
        </div>
        <div class="finance-extract-actions">
          <button type="button" class="finance-extract-btn" data-finance-edit="${esc(item.id)}" aria-label="Editar este lançamento"><svg class="icon"><use href="#i-pen"/></svg></button>
          <button type="button" class="finance-extract-btn danger" data-finance-del="${esc(item.id)}" aria-label="Excluir este lançamento"><svg class="icon"><use href="#i-trash"/></svg></button>
        </div>
      </article>`;
  }

  function renderFinanceGroupDialog() {
    const group = financeGroupedEntries(financeEntriesForPeriod()).find((item) => item.key === financeGroupSelectedKey);
    if (!group || group.count < 2) {
      closeFinanceGroupDialog();
      return;
    }
    const isIncome = group.type === "income";
    setText("financeGroupTitle", group.description || financeCategoryName(group.category) || "Extrato do lançamento");
    setText("financeGroupText", `${financeCategoryName(group.category)} · ${group.count} lançamentos`);
    setText("financeGroupTotal", formatBRL(group.total) || "R$ 0,00");
    const total = $("#financeGroupTotal");
    if (total) total.classList.toggle("is-income", isIncome);
    const list = $("#financeGroupList");
    if (list) list.innerHTML = group.items.map(financeExtractItemHTML).join("");
  }

  function openFinanceGroup(key) {
    financeGroupSelectedKey = key;
    renderFinanceGroupDialog();
    if (!financeGroupSelectedKey) return;
    openDialog($("#financeGroupDialog"));
  }

  function closeFinanceGroupDialog() {
    const dialog = $("#financeGroupDialog");
    if (dialog && dialog.open) dialog.close();
    financeGroupSelectedKey = "";
    body.classList.remove("modal-open");
  }

  function renderHomeFinance() {
    const entries = financeMonthEntries();
    const totals = financeTotals(entries);
    const netEl = $("#homeFinanceNet");
    setAnimatedMoney(netEl, Math.abs(totals.net), {
      prefix: hideBalance ? "" : (totals.net < 0 ? "− " : ""),
      hide: hideBalance
    });
    if (netEl) netEl.classList.toggle("is-negative", totals.net < 0);
    setText("homeFinanceLabel", totals.net < 0 ? "Prejuízo do mês" : "Lucro do mês");
    setText("homeMonthPill", financeMonthLabel(financeCurrentMonthKey()));
    setAnimatedMoney($("#homeFinanceIncome"), totals.income, { prefix: "+ R$ ", hide: hideBalance });
    setAnimatedMoney($("#homeFinanceExpense"), totals.expense, { prefix: "− R$ ", hide: hideBalance });
    const incomeCount = entries.filter((i) => i.type === "income").length;
    const expenseCount = entries.filter((i) => i.type === "expense").length;
    setText("homeFinanceIncomeCount", `${incomeCount} lançamento${incomeCount === 1 ? "" : "s"}`);
    setText("homeFinanceExpenseCount", `${expenseCount} lançamento${expenseCount === 1 ? "" : "s"}`);
    const strip = $(".finance-strip");
    if (strip) strip.classList.toggle("is-negative", totals.net < 0);
  }

  function requestDeleteFinance(id) {
    const item = finances.find((entry) => entry.id === id);
    if (!item) return;
    askConfirm({
      title: "Excluir este lançamento?",
      text: `${financeTypeLabel(item.type)} de ${formatBRL(item.amount)} (${financeCategoryOf(item)}) será removido do financeiro.`,
      okLabel: "Excluir",
      danger: true
    }, () => {
      finances = finances.filter((entry) => entry.id !== id);
      persistFinances();
      renderFinance();
      renderHomeFinance();
      refreshClientBankIfOpen();
      showToast("Lançamento excluído.");
    });
  }

  function startFinanceVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const buttons = [$("#financeMic")].filter(Boolean);
    const setListening = (on) => buttons.forEach((btn) => btn.classList.toggle("is-listening", on));
    if (!SR) {
      showToast("Este navegador não tem ditado por voz. Escreva o lançamento.", "error");
      return;
    }
    if (financeVoiceActive) {
      if (financeRecognition) financeRecognition.stop();
      return;
    }
    const recognition = new SR();
    recognition.lang = "pt-BR";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    financeRecognition = recognition;
    financeVoiceActive = true;
    setListening(true);
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const quick = $("#financeQuick");
      if (quick) quick.value = transcript.trim();
      applyFinanceQuick(transcript);
    };
    recognition.onerror = () => {
      showToast("Não consegui ouvir. Tente falar mais perto do microfone.", "error");
    };
    recognition.onend = () => {
      financeVoiceActive = false;
      financeRecognition = null;
      setListening(false);
    };
    try {
      recognition.start();
      showToast("Pode falar. Ex.: gasolina 100 ou entrada 500.");
    } catch {
      financeVoiceActive = false;
      setListening(false);
    }
  }

  function startHomeFinanceVoice() {
    openFinanceDialog({ type: "expense" });
    startFinanceVoice();
  }

  function financeEntryForSource(source, sourceId) {
    const id = String(sourceId || "").trim();
    if (!source || !id) return null;
    return finances.find((item) => item && item.source === source && String(item.sourceId || "") === id) || null;
  }

  function markReceiptFinanceOffered() {
    receipt.financeOffered = true;
    if (!currentReciboId) return;
    const id = currentReciboId;
    recibos = recibos.map((item) => (item.id === id
      ? { ...item, state: { ...(item.state || {}), financeOffered: true } }
      : item));
    persistRecibos();
  }

  function offerFinanceAfterRecibo(rec) {
    const amount = parseAmount(rec && rec.amount) || 0;
    if (amount <= 0) return;
    const reciboId = currentReciboId || (rec && rec.id) || "";
    if (reciboId && financeEntryForSource("recibo", reciboId)) return;
    const sourceLaudoId = String((rec && rec.sourceLaudoId) || receipt.sourceLaudoId || "").trim();
    if (sourceLaudoId && financeEntryForSource("laudo", sourceLaudoId)) {
      if (!receipt.financeOffered) markReceiptFinanceOffered();
      return;
    }
    if ((rec && rec.financeOffered) || receipt.financeOffered) return;
    markReceiptFinanceOffered();
    askConfirm({
      title: "Registrar no financeiro?",
      text: `Quer lançar o recebimento de ${formatBRL(amount)} de ${rec.payerName || "cliente"} como entrada deste mês?`,
      okLabel: "Lançar entrada",
      cancelLabel: "Agora não"
    }, () => openFinanceDialog({
      type: "income",
      amount,
      description: [rec.payerName, rec.serviceTitle].filter(Boolean).join(" · ") || "Recebimento de serviço",
      date: rec.date || todayISO(),
      source: "recibo",
      sourceId: reciboId
    }));
  }

  function offerFinanceAfterLaudo() {
    syncLaudoDerivedState(state);
    if (currentLaudoId && financeEntryForSource("laudo", currentLaudoId)) return;
    const total = serviceAmountTotal(state.services);
    askConfirm({
      title: "Registrar o serviço no financeiro?",
      text: total > 0
        ? `Quer lançar o valor recebido de ${state.clientName || "este cliente"} (${formatBRL(total)}) como entrada?`
        : `Quer lançar o valor recebido de ${state.clientName || "este cliente"}? Você informa o valor na próxima tela.`,
      okLabel: "Lançar valor",
      cancelLabel: "Agora não"
    }, () => openFinanceDialog({
      type: "income",
      ...(total > 0 ? { amount: total } : {}),
      description: [state.clientName, state.serviceTitle].filter(Boolean).join(" · ") || "Serviço executado",
      date: state.laudoDate || todayISO(),
      source: "laudo",
      sourceId: currentLaudoId || ""
    }));
  }

  /* ---------------- water bill photo import ---------------- */

  const BILL_FIELD_IDS = ["billName", "billProperty", "billAddress", "billNumber", "billComplement", "billNeighborhood", "billCity"];
  const BILL_LABELS = {
    billName: "nome",
    billProperty: "identificação do imóvel",
    billAddress: "endereço",
    billNumber: "número",
    billComplement: "complemento",
    billNeighborhood: "bairro",
    billCity: "cidade"
  };

  function setBillField(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value || "";
  }

  function getBillField(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function setBillStatus(message, tone = "") {
    const el = $("#billStatus");
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("is-ok", tone === "ok");
    el.classList.toggle("is-error", tone === "error");
  }

  function setBillBusy(busy) {
    billBusy = busy;
    const apply = $("#billApply");
    if (apply) apply.disabled = busy;
    const wrap = $("#billPreviewWrap");
    if (wrap) wrap.setAttribute("aria-disabled", busy ? "true" : "false");
  }

  function getBillAiKey() {
    return String(safeStorageGet(BILL_AI_KEY_STORAGE) || "").trim();
  }

  function billAiServerUrl() {
    return new URL("api/read-bill", location.href).href;
  }

  async function checkBillAiServer() {
    billAiServerChecked = true;
    billAiServerReady = false;
    if (!navigator.onLine) {
      refreshBillAiUI();
      return false;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(billAiServerUrl(), {
        method: "GET",
        cache: "no-store",
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const payload = await res.json().catch(() => null);
        billAiServerReady = !!(payload && payload.configured);
      }
    } catch {
      clearTimeout(timer);
      billAiServerReady = false;
    }
    refreshBillAiUI();
    return billAiServerReady;
  }

  function refreshBillAiUI() {
    const status = $("#billAiStatus");
    const key = getBillAiKey();
    const cfgBtn = $("#billAiConfigBtn");
    const cfg = $("#billAiConfig");
    const aiActive = billAiServerReady || !!key;
    if (status) {
      status.textContent = billAiServerReady
        ? "Leitura com IA ativa (para todos)"
        : (key ? "Leitura com IA ativa (Gemini)" : "Leitura local (sem IA)");
    }
    if (cfgBtn) {
      cfgBtn.classList.toggle("is-on", aiActive);
      const label = aiActive
        ? "Leitura com IA ativada"
        : "Leitura com IA desligada. Toque para configurar.";
      cfgBtn.setAttribute("aria-label", label);
      cfgBtn.title = label;
      cfgBtn.setAttribute("aria-expanded", cfg && !cfg.hidden ? "true" : "false");
    }
    if (billAiServerReady && cfg) cfg.hidden = true;
    const input = $("#billAiKey");
    if (input && input.value !== key) input.value = key;
  }

  function resetBillDialog(target) {
    billTarget = target || "laudo";
    BILL_FIELD_IDS.forEach((id) => setBillField(id, ""));
    setBillStatus("Tire uma foto ou escolha uma imagem da galeria.");
    setBillBusy(false);
    const cfg = $("#billAiConfig");
    if (cfg) cfg.hidden = true;
    refreshBillAiUI();
    if (!billAiServerChecked) checkBillAiServer();
    const img = $("#billPreview");
    if (img) {
      img.hidden = true;
      img.removeAttribute("src");
    }
    const empty = $("#billPreviewEmpty");
    if (empty) empty.hidden = false;
    if (billObjectUrl) {
      URL.revokeObjectURL(billObjectUrl);
      billObjectUrl = "";
    }
  }

  function openBillPicker(target) {
    billTarget = target || "laudo";
    resetBillDialog(billTarget);
    openDialog(els.billDialog);
    if (els.billFileInput) els.billFileInput.value = "";
    if (els.billCameraInput) els.billCameraInput.value = "";
  }

  function closeBillDialog() {
    if (els.billDialog && els.billDialog.open) els.billDialog.close();
    body.classList.remove("modal-open");
    billTarget = null;
    if (billObjectUrl) {
      URL.revokeObjectURL(billObjectUrl);
      billObjectUrl = "";
    }
  }

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector("script[data-tesseract]");
      if (existing) {
        existing.addEventListener("load", () => resolve(window.Tesseract), { once: true });
        existing.addEventListener("error", () => reject(new Error("tesseract-load")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "vendor/tesseract/tesseract.min.js";
      script.async = true;
      script.dataset.tesseract = "true";
      script.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("tesseract")));
      script.onerror = () => reject(new Error("tesseract-load"));
      document.head.appendChild(script);
    });
  }

  async function prepareBillImage(file) {
    const decoded = await decodePhoto(file);
    try {
      const { image, width, height } = decoded;
      const longest = Math.max(width, height);
      const scale = longest < 1400 ? 1400 / longest : Math.min(1, 2000 / longest);
      const outW = Math.max(1, Math.round(width * scale));
      const outH = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("no-canvas");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, 0, 0, outW, outH);
      const data = ctx.getImageData(0, 0, outW, outH);
      const pixels = data.data;
      for (let i = 0; i < pixels.length; i += 4) {
        const gray = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
        const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.35 + 128));
        pixels[i] = boosted;
        pixels[i + 1] = boosted;
        pixels[i + 2] = boosted;
      }
      ctx.putImageData(data, 0, 0);
      // Color copy (smaller) for AI vision reading.
      const aiLongest = Math.max(width, height);
      const aiScale = Math.min(1, 1600 / aiLongest);
      const aiW = Math.max(1, Math.round(width * aiScale));
      const aiH = Math.max(1, Math.round(height * aiScale));
      const aiCanvas = document.createElement("canvas");
      aiCanvas.width = aiW;
      aiCanvas.height = aiH;
      const aiCtx = aiCanvas.getContext("2d");
      let aiDataUrl = "";
      if (aiCtx) {
        aiCtx.imageSmoothingEnabled = true;
        aiCtx.imageSmoothingQuality = "high";
        aiCtx.drawImage(image, 0, 0, aiW, aiH);
        aiDataUrl = aiCanvas.toDataURL("image/jpeg", 0.86);
      }
      const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
      return { canvas, dataUrl, aiDataUrl: aiDataUrl || dataUrl };
    } finally {
      decoded.cleanup();
    }
  }

  function normalizeOcrLines(text) {
    return String(text || "")
      .replace(/\r/g, "\n")
      .split("\n")
      .map((line) => line.replace(/[|]+/g, " ").replace(/\s+/g, " ").trim())
      .filter((line) => line.length >= 2);
  }

  function titleCaseName(value) {
    const clean = String(value || "")
      .replace(/\s+/g, " ")
      .replace(/^[:\-.\s]+|[:\-.\s]+$/g, "")
      .trim();
    if (!clean) return "";
    if (clean === clean.toUpperCase()) {
      const connectors = new Set(["de", "da", "do", "dos", "das", "e", "a", "o", "as", "os"]);
      const abbreviations = new Set(["jd", "av", "al", "tv", "pq", "vl", "qd", "lt", "r", "rua", "sp", "br"]);
      return clean
        .toLowerCase()
        .split(" ")
        .map((word, index) => {
          if (/^(ii|iii|iv|vi|vii|viii|ix|x)$/.test(word)) return word.toUpperCase();
          if (abbreviations.has(word)) return word.toUpperCase();
          if (index > 0 && connectors.has(word)) return word;
          return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(" ");
    }
    return clean;
  }

  function looksLikePersonName(value) {
    const clean = String(value || "").trim();
    if (clean.length < 5 || clean.length > 65) return false;
    if (!/^[A-Za-zÀ-ÿ' .-]+$/.test(clean)) return false;
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.length > 6) return false;
    const key = norm(clean);
    const blocked = [
      "agua", "aguas", "saa", "saae", "daae", "departamento", "municipal", "prefeitura",
      "companhia", "servico", "servicos", "conta", "consumo", "total", "vencimento",
      "leitura", "hidrometro", "matricula", "cliente", "usuario", "consumidor",
      "endereco", "bairro", "cidade", "estado", "cep", "cpf", "cnpj", "telefone",
      "atendimento", "central", "agencia", "banco", "pague", "valor", "tarifa",
      "esgoto", "residencial", "comercial", "industrial", "publica"
    ];
    if (blocked.some((word) => key.includes(word))) return false;
    return true;
  }

  function extractLabeledValue(lines, labels, { nextLines = 1 } = {}) {
    const needles = labels.map((label) => norm(label));
    const labelPatterns = labels.map((label) => (
      new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[:\\-]?\\s+(.+)$`, "i")
    ));
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNorm = norm(line);
      const hit = needles.find((needle) => lineNorm.includes(needle));
      if (!hit) continue;
      const afterColon = line.match(/[:\-]\s*(.+)$/);
      if (afterColon) {
        const candidate = afterColon[1].replace(/\s+/g, " ").trim();
        if (candidate.length >= 2 && !needles.some((needle) => norm(candidate) === needle)) return candidate;
      }
      // Label and value on the same line without a colon ("ENDERECO AV JAYME...").
      for (const pattern of labelPatterns) {
        const match = line.match(pattern);
        if (match) {
          const candidate = match[1].replace(/\s+/g, " ").trim();
          if (candidate.length >= 2 && !needles.some((needle) => norm(candidate) === needle)) return candidate;
        }
      }
      for (let j = 1; j <= nextLines; j++) {
        const next = lines[i + j];
        if (!next) break;
        const nextNorm = norm(next);
        if (!nextNorm || needles.some((needle) => nextNorm === needle)) continue;
        if (/^(cpf|cnpj|cep|telefone|tel|endereco|bairro|cidade|uf|matricula|cliente|nome)\b/.test(nextNorm)) continue;
        return next;
      }
    }
    return "";
  }

  function extractAddress(lines, text) {
    const streetRegex = /\b(rua|avenida|av\.?|travessa|trav\.?|alameda|estrada|rodovia|praca|praça|largo|viela|beco)\b/i;
    const ufRegex = /\b(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/;
    const streetLine = lines.find((line) => streetRegex.test(line) && !/conta|vencimento|leitura|total/i.test(line));
    const raw = streetLine || extractLabeledValue(lines, ["endereco", "endereço", "logradouro"], { nextLines: 1 });
    let address = String(raw || "").replace(/\bcep\b[:\s-]*\d{5}-?\d{3}/i, "").replace(/\s+/g, " ").trim();
    address = address.replace(/^.*?(?:endereco|endereço|logradouro)\s*[:\-]?\s*/i, "").trim();

    const parts = address.split(/\s*[-,]\s*/).map((part) => part.trim()).filter(Boolean);
    let number = "";
    const numberMatch = address.match(/,\s*(?:n[ºo°.]?\s*)?(\d{1,6}[A-Za-z]?)\b/i)
      || address.match(/\b(?:n[ºo°.]?|numero|número)\s*[:\-]?\s*(\d{1,6}[A-Za-z]?)\b/i)
      || address.match(/\s+(\d{1,6}[A-Za-z]?)\s*(?:,|$)/);
    if (numberMatch) number = numberMatch[1];

    let street = parts[0] || address;
    if (number && street.endsWith(number)) {
      street = street.slice(0, -number.length).replace(/[\s,.-]+$/, "").trim();
    }
    street = street.replace(/\s*,\s*$/, "").replace(/\b(?:n[ºo°.]?|numero|número)\s*$/i, "").trim();
    if (street.length > 90) street = street.slice(0, 90).trim();

    // Complemento vem depois do número (ex.: "Apto 42", "Bloco B", "Fundos").
    let complement = "";
    const complementRegex = /^(apto|apt|ap|apartamento|bloco|bl|torre|tr|casa|fundos|fundo|qd|quadra|lt|lote|sala|sl|conj|cj|conjunto|andar|loja|sobrado|complemento)\b/i;
    const numberKey = String(number || "").replace(/\D/g, "");
    const numIndex = number ? parts.findIndex((part) => part === number || (numberKey && part.replace(/\D/g, "") === numberKey)) : -1;
    if (numIndex >= 0) {
      for (let i = numIndex + 1; i < parts.length; i++) {
        if (complementRegex.test(parts[i])) {
          complement = parts[i];
          break;
        }
      }
    }
    if (!complement && number) {
      const inline = address.match(/\b(?:apto\.?|apartamento|ap\.?|bloco|bl\.?|torre|casa|fundos|quadra|qd\.?|lote|lt\.?|sala|sl\.?|conjunto|cj\.?|andar|loja|sobrado)\s*(?:n[ºo°.]?\s*)?[\w-]*/i);
      if (inline && address.indexOf(inline[0]) > address.indexOf(number)) {
        complement = inline[0].replace(/\s+/g, " ").trim();
      }
    }
    if (complement) complement = titleCaseName(complement);

    let neighborhood = "";
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part || part === street || part === number) continue;
      if (complement && norm(part) === norm(complement)) continue;
      if (/^\d{5}-?\d{3}$/.test(part)) continue;
      if (ufRegex.test(part) && /[-/]/.test(part)) continue;
      if (part.length >= 3 && part.length <= 45 && /[A-Za-zÀ-ÿ]/.test(part) && !/\d{3,}/.test(part)) {
        neighborhood = titleCaseName(part);
        break;
      }
    }
    if (!neighborhood && number) {
      const idx = address.indexOf(number);
      if (idx >= 0) {
        const rest = address.slice(idx + number.length).replace(/^[\s,\-]+/, "").trim();
        if (rest && rest.length >= 3 && rest.length <= 45 && /[A-Za-zÀ-ÿ]/.test(rest) && !/\d{3,}/.test(rest)) {
          neighborhood = titleCaseName(rest);
        }
      }
    }

    let city = "";
    const cityMatches = String(text || "").match(/\b([A-ZÀ-Ÿ][A-Za-zÀ-ÿ.'-]+(?:\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ.'-]+){0,3})\s*[-\/]\s*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/g) || [];
    if (cityMatches.length) {
      const chosen = cityMatches.find((item) => streetLine && Math.abs(norm(text).indexOf(norm(item)) - norm(text).indexOf(norm(streetLine))) < 260) || cityMatches[0];
      city = chosen.replace(/\s+/g, " ").trim();
      city = titleCaseName(city).replace(/\b([a-z]{2})$/, (m) => m.toUpperCase());
    }
    if (!city) {
      const cityLine = lines.find((line) => /\b(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/.test(line) && !streetRegex.test(line) && line.length < 60);
      if (cityLine) city = cityLine.replace(/\s+/g, " ").trim();
    }

    return { address, street, number, complement, neighborhood, city };
  }

  function extractPropertyId(text) {
    // Junta quebras de linha para aceitar rótulo e número em linhas vizinhas
    // (ex.: "N. DO FORNECIMENTO" em uma linha e "86040710157890" na seguinte).
    const flat = norm(text).replace(/\s+/g, " ");
    // Prioridade: N. do Fornecimento (Sabesp) primeiro; depois os demais
    // identificadores usados por DAAE e outras concessionárias.
    const labels = [
      "fornecimento",
      "matricula do imovel",
      "matricula",
      "numero da ligacao",
      "rgi",
      "codigo do imovel",
      "codigo para debito automatico",
      "instalacao",
      "economia",
      "hidrometro",
      "registro"
    ];
    for (const label of labels) {
      const pattern = new RegExp(`${label}\\s*(?:n[ºo°.]?\\s*)?[:=\\-]?\\s*(\\d[\\d.\\-]{3,16}\\d)`, "g");
      let match;
      while ((match = pattern.exec(flat))) {
        const digits = match[1].replace(/\D/g, "");
        if (digits.length >= 4 && digits.length <= 15) return digits;
      }
    }
    return "";
  }

  function extractBillOwner(lines) {
    const label = "(?:propriet[aá]rio|proprietario|consumidor|cliente|usu[aá]rio|usuario|nome\\s+do\\s+cliente|nome\\s+do\\s+consumidor|nome\\s+do\\s+usu[aá]rio|nome\\s+da\\s+pessoa)";
    const withColon = new RegExp(`${label}(?:\\s*\\/\\s*[A-Za-zÀ-ÿ]+)*\\s*[:\\-]\\s*(.+)$`, "i");
    const withSpace = new RegExp(`^\\s*${label}(?:\\s*\\/\\s*${label})?\\s+(.+)$`, "i");
    for (const line of lines) {
      const match = line.match(withColon) || line.match(withSpace);
      if (!match) continue;
      const candidate = match[1].replace(/\s+/g, " ").trim();
      if (candidate.length >= 3 && !/^(cpf|cnpj|endere[cç]o|rua|av|avenida|logradouro)\b/i.test(candidate)) return candidate;
    }
    return "";
  }

  function parseBillText(text) {
    const lines = normalizeOcrLines(text);
    let name = titleCaseName(extractBillOwner(lines));
    if (!looksLikePersonName(name)) {
      name = extractLabeledValue(lines, [
        "nome/razao social", "nome/razão social", "razao social", "razão social",
        "nome do cliente", "nome do consumidor", "nome do usuario", "nome do usuário",
        "proprietario", "proprietário", "consumidor", "cliente", "usuario", "usuário",
        "responsavel", "responsável", "nome"
      ], { nextLines: 3 });
      name = titleCaseName(name);
    }
    if (!looksLikePersonName(name)) {
      name = lines.map(titleCaseName).find(looksLikePersonName) || name;
    }
    const addressRaw = extractLabeledValue(lines, ["endereco", "endereço", "logradouro"], { nextLines: 2 });
    const addressParts = extractAddress(addressRaw ? [addressRaw, ...lines] : lines, text);
    const street = titleCaseName(addressParts.street || addressParts.address || "");

    let complement = addressParts.complement || "";
    if (!complement) {
      complement = titleCaseName(extractLabeledValue(lines, ["complemento", "apto", "apartamento", "bloco"], { nextLines: 0 }));
      if (!/^(apto|apt|ap|apartamento|bloco|bl|torre|casa|fundos|fundo|qd|quadra|lt|lote|sala|sl|conj|cj|conjunto|andar|loja|sobrado|complemento)\b/i.test(complement)) complement = "";
    }

    let neighborhood = addressParts.neighborhood;
    if (!neighborhood) {
      const labeled = extractLabeledValue(lines, ["bairro"], { nextLines: 1 });
      neighborhood = titleCaseName(labeled);
    }

    let city = addressParts.city;
    if (!city) {
      const labeledCity = extractLabeledValue(lines, ["cidade", "municipio", "município"], { nextLines: 1 });
      if (labeledCity) {
        city = titleCaseName(labeledCity).replace(/\s*[-\/]\s*([a-z]{2})$/i, (m, uf) => `-${uf.toUpperCase()}`);
      }
    }

    const propertyId = extractPropertyId(text);
    return {
      name: name || "",
      address: street,
      number: addressParts.number,
      complement,
      neighborhood,
      city,
      propertyId
    };
  }

  function fillBillFields(data) {
    setBillField("billName", data.name);
    setBillField("billAddress", data.address);
    setBillField("billNumber", data.number);
    setBillField("billComplement", data.complement);
    setBillField("billNeighborhood", data.neighborhood);
    setBillField("billCity", data.city);
    setBillField("billProperty", data.propertyId);
    updateBillStatusSummary();
  }

  function updateBillStatusSummary() {
    const found = Object.entries(BILL_LABELS)
      .filter(([id]) => getBillField(id))
      .map(([, label]) => label);
    if (!found.length) {
      setBillStatus("Não encontrei os dados automaticamente. Confira a foto e preencha os campos abaixo.", "error");
    } else {
      setBillStatus(`Encontrei: ${found.join(", ")}. Confira e corrija antes de usar.`, "ok");
    }
  }

  async function runBillOcr(canvas) {
    const Tesseract = await loadTesseract();
    const base = new URL("vendor/tesseract/", location.href).href;
    const result = await Tesseract.recognize(canvas, "por", {
      workerPath: `${base}worker.min.js`,
      corePath: `${base}core`,
      langPath: `${base}lang`,
      logger: (message) => {
        if (!message) return;
        const progress = Number.isFinite(message.progress) ? Math.round(message.progress * 100) : 0;
        if (message.status === "recognizing text") {
          setBillStatus(`Lendo a conta… ${progress}%`);
        } else if (message.status && message.status !== "done") {
          const labels = {
            "loading tesseract core": "Preparando leitor…",
            "initializing tesseract": "Iniciando leitor…",
            "loading language traineddata": "Carregando português…",
            "initializing api": "Quase lá…"
          };
          setBillStatus(labels[message.status] || "Preparando leitura…");
        }
      }
    });
    return result && result.data ? String(result.data.text || "") : "";
  }

  function cleanBillAiText(value) {
    const text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    if (!text) return "";
    if (/^(n[aã]o (encontrado|informado|consta|dispon[ií]vel|identificado)|sem informa[cç][aã]o|null|undefined|none|n\/a|[-–—.]+)$/i.test(text)) return "";
    return text;
  }

  function normalizeBillAiData(raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    const name = titleCaseName(cleanBillAiText(data.name || data.nome || data.cliente));
    const address = titleCaseName(cleanBillAiText(data.address || data.street || data.logradouro || data.endereco));
    const rawNumber = cleanBillAiText(data.number || data.numero);
    const number = rawNumber.replace(/^(?:n[ºo°.]?|n[uú]mero)\s*/i, "").replace(/[^\dA-Za-z-]/g, "").slice(0, 12);
    const complement = titleCaseName(cleanBillAiText(data.complement || data.complemento));
    const neighborhood = titleCaseName(cleanBillAiText(data.neighborhood || data.bairro));
    let city = normalizeCityText(cleanBillAiText(data.city || data.cidade));
    city = titleCaseName(city).replace(/\b([a-z]{2})$/, (m) => m.toUpperCase());
    const rawProperty = cleanBillAiText(
      data.propertyId || data.property_id || data.fornecimento || data.numero_fornecimento ||
      data.numeroFornecimento || data.matricula || data.identificacao
    );
    const propertyId = rawProperty
      .replace(/^(?:(?:n[ºo°.]?\s*)?(?:do\s+)?fornecimento|matr[ií]cula(?:\s+do\s+im[oó]vel)?|identifica[cç][aã]o(?:\s+do\s+im[oó]vel)?|rgi|c[oó]digo(?:\s+do\s+im[oó]vel)?)\s*[:\-]?\s*/i, "")
      .replace(/[^\dA-Za-zÀ-ÿº°.\-\/ ]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
    return { name, address, number, complement, neighborhood, city, propertyId };
  }

  function parseBillAiJson(text) {
    const source = String(text || "").trim();
    if (!source) return null;
    const unfenced = source.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    const attempts = [unfenced];
    const first = unfenced.indexOf("{");
    const last = unfenced.lastIndexOf("}");
    if (first >= 0 && last > first) attempts.push(unfenced.slice(first, last + 1));
    for (const attempt of attempts) {
      try {
        const parsed = JSON.parse(attempt);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return normalizeBillAiData(parsed);
      } catch { /* try next */ }
    }
    return null;
  }

  function billAiErrorMessage(err) {
    const status = err && err.status;
    if (status === 400 || status === 401 || status === 403) return "A chave da IA parece inválida. Confira em Configurar.";
    if (status === 429) return "Limite gratuito da IA atingido agora. Usei o leitor local.";
    if (status === 503) return "A IA ainda não está configurada no servidor. Usei o leitor local.";
    if (status === 504) return "A IA demorou para responder. Usei o leitor local.";
    return "A IA não conseguiu analisar a foto agora. Usei o leitor local.";
  }

  async function runBillAiServer(dataUrl) {
    const base64 = String(dataUrl || "").split(",")[1] || "";
    if (!base64) throw new Error("bill-ai-image");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);
    try {
      const res = await fetch(billAiServerUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ image: base64, mimeType: "image/jpeg" })
      });
      clearTimeout(timer);
      if (!res.ok) {
        const error = new Error(`server-${res.status}`);
        error.status = res.status;
        throw error;
      }
      const payload = await res.json();
      if (payload && payload.data && typeof payload.data === "object") {
        return normalizeBillAiData(payload.data);
      }
      if (payload && payload.text) {
        const parsed = parseBillAiJson(payload.text);
        if (parsed) return parsed;
      }
      const error = new Error("bill-ai-format");
      error.status = 502;
      throw error;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  async function runBillAi(dataUrl, apiKey) {
    const base64 = String(dataUrl || "").split(",")[1] || "";
    if (!base64) throw new Error("bill-ai-image");
    const prompt = [
      "Analise a foto de uma conta de água (por exemplo, DAAE Araraquara ou Sabesp) e extraia apenas os dados visíveis.",
      "Responda SOMENTE com um JSON válido, sem explicações e sem markdown, com exatamente estas chaves:",
      "{\"name\":\"nome do cliente/titular/consumidor\",\"propertyId\":\"identificação do imóvel: em conta Sabesp, o N. do Fornecimento; nos demais casos, matrícula, número da ligação, RGI ou código do imóvel\",\"address\":\"logradouro (rua/avenida), sem número, bairro ou cidade\",\"number\":\"número do imóvel\",\"complement\":\"complemento (apto, bloco, casa, fundos), se houver\",\"neighborhood\":\"bairro\",\"city\":\"cidade-UF, ex.: Araraquara-SP\"}",
      "Regras: use string vazia quando o dado não aparecer e nunca invente. Corrija apenas erros visíveis de leitura. Não extraia CPF, CNPJ, CEP nem telefone (não existem na conta de água).",
      "Em propertyId, se houver vários códigos, prefira nesta ordem: N. do Fornecimento (Sabesp, campo 'N. DO FORNECIMENTO', exemplo 86040710157890), matrícula do imóvel, número da ligação, RGI, código do imóvel ou código para débito automático. Nunca use Código do Cliente, Nº do Hidrômetro nem Nº do Débito Automático. Mantenha apenas números.",
      "No endereço, separe o logradouro do número e do complemento quando possível. Em city, use o formato Cidade-UF."
    ].join("\n");
    let lastError = null;
    for (const model of BILL_AI_MODELS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [
                { text: prompt },
                { inlineData: { mimeType: "image/jpeg", data: base64 } }
              ]
            }],
            generationConfig: { temperature: 0, responseMimeType: "application/json" }
          })
        });
        clearTimeout(timer);
        if (res.status === 404) {
          lastError = Object.assign(new Error("model-not-found"), { status: 404 });
          continue;
        }
        if (!res.ok) {
          let detail = "";
          try {
            const payload = await res.json();
            detail = payload && payload.error && payload.error.message ? String(payload.error.message) : "";
          } catch { /* ignore */ }
          const error = new Error(detail || `http-${res.status}`);
          error.status = res.status;
          throw error;
        }
        const payload = await res.json();
        const parts = payload && payload.candidates && payload.candidates[0] && payload.candidates[0].content && payload.candidates[0].content.parts;
        const text = Array.isArray(parts) ? parts.map((part) => part && part.text ? part.text : "").join("").trim() : "";
        const parsed = parseBillAiJson(text);
        if (parsed) return parsed;
        lastError = new Error("bill-ai-format");
        break;
      } catch (err) {
        clearTimeout(timer);
        if (err && err.status === 404) { lastError = err; continue; }
        throw err;
      }
    }
    throw lastError || new Error("bill-ai-failed");
  }

  async function handleBillFile(file) {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setBillStatus("A foto é muito grande. Use uma imagem com menos de 25 MB.", "error");
      return;
    }
    setBillBusy(true);
    setBillStatus("Preparando a foto…");
    try {
      const prepared = await prepareBillImage(file);
      const img = $("#billPreview");
      if (img) {
        img.src = prepared.dataUrl;
        img.hidden = false;
      }
      const empty = $("#billPreviewEmpty");
      if (empty) empty.hidden = true;
      const aiKey = getBillAiKey();
      let filled = false;
      let aiError = "";
      if (navigator.onLine) {
        if (!billAiServerChecked) await checkBillAiServer();
        if (billAiServerReady) {
          setBillStatus("Analisando a conta com IA…");
          try {
            const aiData = await runBillAiServer(prepared.aiDataUrl);
            if (aiData && Object.values(aiData).some(Boolean)) {
              fillBillFields(aiData);
              filled = true;
              setBillStatus("Conta lida com IA. Confira e corrija os campos antes de usar.", "ok");
            }
          } catch (err) {
            if (err && err.status === 503) {
              billAiServerReady = false;
              refreshBillAiUI();
            } else {
              aiError = billAiErrorMessage(err);
            }
          }
        }
        if (!filled && !aiError && aiKey) {
          setBillStatus("Analisando a conta com IA…");
          try {
            const aiData = await runBillAi(prepared.aiDataUrl, aiKey);
            if (aiData && Object.values(aiData).some(Boolean)) {
              fillBillFields(aiData);
              filled = true;
              setBillStatus("Conta lida com IA. Confira e corrija os campos antes de usar.", "ok");
            }
          } catch (err) {
            aiError = billAiErrorMessage(err);
          }
        }
      }
      if (!filled) {
        setBillStatus(aiError ? `${aiError} Tentando leitura local…` : "Lendo a conta… isso pode levar alguns segundos.");
        let ocrText = "";
        try {
          ocrText = await runBillOcr(prepared.canvas);
        } catch {
          setBillStatus(aiError || "Não consegui usar o leitor automático agora. Preencha os campos abaixo pela foto.", "error");
          return;
        }
        if (ocrText) {
          fillBillFields(parseBillText(ocrText));
          if (aiError) showToast(aiError, "error");
        } else {
          setBillStatus(aiError || "Não consegui ler os dados. Confira a foto e preencha os campos abaixo.", "error");
        }
      }
    } catch {
      setBillStatus("Não foi possível abrir esta foto. Tente outra imagem ou digite os dados.", "error");
    } finally {
      setBillBusy(false);
    }
  }

  function applyBillData() {
    if (billBusy) return;
    const data = {
      name: getBillField("billName"),
      address: getBillField("billAddress"),
      number: getBillField("billNumber"),
      complement: getBillField("billComplement"),
      neighborhood: getBillField("billNeighborhood"),
      city: getBillField("billCity"),
      propertyId: getBillField("billProperty")
    };
    const hasData = Object.values(data).some(Boolean);
    if (!hasData) {
      showToast("Preencha ou leia os dados da conta antes de usar.", "error");
      return;
    }

    if (billTarget === "recibo") {
      if (data.name) receipt.payerName = data.name;
      receipt.payerNumber = data.number || String(receipt.payerNumber || "").trim();
      const fullAddress = normalizeCityText([data.address, data.complement, data.neighborhood, data.city].filter(Boolean).join(", "));
      if (fullAddress) receipt.payerAddress = fullAddress;
      payerCollapsed = false;
      bindReceiptForm();
      renderReceipt();
    } else {
      if (data.name) state.clientName = data.name;
      if (data.address) state.clientAddress = data.address;
      if (data.number) state.clientNumber = data.number;
      if (data.complement) state.clientComplement = data.complement;
      if (data.neighborhood) state.clientNeighborhood = data.neighborhood;
      if (data.city) state.clientCity = normalizeCityText(data.city);
      if (data.propertyId) state.propertyId = data.propertyId;
      state.fromClient = false;
      draftDirty = true;
      bindForm();
      renderPaper();
      renderReview();
      saveDraft();
    }

    closeBillDialog();
    showToast("Dados da conta aplicados. Confira antes de salvar.");
  }

  /* ---------------- form events ---------------- */

  function wireServicesForm() {
    const list = $("#servicesList");
    if (list) {
      list.addEventListener("input", (e) => {
        const qtyEl = e.target.closest("[data-service-qty]");
        if (qtyEl) {
          const index = Number(qtyEl.dataset.serviceQty);
          if (!Array.isArray(state.services)) state.services = [{ title: "", qty: "1", amount: "" }];
          if (!state.services[index]) state.services[index] = { title: "", qty: "1", amount: "" };
          const digits = qtyEl.value.replace(/\D/g, "").slice(0, 4);
          if (qtyEl.value !== digits) qtyEl.value = digits;
          const n = Number(digits);
          state.services[index].qty = digits && n > 0 ? String(n) : "1";
          draftDirty = true;
          renderDraftBanner();
          scheduleSave();
          return;
        }
        const amountEl = e.target.closest("[data-service-amount]");
        if (amountEl) {
          const index = Number(amountEl.dataset.serviceAmount);
          if (!Array.isArray(state.services)) state.services = [{ title: "", qty: "1", amount: "" }];
          if (!state.services[index]) state.services[index] = { title: "", qty: "1", amount: "" };
          moneyMaskFill(amountEl);
          state.services[index].amount = amountEl.value;
          draftDirty = true;
          renderDraftBanner();
          scheduleSave();
          return;
        }
        const titleEl = e.target.closest("[data-service-title]");
        if (!titleEl) return;
        const index = Number(titleEl.dataset.serviceTitle);
        if (!Array.isArray(state.services)) state.services = [{ title: "", qty: "1", amount: "" }];
        if (!state.services[index]) state.services[index] = { title: "", qty: "1", amount: "" };
        state.services[index].title = titleEl.value;
        titleEl.classList.remove("invalid");
        syncLaudoDerivedState(state);
        draftDirty = true;
        renderPaper();
        renderReview();
        renderDraftBanner();
        scheduleSave();
      });
      list.addEventListener("focusout", (e) => {
        const qtyEl = e.target.closest("[data-service-qty]");
        if (!qtyEl) return;
        const index = Number(qtyEl.dataset.serviceQty);
        const digits = qtyEl.value.replace(/\D/g, "").slice(0, 4);
        const n = Number(digits);
        const value = digits && n > 0 ? String(Math.min(9999, n)) : "1";
        qtyEl.value = value;
        if (Array.isArray(state.services) && state.services[index]) state.services[index].qty = value;
      });
      list.addEventListener("click", (e) => {
        const remove = e.target.closest("[data-service-remove]");
        if (!remove) return;
        if (!Array.isArray(state.services) || state.services.length <= 1) return;
        const index = Number(remove.dataset.serviceRemove);
        state.services.splice(index, 1);
        syncLaudoDerivedState(state);
        draftDirty = true;
        renderServicesForm();
        renderPaper();
        renderReview();
        renderDraftBanner();
        scheduleSave();
      });
    }
    const addBtn = $("#serviceAddBtn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (!Array.isArray(state.services)) state.services = [{ title: "", qty: "1", amount: "" }];
        state.services.push({ title: "", qty: "1", amount: "" });
        syncLaudoDerivedState(state);
        draftDirty = true;
        renderServicesForm();
        renderPaper();
        renderDraftBanner();
        scheduleSave();
        const inputs = $$("[data-service-title]", els.form);
        const last = inputs[inputs.length - 1];
        if (last) setTimeout(() => last.focus({ preventScroll: false }), 60);
      });
    }
  }

  function wireForm() {
    wireServicesForm();
    els.form.addEventListener("input", (e) => {
      const el = e.target;
      if (!el.matches("[data-bind]")) return;
      const key = el.dataset.bind;
      if (el.type === "checkbox") {
        state[key] = el.checked;
        if (key === "hasWarranty") updateWarrantyUI(el.checked);
        el.classList.remove("invalid");
        draftDirty = true;
        renderPaper();
        renderReview();
        renderDraftBanner();
        scheduleSave();
        return;
      }
      if (key === "clientCep") {
        const formatted = formatCep(el.value);
        if (el.value !== formatted) el.value = formatted;
        state[key] = formatted;
        scheduleCepLookup(formatted);
      } else if (key === "clientCnpj") {
        const formatted = formatCpfCnpj(el.value);
        if (el.value !== formatted) el.value = formatted;
        state[key] = formatted;
        clearTimeout(cnpjTimer);
        const check = documentCheck(formatted);
        if (check.complete && !check.valid) {
          cnpjStatus($("#cnpjStatus"), `${check.type} inválido. Confira os números.`, "error");
        } else if (check.complete && check.type === "CNPJ") {
          cnpjTimer = setTimeout(() => {
            lookupCnpj(formatted, { statusEl: $("#cnpjStatus"), onData: applyCnpjToLaudo });
          }, 500);
        } else if (check.complete && check.type === "CPF") {
          cnpjStatus($("#cnpjStatus"), "CPF válido.", "ok");
        } else {
          cnpjStatus($("#cnpjStatus"), "");
        }
      } else {
        if (key === "city") {
          cityManual.laudo = true;
          setGeoCityStatus("laudo", "");
        }
        state[key] = el.value;
      }
      el.classList.remove("invalid");
      if (el.tagName === "TEXTAREA") {
        growTextarea(el);
        updateCounters();
      }
      draftDirty = true;
      renderPaper();
      if (key === "report" || key === "warrantyTime") renderReview();
      renderDraftBanner();
      scheduleSave();
    });

    els.form.addEventListener("change", (e) => {
      const el = e.target;
      if (el.matches('[data-bind="clientCnpj"]')) {
        const formatted = formatCpfCnpj(el.value);
        el.value = formatted;
        state.clientCnpj = formatted;
        draftDirty = true;
        renderPaper();
        scheduleSave();
        clearTimeout(cnpjTimer);
        const check = validateDocumentStatus(formatted, $("#cnpjStatus"));
        if (check.complete && check.valid && check.type === "CNPJ") {
          lookupCnpj(formatted, { statusEl: $("#cnpjStatus"), onData: applyCnpjToLaudo });
        }
        return;
      }
      if (el.matches('input[name="paymentModes"]')) {
        const selected = new Set(Array.isArray(state.paymentModes) ? state.paymentModes : []);
        if (el.checked) selected.add(el.value);
        else selected.delete(el.value);
        state.paymentModes = PAYMENT_OPTIONS.filter((mode) => selected.has(mode))
          .concat([...selected].filter((mode) => !PAYMENT_OPTIONS.includes(mode)));
        state.paymentMode = state.paymentModes.join(", ");
        updatePaymentUI(el.checked && el.value === "Outro");
        draftDirty = true;
        renderPaper();
        renderReview();
        scheduleSave();
      }
    });

    els.form.addEventListener("submit", (e) => e.preventDefault());

    const savedSelect = $("#savedClientSelect");
    if (savedSelect) {
      savedSelect.addEventListener("change", () => {
        const client = clientes.find((c) => c.id === savedSelect.value);
        if (!client) return;
        const keys = ["name", "company", "cnpj", "cep", "address", "number", "complement", "neighborhood", "city", "email", "phone"];
        const map = {
          name: "clientName",
          company: "clientCompany",
          cnpj: "clientCnpj",
          cep: "clientCep",
          address: "clientAddress",
          number: "clientNumber",
          complement: "clientComplement",
          neighborhood: "clientNeighborhood",
          city: "clientCity",
          email: "clientEmail",
          phone: "clientPhone"
        };
        keys.forEach((k) => {
          state[map[k]] = client[k] || "";
          const input = $(`[data-bind="${map[k]}"]`, els.form);
          if (input) input.value = client[k] || "";
        });
        state.fromClient = true;
        draftDirty = true;
        renderLaudoClientSummary();
        renderPaper();
        renderReview();
        scheduleSave();
        showToast(`Dados de ${client.name} preenchidos.`);
      });
    }
  }

  /* ---------------- PDF ---------------- */

  function slugify(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  }

  function pdfFilename() {
    const number = slugify(state.laudoNumber) || "laudo";
    const client = slugify(state.clientName) || "cliente";
    const date = state.laudoDate || todayISO();
    return `Laudo-${number}-${client}-${date}.pdf`;
  }

  function waitForImages(root) {
    const images = $$("img", root);
    return Promise.all(images.map((img) => {
      if (!img.getAttribute("src")) return Promise.resolve();
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          img.removeEventListener("load", finish);
          img.removeEventListener("error", finish);
          resolve();
        };
        img.addEventListener("load", finish);
        img.addEventListener("error", finish);
        setTimeout(finish, 8000);
      });
    }));
  }

  function withTimeout(promise, ms, message) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(message || "timeout")), ms);
      })
    ]).finally(() => clearTimeout(timer));
  }

  function nextFrame() {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      try {
        requestAnimationFrame(() => requestAnimationFrame(finish));
      } catch { finish(); }
      // Se a aba estiver em segundo plano o navegador pausa o rAF; o timer evita travar.
      setTimeout(finish, 120);
    });
  }

  let pdfLibrariesPromise = null;

  function loadScriptAsset(src, key) {
    return new Promise((resolve, reject) => {
      const attr = `data-${key}`;
      const existing = document.querySelector(`script[${attr}]`);
      if (existing) {
        if (existing.dataset.loaded === "1") {
          resolve();
          return;
        }
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error(`${key}-load`)), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.setAttribute(attr, "true");
      script.onload = () => {
        script.dataset.loaded = "1";
        resolve();
      };
      script.onerror = () => reject(new Error(`${key}-load`));
      document.head.appendChild(script);
    });
  }

  function ensurePdfLibraries() {
    if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) return Promise.resolve(true);
    if (!pdfLibrariesPromise) {
      pdfLibrariesPromise = Promise.all([
        loadScriptAsset("vendor/html2canvas.min.js", "html2canvas"),
        loadScriptAsset("vendor/jspdf.umd.min.js", "jspdf")
      ]).then(() => Boolean(window.html2canvas && window.jspdf && window.jspdf.jsPDF))
        .catch(() => {
          pdfLibrariesPromise = null;
          return false;
        });
    }
    return pdfLibrariesPromise;
  }

  async function requirePdfLibraries() {
    if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) return true;
    const ok = await ensurePdfLibraries();
    if (!ok) showToast("Não foi possível carregar o gerador de PDF. Verifique a conexão e tente novamente.", "error");
    return ok;
  }

  async function exportPaper(paperEl, { filename, title, subject, keywords, fit }) {
    if (!(await ensurePdfLibraries())) throw new Error("pdf-libs");
    await withTimeout(document.fonts.ready, 4000, "font-timeout");
    await waitForImages(paperEl);

    const clone = paperEl.cloneNode(true);
    clone.removeAttribute("id");
    clone.classList.add("export-mode");
    $$("[id]", clone).forEach((el) => el.removeAttribute("id"));

    const holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = [
      "position:fixed",
      "left:-12000px",
      "top:0",
      "width:794px",
      "height:1123px",
      "background:#ffffff",
      "z-index:-1",
      "pointer-events:none"
    ].join(";");
    holder.appendChild(clone);
    document.body.appendChild(holder);

    try {
      await waitForImages(clone);
      sizeAllDocLogos(clone);
      const overflowing = fit(clone);

      await nextFrame();

      const canvas = await withTimeout(window.html2canvas(clone, {
        scale: 3,
        backgroundColor: "#ffffff",
        width: PAPER_W,
        height: PAPER_H,
        windowWidth: 1200,
        windowHeight: 1200,
        useCORS: true,
        allowTaint: false,
        logging: false,
        imageTimeout: 15000
      }), 90000, "canvas-timeout");

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: [PDF_W, PDF_H],
        compress: true,
        hotfixes: ["px_scaling"]
      });

      const image = canvas.toDataURL("image/jpeg", 0.94);
      pdf.addImage(image, "JPEG", 0, 0, PDF_W, PDF_H, undefined, "FAST");
      pdf.setProperties({
        title,
        subject,
        author: companyDisplayName(),
        creator: "G Laudos",
        keywords
      });
      return { overflowing, pdf, filename };
    } finally {
      if (holder.parentNode) holder.parentNode.removeChild(holder);
    }
  }

  function saveBlobFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
  }

  async function sharePdf(pdf, filename, text) {
    const blob = pdf.output("blob");
    const file = new File([blob], filename, { type: "application/pdf" });

    if (navigator.share) {
      try {
        const payload = { files: [file], title: filename };
        if (text) payload.text = text;
        await navigator.share(payload);
        return "shared";
      } catch (err) {
        if (err && err.name === "AbortError") return "cancelled";
      }
    }
    saveBlobFile(blob, filename);
    return "downloaded";
  }

  function laudoShareReady() {
    return (
      currentStep === LAST_STEP &&
      body.classList.contains("view-novo") &&
      !!String(state.clientName || "").trim() &&
      firstMissingServiceIndex() === -1 &&
      !!String(state.laudoDate || "").trim()
    );
  }

  function laudoShareFingerprint() {
    const part = (value) => (value ? `${value.length}:${value.slice(-48)}` : "");
    return JSON.stringify({
      state,
      photos: photos.map(part),
      labels: photoLabels,
      company,
      signature: part(signatureData)
    });
  }

  function invalidatePreparedLaudo() {
    if (suppressPreparedInvalidate) return;
    preparedLaudo = null;
    clearTimeout(prepareLaudoTimer);
    prepareLaudoTimer = null;
    if (!laudoShareReady()) return;
    const token = ++prepareLaudoToken;
    prepareLaudoTimer = setTimeout(async () => {
      if (token !== prepareLaudoToken) return;
      const ok = await ensurePdfLibraries();
      if (!ok || token !== prepareLaudoToken) return;
      prepareLaudoPdf(token);
    }, 1200);
  }

  async function prepareLaudoPdf(token) {
    if (token !== prepareLaudoToken || !laudoShareReady()) return;
    const fingerprint = laudoShareFingerprint();
    try {
      const { overflowing, pdf, filename } = await exportPaper(els.paper, {
        filename: pdfFilename(),
        title: state.laudoNumber.trim() ? `Laudo técnico ${state.laudoNumber.trim()}` : "Laudo técnico",
        subject: "Laudo técnico hidráulico",
        keywords: "laudo técnico, caça vazamentos, serviço hidráulico",
        fit: applyFit
      });
      if (token !== prepareLaudoToken || !laudoShareReady()) return;
      if (fingerprint !== laudoShareFingerprint()) return;
      preparedLaudo = { fingerprint, overflowing, pdf, filename };
    } catch {
      preparedLaudo = null;
    }
  }

  function laudoShareMessage() {
    return `Laudo${state.laudoNumber.trim() ? ` ${state.laudoNumber.trim()}` : ""} de ${state.clientName || "cliente"} — ${companyDisplayName()}`;
  }

  function sharePhoneFor(name, directPhone) {
    const direct = String(directPhone || "").trim();
    if (direct) return direct;
    const client = clientes.find((c) => norm(c.name) === norm(name));
    return (client && client.phone) || "";
  }

  function docShareLabel(kind) {
    return kind === "recibo" ? "Recibo"
      : kind === "orcamento" ? "Orçamento"
        : kind === "termo" ? "Termo"
          : "Laudo";
  }

  function closeDocShareDialog() {
    const dialog = $("#laudoShareDialog");
    if (dialog && dialog.open) dialog.close();
    body.classList.remove("modal-open");
    pendingDocShare = null;
  }

  function openDocShareDialog({
    kind = "laudo",
    pdf,
    filename,
    overflowing = false,
    isTeam = false,
    contactName = "",
    phone = "",
    message = "",
    onFinished = null
  }) {
    const digits = agendaPhoneDigits(phone);
    const label = docShareLabel(kind);
    pendingDocShare = { kind, pdf, filename, overflowing, isTeam, contactName, phone, digits, message, onFinished };
    setText("laudoShareTitle", `Compartilhar ${label.toLowerCase()}`);
    const waBtn = $("#laudoShareWhatsapp");
    if (waBtn) waBtn.hidden = !digits;
    const who = String(contactName || "").trim() || "o cliente";
    setText("laudoShareHint", digits
      ? `Envie para ${who} pelo WhatsApp ou escolha outro aplicativo.`
      : "Escolha como enviar o PDF para o cliente.");
    setText("laudoShareWaHint", digits
      ? `Conversa de ${who} · ${formatPhoneBR(phone) || phone}`
      : "Conversa direta com o cliente");
    openDialog($("#laudoShareDialog"));
  }

  function finishDocShare(result, data) {
    if (!data || result === "cancelled") return;
    const label = docShareLabel(data.kind);
    if (data.overflowing) {
      showToast("PDF gerado. Atenção: o conteúdo ficou longo e pode ter sido reduzido.", "error");
    } else if (result === "shared") {
      showToast(`${label} pronto para compartilhar!`);
    } else if (result === "downloaded") {
      showToast(`${label} baixado no aparelho.`);
    }
    if (typeof data.onFinished === "function") data.onFinished();
  }

  function shareDocViaWhatsapp() {
    const data = pendingDocShare;
    if (!data || !data.digits) return;
    const url = `https://wa.me/${data.digits}?text=${encodeURIComponent(data.message || "")}`;
    closeDocShareDialog();
    window.open(url, "_blank", "noopener");
    if (data.overflowing) showToast("PDF gerado. Atenção: o conteúdo ficou longo e pode ter sido reduzido.", "error");
    else showToast("Abrindo a conversa do WhatsApp do cliente. Anexe o PDF se precisar.");
    if (typeof data.onFinished === "function") data.onFinished();
  }

  function shareDocViaNative() {
    const data = pendingDocShare;
    if (!data) return;
    closeDocShareDialog();
    sharePdf(data.pdf, data.filename, data.message || "")
      .then((result) => finishDocShare(result, data))
      .catch((err) => {
        console.error(err);
        showToast("Não foi possível abrir o compartilhamento. Baixe o PDF e envie manualmente.", "error");
      });
  }

  function downloadDocFromShare() {
    const data = pendingDocShare;
    if (!data) return;
    closeDocShareDialog();
    try {
      saveBlobFile(data.pdf.output("blob"), data.filename);
      finishDocShare("downloaded", data);
    } catch (err) {
      console.error(err);
      showToast("Não foi possível baixar o PDF agora.", "error");
    }
  }

  function openLaudoShare(pdf, filename, overflowing, isTeam) {
    openDocShareDialog({
      kind: "laudo",
      pdf,
      filename,
      overflowing,
      isTeam,
      contactName: state.clientName || "cliente",
      phone: sharePhoneFor(state.clientName, state.clientPhone),
      message: laudoShareMessage(),
      onFinished: isTeam ? null : () => offerReciboAfterLaudo()
    });
  }

  async function downloadPdf() {
    if (!validate()) return;
    if (!(await requirePdfLibraries())) return;

    const buttons = [els.wizardDownload, $("#previewDownloadBtn"), $("#mobileDownloadBtn")];
    buttons.forEach((b) => { if (b) b.disabled = true; });
    const isTeam = !!(teamEditing && teamEditing.kind === "laudos");

    const prepared =
      preparedLaudo && preparedLaudo.fingerprint === laudoShareFingerprint()
        ? preparedLaudo
        : null;

    // Fast path: the PDF was already prepared on the review step.
    if (prepared) {
      preparedLaudo = null;
      const saved = await saveLaudo({ silent: true });
      buttons.forEach((b) => { if (b) b.disabled = false; });
      if (saved) openLaudoShare(prepared.pdf, prepared.filename, prepared.overflowing, isTeam);
      return;
    }

    setBusy(true);
    await nextFrame();

    let generated = null;
    try {
      const saved = await saveLaudo({ silent: true });
      if (!saved) return;
      generated = await exportPaper(els.paper, {
        filename: pdfFilename(),
        title: state.laudoNumber.trim() ? `Laudo técnico ${state.laudoNumber.trim()}` : "Laudo técnico",
        subject: "Laudo técnico hidráulico",
        keywords: "laudo técnico, caça vazamentos, serviço hidráulico",
        fit: applyFit
      });
    } catch (err) {
      console.error(err);
      showToast("Não foi possível gerar o PDF. Tente novamente.", "error");
    } finally {
      setBusy(false);
      buttons.forEach((b) => { if (b) b.disabled = false; });
    }
    if (generated) {
      openLaudoShare(generated.pdf, generated.filename, generated.overflowing, isTeam);
    }
  }

  function reciboPdfFilename() {
    const number = slugify(receipt.number) || "recibo";
    const payer = slugify(receipt.payerName) || "pagador";
    const date = receipt.date || todayISO();
    return `Recibo-${number}-${payer}-${date}.pdf`;
  }

  async function downloadReciboPdf() {
    if (!validateRecibo()) return;
    if (!(await requirePdfLibraries())) return;

    const isTeam = !!(teamEditing && teamEditing.kind === "recibos");
    const buttons = [$("#reciboDownload"), $("#reciboPreviewDownloadBtn")];
    buttons.forEach((b) => { if (b) b.disabled = true; });
    setBusy(true);
    await nextFrame();

    try {
      const saved = await saveRecibo({ silent: true });
      if (!saved) return;
      const financeSnapshot = { ...receipt, items: (receipt.items || []).map((item) => ({ ...item })) };

      const { overflowing, pdf, filename } = await exportPaper(els.receiptPaper, {
        filename: reciboPdfFilename(),
        title: receipt.number ? `Recibo ${receipt.number}` : "Recibo",
        subject: "Recibo de pagamento",
        keywords: "recibo, pagamento, caça vazamentos, serviço hidráulico",
        fit: applyReceiptFit
      });

      const message = `Recibo${receipt.number ? ` ${receipt.number}` : ""} de ${receipt.payerName || "pagador"} — ${companyDisplayName()}`;
      openDocShareDialog({
        kind: "recibo",
        pdf,
        filename,
        overflowing,
        isTeam,
        contactName: receipt.payerName || "cliente",
        phone: sharePhoneFor(receipt.payerName, receipt.payerPhone),
        message,
        onFinished: isTeam ? null : () => setTimeout(() => offerFinanceAfterRecibo(financeSnapshot), 400)
      });
    } catch (err) {
      console.error(err);
      showToast("Não foi possível gerar o PDF. Tente novamente.", "error");
    } finally {
      setBusy(false);
      buttons.forEach((b) => { if (b) b.disabled = false; });
    }
  }

  function orcamentoPdfFilename() {
    const number = slugify(budget.number) || "orcamento";
    const client = slugify(budget.clientName) || "cliente";
    const date = budget.date || todayISO();
    return `Orcamento-${number}-${client}-${date}.pdf`;
  }

  async function downloadOrcamentoPdf() {
    if (!validateOrcamento()) return;
    if (!(await requirePdfLibraries())) return;

    const buttons = [$("#orcamentoDownload"), $("#budgetPreviewDownloadBtn")];
    buttons.forEach((b) => { if (b) b.disabled = true; });
    setBusy(true);
    await nextFrame();

    try {
      const saved = await saveOrcamento({ silent: true });
      if (!saved) return;

      const { overflowing, pdf, filename } = await exportPaper(els.budgetPaper, {
        filename: orcamentoPdfFilename(),
        title: budget.number ? `Orçamento ${budget.number}` : "Orçamento",
        subject: "Orçamento de serviços hidráulicos",
        keywords: "orçamento, caça vazamentos, serviço hidráulico",
        fit: applyBudgetFit
      });

      const message = `Orçamento${budget.number ? ` ${budget.number}` : ""} de ${budget.clientName || "cliente"} — ${companyDisplayName()}`;
      openDocShareDialog({
        kind: "orcamento",
        pdf,
        filename,
        overflowing,
        contactName: budget.clientName || "cliente",
        phone: sharePhoneFor(budget.clientName, budget.clientPhone),
        message
      });
    } catch (err) {
      console.error(err);
      showToast("Não foi possível gerar o PDF. Tente novamente.", "error");
    } finally {
      setBusy(false);
      buttons.forEach((b) => { if (b) b.disabled = false; });
    }
  }

  /* ---------------- UI events ---------------- */

  function wireUI() {
    wirePhotoAdjust();
    wireHomeSearch();
    wireClientPicker();
    $("#newLaudoBtn").addEventListener("click", newLaudo);
    const homeDesktopNewBtn = $("#homeDesktopNewBtn");
    if (homeDesktopNewBtn) homeDesktopNewBtn.addEventListener("click", newLaudo);

    const homeAvatarBtn = $("#homeAvatarBtn");
    if (homeAvatarBtn) {
      homeAvatarBtn.addEventListener("click", () => {
        const accountBtn = $("#accountBtn");
        if (accountBtn && !accountBtn.hidden) accountBtn.click();
        else openCompanyDialog();
      });
    }
    ["homeHideBalanceBtn", "financeHideBalanceBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", toggleHideBalance);
    });
    $$("[data-home-finance]").forEach((btn) => {
      btn.addEventListener("click", () => openFinanceHomeFilter(btn.dataset.homeFinance));
    });

    const homeAgendaBox = $("#homeAgenda");
    if (homeAgendaBox) {
      let agendaScrollRaf = 0;
      homeAgendaBox.addEventListener("scroll", () => {
        if (agendaScrollRaf) return;
        agendaScrollRaf = requestAnimationFrame(() => {
          agendaScrollRaf = 0;
          syncHomeAgendaDots();
        });
      }, { passive: true });
    }
    const homeAgendaDots = $("#homeAgendaDots");
    if (homeAgendaDots) {
      homeAgendaDots.addEventListener("click", (e) => {
        const dot = e.target.closest("[data-home-agenda-dot]");
        if (dot) scrollHomeAgendaTo(Number(dot.dataset.homeAgendaDot));
      });
    }

    // Máscara monetária estilo banco em qualquer campo [data-money].
    document.addEventListener("input", (e) => {
      const el = e.target && e.target.closest ? e.target.closest("[data-money]") : null;
      if (el) moneyMaskFill(el);
    }, true);

    // Diálogo de origem da foto (câmera ou galeria).
    const photoSourceDialog = $("#photoSourceDialog");
    if (photoSourceDialog) {
      photoSourceDialog.addEventListener("click", (e) => {
        const option = e.target.closest("[data-photo-source]");
        if (option) {
          const index = pendingPhotoIndex;
          closePhotoSourceDialog();
          pickPhotoSource(index, option.dataset.photoSource);
          return;
        }
        if (e.target === photoSourceDialog) closePhotoSourceDialog();
      });
      photoSourceDialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        closePhotoSourceDialog();
      });
      photoSourceDialog.addEventListener("close", () => {
        if (els.billDialog && els.billDialog.open) body.classList.add("modal-open");
        else body.classList.remove("modal-open");
        pendingPhotoIndex = -1;
      });
    }
    const photoSourceCancel = $("#photoSourceCancel");
    if (photoSourceCancel) photoSourceCancel.addEventListener("click", closePhotoSourceDialog);
    const photoSourceClose = $("#photoSourceClose");
    if (photoSourceClose) photoSourceClose.addEventListener("click", closePhotoSourceDialog);

    // Diálogo de compartilhar laudo (WhatsApp do cliente, share nativo ou baixar).
    const laudoShareDialog = $("#laudoShareDialog");
    if (laudoShareDialog) {
      laudoShareDialog.addEventListener("click", (e) => {
        if (e.target === laudoShareDialog) closeDocShareDialog();
      });
      laudoShareDialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        closeDocShareDialog();
      });
      laudoShareDialog.addEventListener("close", () => {
        body.classList.remove("modal-open");
        pendingDocShare = null;
      });
    }
    const laudoShareWhatsapp = $("#laudoShareWhatsapp");
    if (laudoShareWhatsapp) laudoShareWhatsapp.addEventListener("click", shareDocViaWhatsapp);
    const laudoShareNative = $("#laudoShareNative");
    if (laudoShareNative) laudoShareNative.addEventListener("click", shareDocViaNative);
    const laudoShareDownload = $("#laudoShareDownload");
    if (laudoShareDownload) laudoShareDownload.addEventListener("click", downloadDocFromShare);
    const laudoShareClose = $("#laudoShareClose");
    if (laudoShareClose) laudoShareClose.addEventListener("click", closeDocShareDialog);
    const laudoShareCancel = $("#laudoShareCancel");
    if (laudoShareCancel) laudoShareCancel.addEventListener("click", closeDocShareDialog);

    // Aparência (tema e acento)
    $$("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => setTheme(btn.dataset.setTheme));
    });
    $$("[data-set-accent]").forEach((btn) => {
      btn.addEventListener("click", () => setAccent(btn.dataset.setAccent));
    });

    const bottomNew = $("#bottomNewBtn");
    if (bottomNew) bottomNew.addEventListener("click", () => openDocChoice());

    const agendaForm = $("#agendaForm");
    if (agendaForm) {
      agendaForm.addEventListener("submit", (e) => {
        e.preventDefault();
        saveAgendaForm();
      });
    }
    const agendaNewBtn = $("#agendaNewBtn");
    if (agendaNewBtn) {
      agendaNewBtn.addEventListener("click", () => {
        resetAgendaForm();
        navigate("agenda");
        revealAgendaForm();
      });
    }
    const homeNewAgenda = $("#homeNewAgenda");
    if (homeNewAgenda) {
      homeNewAgenda.addEventListener("click", () => {
        resetAgendaForm();
        navigate("agenda");
        revealAgendaForm();
      });
    }
    const agendaCancelEdit = $("#agendaCancelEdit");
    const dismissAgendaFormWithToast = () => {
      const wasEditing = !!agendaEditingId || !!(teamEditing && teamEditing.kind === "agenda");
      dismissAgendaForm();
      if (wasEditing) showToast("Edição cancelada.");
    };
    if (agendaCancelEdit) agendaCancelEdit.addEventListener("click", dismissAgendaFormWithToast);
    const agendaFormCancel = $("#agendaFormCancel");
    if (agendaFormCancel) agendaFormCancel.addEventListener("click", dismissAgendaForm);
    const agendaFormClose = $("#agendaFormClose");
    if (agendaFormClose) agendaFormClose.addEventListener("click", dismissAgendaForm);
    const agendaFormDialog = $("#agendaFormDialog");
    if (agendaFormDialog) {
      agendaFormDialog.addEventListener("click", (e) => {
        if (e.target === agendaFormDialog) dismissAgendaForm();
      });
      agendaFormDialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        dismissAgendaForm();
      });
      agendaFormDialog.addEventListener("close", () => {
        body.classList.remove("modal-open");
        cancelAgendaCepLookup();
      });
    }
    const agendaDetailForm = $("#agendaDetailForm");
    if (agendaDetailForm) {
      agendaDetailForm.addEventListener("submit", (e) => {
        e.preventDefault();
        saveAgendaStatus();
      });
    }
    const agendaDetailClose = $("#agendaDetailClose");
    if (agendaDetailClose) agendaDetailClose.addEventListener("click", closeAgendaDetail);
    const agendaDetailEdit = $("#agendaDetailEdit");
    if (agendaDetailEdit) agendaDetailEdit.addEventListener("click", editAgendaFromDetail);
    const agendaDetailDelete = $("#agendaDetailDelete");
    if (agendaDetailDelete) agendaDetailDelete.addEventListener("click", deleteAgendaFromDetail);
    const agendaDetailDialog = $("#agendaDetailDialog");
    if (agendaDetailDialog) {
      agendaDetailDialog.addEventListener("click", (e) => {
        if (e.target === agendaDetailDialog) closeAgendaDetail();
      });
      agendaDetailDialog.addEventListener("close", () => {
        agendaDetailId = null;
        body.classList.remove("modal-open");
      });
      agendaDetailDialog.addEventListener("cancel", () => {
        agendaDetailId = null;
        body.classList.remove("modal-open");
      });
    }
    const homeCollectionClose = $("#homeCollectionClose");
    if (homeCollectionClose) homeCollectionClose.addEventListener("click", closeHomeCollection);
    const homeCollectionDone = $("#homeCollectionDone");
    if (homeCollectionDone) homeCollectionDone.addEventListener("click", closeHomeCollection);
    const homeCollectionArea = $("#homeCollectionArea");
    if (homeCollectionArea) homeCollectionArea.addEventListener("click", openHomeCollectionArea);
    const homeCollectionDialog = $("#homeCollectionDialog");
    if (homeCollectionDialog) {
      homeCollectionDialog.addEventListener("click", (e) => {
        if (e.target === homeCollectionDialog) closeHomeCollection();
      });
      homeCollectionDialog.addEventListener("close", () => {
        homeCollectionKind = "";
        body.classList.remove("modal-open");
      });
      homeCollectionDialog.addEventListener("cancel", () => {
        homeCollectionKind = "";
        body.classList.remove("modal-open");
      });
    }
    const agendaArchiveClose = $("#agendaArchiveClose");
    if (agendaArchiveClose) agendaArchiveClose.addEventListener("click", closeAgendaArchive);
    const agendaArchiveDone = $("#agendaArchiveDone");
    if (agendaArchiveDone) agendaArchiveDone.addEventListener("click", closeAgendaArchive);
    const agendaArchiveDialog = $("#agendaArchiveDialog");
    if (agendaArchiveDialog) {
      agendaArchiveDialog.addEventListener("click", (e) => {
        if (e.target === agendaArchiveDialog) closeAgendaArchive();
      });
      agendaArchiveDialog.addEventListener("close", () => {
        body.classList.remove("modal-open");
      });
      agendaArchiveDialog.addEventListener("cancel", () => {
        body.classList.remove("modal-open");
      });
    }
    const agendaClientSelect = $("#agendaClientSelect");
    if (agendaClientSelect) {
      agendaClientSelect.addEventListener("change", () => {
        const client = clientes.find((c) => c.id === agendaClientSelect.value);
        if (client) fillAgendaFormFromClient(client);
      });
    }
    const agendaCep = $("#agendaCep");
    if (agendaCep) {
      agendaCep.addEventListener("input", () => {
        const formatted = formatCep(agendaCep.value);
        if (agendaCep.value !== formatted) agendaCep.value = formatted;
        scheduleAgendaCepLookup(formatted);
      });
      agendaCep.addEventListener("change", () => {
        const formatted = formatCep(agendaCep.value);
        agendaCep.value = formatted;
        scheduleAgendaCepLookup(formatted);
      });
    }
    const agendaNotifyBtn = $("#agendaNotifyBtn");
    if (agendaNotifyBtn) agendaNotifyBtn.addEventListener("click", enableAgendaNotifications);

    [els.billFileInput, els.billCameraInput].forEach((input) => {
      if (!input) return;
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (file) await handleBillFile(file);
        input.value = "";
      });
    });
    const billApply = $("#billApply");
    if (billApply) billApply.addEventListener("click", applyBillData);
    const billCancel = $("#billCancel");
    if (billCancel) billCancel.addEventListener("click", closeBillDialog);
    const billDialogClose = $("#billDialogClose");
    if (billDialogClose) billDialogClose.addEventListener("click", closeBillDialog);
    const billPreviewWrap = $("#billPreviewWrap");
    if (billPreviewWrap) {
      billPreviewWrap.addEventListener("click", () => {
        if (billBusy) return;
        openPhotoSourceDialog("bill");
      });
      billPreviewWrap.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!billBusy) openPhotoSourceDialog("bill");
      });
    }
    const billAiConfigBtn = $("#billAiConfigBtn");
    if (billAiConfigBtn) {
      billAiConfigBtn.addEventListener("click", () => {
        const cfg = $("#billAiConfig");
        if (billAiServerReady) {
          if (cfg) cfg.hidden = true;
          refreshBillAiUI();
          showToast("Leitura com IA ativada.");
          return;
        }
        if (!cfg) return;
        cfg.hidden = !cfg.hidden;
        refreshBillAiUI();
        if (!cfg.hidden) {
          const input = $("#billAiKey");
          if (input) input.focus();
        }
      });
    }
    const billAiSave = $("#billAiSave");
    if (billAiSave) {
      billAiSave.addEventListener("click", () => {
        const input = $("#billAiKey");
        const key = input ? input.value.trim() : "";
        safeStorageSet(BILL_AI_KEY_STORAGE, key);
        const cfg = $("#billAiConfig");
        if (cfg) cfg.hidden = true;
        refreshBillAiUI();
        showToast(key ? "Chave de IA salva neste aparelho." : "Chave removida. Leitura local ativada.");
      });
    }
    if (els.billDialog) {
      els.billDialog.addEventListener("click", (e) => {
        if (e.target === els.billDialog) closeBillDialog();
      });
      els.billDialog.addEventListener("close", () => body.classList.remove("modal-open"));
      els.billDialog.addEventListener("cancel", () => {
        body.classList.remove("modal-open");
        billTarget = null;
      });
    }

    // Financeiro
    const financeForm = $("#financeForm");
    if (financeForm) {
      financeForm.addEventListener("submit", (e) => {
        e.preventDefault();
        saveFinanceEntry();
      });
    }
    const financeNewBtn = $("#financeNewBtn");
    if (financeNewBtn) financeNewBtn.addEventListener("click", () => openFinanceDialog({ type: "expense" }));
    $$("[data-finance-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.financeOpen === "income" ? "income" : "expense";
        const same = financeTypeFilter === kind;
        financeTypeFilter = same ? "" : kind;
        financeCategoryFilter = "";
        renderFinance();
      });
    });
    $$("[data-finance-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.financeAdd === "income" ? "income" : "expense";
        openFinanceDialog({ type: kind, date: todayISO() });
      });
    });
    $$("[data-finance-today]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.financeToday || "all";
        const nextType = kind === "all" ? "" : kind;
        const same = financePeriodFilter === "today" && financeTypeFilter === nextType;
        if (same) {
          financePeriodFilter = "month";
          financeSelectedMonth = financeCurrentMonthKey();
        } else {
          financePeriodFilter = "today";
          financeSelectedDate = todayISO();
        }
        financeTypeFilter = same ? "" : nextType;
        financeCategoryFilter = "";
        renderFinance();
      });
    });
    $$("[data-finance-type-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        financeTypeFilter = btn.dataset.financeTypeFilter || "";
        financeCategoryFilter = "";
        renderFinance();
      });
    });
    $$("[data-finance-period-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.financePeriodFilter;
        financePeriodFilter = next === "today" ? "today" : next === "year" ? "year" : "month";
        if (financePeriodFilter === "today") financeSelectedDate = todayISO();
        else if (financePeriodFilter === "year") financeSelectedYear = todayISO().slice(0, 4);
        else financeSelectedMonth = financeCurrentMonthKey();
        financeCategoryFilter = "";
        renderFinance();
      });
    });
    const financePeriodDate = $("#financePeriodDate");
    if (financePeriodDate) {
      financePeriodDate.addEventListener("change", () => {
        const todayKey = todayISO();
        const value = financePeriodDate.value;
        financeSelectedDate = value && value <= todayKey ? value : todayKey;
        financePeriodFilter = "today";
        financeCategoryFilter = "";
        renderFinance();
      });
    }
    const financePeriodMonth = $("#financePeriodMonth");
    if (financePeriodMonth) {
      financePeriodMonth.addEventListener("change", () => {
        const curMonth = todayISO().slice(0, 7);
        const value = financePeriodMonth.value;
        financeSelectedMonth = value && value <= curMonth ? value : curMonth;
        financePeriodFilter = "month";
        financeCategoryFilter = "";
        renderFinance();
      });
    }
    const financePeriodYear = $("#financePeriodYear");
    if (financePeriodYear) {
      financePeriodYear.addEventListener("change", () => {
        const curYear = todayISO().slice(0, 4);
        const value = financePeriodYear.value;
        financeSelectedYear = /^\d{4}$/.test(value) && value <= curYear ? value : curYear;
        financePeriodFilter = "year";
        financeCategoryFilter = "";
        renderFinance();
      });
    }
    const financeShowAllBtn = $("#financeShowAllBtn");
    if (financeShowAllBtn) {
      financeShowAllBtn.addEventListener("click", () => {
        financeShowAll = true;
        renderFinance();
        const search = $("#financeSearch");
        if (search) search.focus({ preventScroll: true });
      });
    }
    const financeShowLessBtn = $("#financeShowLessBtn");
    if (financeShowLessBtn) {
      financeShowLessBtn.addEventListener("click", () => {
        financeShowAll = false;
        financeSearchQuery = "";
        financeCategoryFilter = "";
        renderFinance();
      });
    }
    const financeSearch = $("#financeSearch");
    if (financeSearch) {
      financeSearch.addEventListener("input", () => {
        financeSearchQuery = financeSearch.value;
        renderFinance();
      });
    }
    const financeTabs = $("#financeTabs");
    if (financeTabs) {
      financeTabs.addEventListener("click", (e) => {
        const tab = e.target.closest("[data-finance-filter]");
        if (!tab) return;
        financeCategoryFilter = tab.dataset.financeFilter || "";
        renderFinance();
      });
    }
    const financeAmount = $("#financeAmount");
    if (financeAmount) {
      financeAmount.addEventListener("input", () => financeAmount.classList.remove("invalid"));
      financeAmount.addEventListener("blur", () => {
        const value = parseAmount(financeAmount.value);
        if (value !== null && value > 0) financeAmount.value = formatBRL(value);
      });
    }
    const financeCancel = $("#financeCancel");
    if (financeCancel) financeCancel.addEventListener("click", closeFinanceDialog);
    const financeDialogClose = $("#financeDialogClose");
    if (financeDialogClose) financeDialogClose.addEventListener("click", closeFinanceDialog);
    const financeCategoryEl = $("#financeCategory");
    if (financeCategoryEl) {
      financeCategoryEl.addEventListener("change", () => {
        financeCategoryEl.classList.remove("invalid");
        updateFinanceRefundUI();
        if (financeRefundActive()) {
          const clientSel = $("#financeClient");
          if (clientSel && !clientSel.value) {
            const quickEl = $("#financeQuick");
            const descEl = $("#financeDesc");
            matchFinanceRefundClient(`${quickEl ? quickEl.value : ""} ${descEl ? descEl.value : ""}`);
          }
        }
      });
    }
    const financeClientSel = $("#financeClient");
    if (financeClientSel) {
      financeClientSel.addEventListener("change", () => {
        financeClientSel.classList.remove("invalid");
        updateFinanceRefundUI();
        if (financeClientSel.value === "__other") {
          const other = $("#financeClientOther");
          if (other) setTimeout(() => other.focus({ preventScroll: true }), 40);
        }
      });
    }
    const financeClientOther = $("#financeClientOther");
    if (financeClientOther) {
      financeClientOther.addEventListener("input", () => financeClientOther.classList.remove("invalid"));
    }
    $$(".finance-type-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setFinanceType(btn.dataset.financeType);
        const quick = $("#financeQuick");
        if (quick && quick.value.trim()) applyFinanceQuick(quick.value);
      });
    });
    const financeQuick = $("#financeQuick");
    if (financeQuick) {
      financeQuick.addEventListener("change", () => applyFinanceQuick(financeQuick.value));
      financeQuick.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyFinanceQuick(financeQuick.value);
        }
      });
    }
    const financeMic = $("#financeMic");
    if (financeMic) financeMic.addEventListener("click", startFinanceVoice);
    if (els.financeDialog) {
      els.financeDialog.addEventListener("click", (e) => {
        if (e.target === els.financeDialog) closeFinanceDialog();
      });
      els.financeDialog.addEventListener("close", () => {
        body.classList.remove("modal-open");
        financeEditingId = null;
        if (teamEditing && teamEditing.kind === "financeiro") {
          const ctx = { ...teamEditing };
          teamEditing = null;
          renderTeamEditBars();
          finishTeamEdit(ctx, "financeiro");
        }
      });
    }
    const financeGroupClose = $("#financeGroupClose");
    if (financeGroupClose) financeGroupClose.addEventListener("click", closeFinanceGroupDialog);
    const financeGroupDone = $("#financeGroupDone");
    if (financeGroupDone) financeGroupDone.addEventListener("click", closeFinanceGroupDialog);
    const financeGroupDialog = $("#financeGroupDialog");
    if (financeGroupDialog) {
      financeGroupDialog.addEventListener("click", (e) => {
        if (e.target === financeGroupDialog) closeFinanceGroupDialog();
      });
      financeGroupDialog.addEventListener("close", () => {
        financeGroupSelectedKey = "";
        body.classList.remove("modal-open");
      });
      financeGroupDialog.addEventListener("cancel", () => {
        financeGroupSelectedKey = "";
        body.classList.remove("modal-open");
      });
    }

    const chooseLaudo = $("#chooseLaudo");
    if (chooseLaudo) {
      chooseLaudo.addEventListener("click", () => {
        const id = pendingClientId;
        closeDocChoice();
        if (id) useCliente(id);
        else newLaudo();
      });
    }
    const chooseRecibo = $("#chooseRecibo");
    if (chooseRecibo) {
      chooseRecibo.addEventListener("click", () => {
        const id = pendingClientId;
        closeDocChoice();
        const client = clientes.find((c) => c.id === id);
        if (client) startReciboForClient(client);
        else startNewRecibo();
      });
    }
    const chooseOrcamento = $("#chooseOrcamento");
    if (chooseOrcamento) {
      chooseOrcamento.addEventListener("click", () => {
        const id = pendingClientId;
        closeDocChoice();
        const client = clientes.find((c) => c.id === id);
        startNewOrcamento(client || null);
      });
    }
    const chooseTermo = $("#chooseTermo");
    if (chooseTermo) {
      chooseTermo.addEventListener("click", () => {
        const id = pendingClientId;
        closeDocChoice();
        const client = clientes.find((c) => c.id === id);
        startNewTermo(client || null);
      });
    }
    const chooseAgenda = $("#chooseAgenda");
    if (chooseAgenda) {
      chooseAgenda.addEventListener("click", () => {
        const id = pendingClientId;
        closeDocChoice();
        resetAgendaForm();
        const client = clientes.find((c) => c.id === id);
        if (client) fillAgendaFormFromClient(client);
        navigate("agenda");
        revealAgendaForm();
      });
    }
    const docChoiceClose = $("#docChoiceClose");
    if (docChoiceClose) docChoiceClose.addEventListener("click", closeDocChoice);

    const laudoClientEdit = $("#laudoClientEdit");
    if (laudoClientEdit) {
      laudoClientEdit.addEventListener("click", () => {
        state.fromClient = false;
        renderLaudoClientSummary();
        fillSavedClientSelect();
        requestAnimationFrame(() => {
          const input = $("#clientName");
          if (input) input.focus({ preventScroll: true });
        });
      });
    }

    const receiptEditPayer = $("#receiptEditPayer");
    if (receiptEditPayer) {
      receiptEditPayer.addEventListener("click", () => {
        payerCollapsed = false;
        renderReceipt();
        requestAnimationFrame(() => {
          const input = $("#reciboPayerName");
          if (input) input.focus({ preventScroll: true });
        });
      });
    }

    const companyBtn = $("#companySettingsBtn");
    if (companyBtn) companyBtn.addEventListener("click", openCompanyDialog);
    const companySave = $("#companySave");
    if (companySave) {
      companySave.addEventListener("click", (e) => {
        e.preventDefault();
        saveCompanyDialog();
      });
    }
    const companyCancel = $("#companyCancel");
    if (companyCancel) companyCancel.addEventListener("click", () => {
      if (els.companyDialog.open) els.companyDialog.close();
      body.classList.remove("modal-open");
    });
    const companyClose = $("#companyClose");
    if (companyClose) companyClose.addEventListener("click", () => {
      if (els.companyDialog.open) els.companyDialog.close();
      body.classList.remove("modal-open");
    });
    const companyLogoPick = $("#companyLogoPick");
    const companyLogoInput = $("#companyLogoInput");
    if (companyLogoPick && companyLogoInput) {
      companyLogoPick.addEventListener("click", () => {
        companyLogoInput.value = "";
        companyLogoInput.click();
      });
      companyLogoInput.addEventListener("change", async () => {
        const file = companyLogoInput.files && companyLogoInput.files[0];
        if (file) await processCompanyLogo(file);
        companyLogoInput.value = "";
      });
    }
    const companyLogoReset = $("#companyLogoReset");
    if (companyLogoReset) {
      companyLogoReset.addEventListener("click", () => {
        companyLogoDraft = "";
        renderCompanyLogoPreview();
      });
    }
    const companyTutorialBtn = $("#companyTutorialBtn");
    if (companyTutorialBtn) {
      companyTutorialBtn.addEventListener("click", () => {
        if (tutorialActive) return;
        if (els.companyDialog.open) els.companyDialog.close();
        body.classList.remove("modal-open");
        setTimeout(() => {
          startOnboardingTutorial({ force: true });
        }, 280);
      });
    }
    const docColorSwatches = $("#docColorSwatches");
    if (docColorSwatches) {
      docColorSwatches.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-doc-color]");
        if (!btn) return;
        e.preventDefault();
        docColorDraft = normalizeDocColor(btn.dataset.docColor);
        renderDocColorUI();
      });
    }
    const docColorInput = $("#docColorInput");
    if (docColorInput) {
      docColorInput.addEventListener("input", () => {
        docColorDraft = normalizeDocColor(docColorInput.value);
        renderDocColorUI();
      });
    }

    const clientSave = $("#clientSave");
    if (clientSave) {
      clientSave.addEventListener("click", (e) => {
        e.preventDefault();
        saveClientDialog();
      });
    }
    const clientCancel = $("#clientCancel");
    if (clientCancel) clientCancel.addEventListener("click", closeClientDialog);
    const clientDialogClose = $("#clientDialogClose");
    if (clientDialogClose) clientDialogClose.addEventListener("click", closeClientDialog);
    const clientBankDialog = $("#clientBankDialog");
    const clientBankClose = $("#clientBankClose");
    if (clientBankClose) clientBankClose.addEventListener("click", closeClientBank);
    const clientBankDone = $("#clientBankDone");
    if (clientBankDone) clientBankDone.addEventListener("click", closeClientBank);
    const clientBankEdit = $("#clientBankEdit");
    if (clientBankEdit) {
      clientBankEdit.addEventListener("click", () => {
        const id = clientBankId;
        closeClientBank();
        if (id) openClientDialog(id);
      });
    }
    const clientBankNew = $("#clientBankNew");
    if (clientBankNew) {
      clientBankNew.addEventListener("click", () => {
        const id = clientBankId;
        closeClientBank();
        openDocChoice(id);
      });
    }
    if (clientBankDialog) {
      clientBankDialog.addEventListener("click", (e) => {
        if (e.target === clientBankDialog) closeClientBank();
      });
      clientBankDialog.addEventListener("close", () => {
        clientBankId = "";
        body.classList.remove("modal-open");
      });
      clientBankDialog.addEventListener("cancel", () => {
        clientBankId = "";
        body.classList.remove("modal-open");
      });
    }
    const clientDeleteBtn = $("#clientDeleteBtn");
    if (clientDeleteBtn) {
      clientDeleteBtn.addEventListener("click", () => {
        if (editingClientId) requestDeleteClient(editingClientId, { fromDialog: true });
      });
    }
    const clientEditCnpj = $("#clientEditCnpj");
    if (clientEditCnpj) {
      clientEditCnpj.addEventListener("input", () => {
        const formatted = formatCpfCnpj(clientEditCnpj.value);
        if (clientEditCnpj.value !== formatted) clientEditCnpj.value = formatted;
      });
      clientEditCnpj.addEventListener("change", () => {
        const formatted = formatCpfCnpj(clientEditCnpj.value);
        clientEditCnpj.value = formatted;
        const check = validateDocumentStatus(formatted, $("#clientEditCnpjStatus"));
        if (check.complete && check.valid && check.type === "CNPJ") {
          lookupCnpj(formatted, { statusEl: $("#clientEditCnpjStatus"), onData: fillClientDialogFromCnpj });
        }
      });
    }
    const clientEditCep = $("#clientEditCep");
    if (clientEditCep) {
      clientEditCep.addEventListener("input", () => {
        const formatted = formatCep(clientEditCep.value);
        if (clientEditCep.value !== formatted) clientEditCep.value = formatted;
        scheduleClientCepLookup(formatted);
      });
      clientEditCep.addEventListener("change", () => {
        const formatted = formatCep(clientEditCep.value);
        clientEditCep.value = formatted;
        scheduleClientCepLookup(formatted);
      });
    }

    setupSignaturePad();

    $("#draftContinueBtn").addEventListener("click", () => {
      navigate("novo");
      setStep(draftStep || 0);
    });
    $("#draftDiscardBtn").addEventListener("click", () => {
      askConfirm({
        title: "Começar um novo laudo?",
        text: "O rascunho atual será substituído. Os laudos já salvos continuam guardados.",
        okLabel: "Começar novo"
      }, startNewLaudo);
    });

    $$(".stepper .step").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.dataset.step)));
    });
    els.wizardBack.addEventListener("click", () => setStep(currentStep - 1));
    els.wizardNext.addEventListener("click", () => setStep(currentStep + 1));
    els.wizardSave.addEventListener("click", async () => {
      const teamCtx = teamEditing && teamEditing.kind === "laudos" ? { ...teamEditing } : null;
      const saved = await saveLaudo();
      if (!saved) return;
      if (teamCtx) {
        finishTeamEdit(teamCtx, "laudos");
        return;
      }
      navigate("laudos");
      offerReciboAfterLaudo();
    });
    els.wizardDownload.addEventListener("click", downloadPdf);

    $("#wizardPreviewBtn").addEventListener("click", openPreview);
    els.closePreviewBtn.addEventListener("click", closePreview);
    $("#previewDownloadBtn").addEventListener("click", downloadPdf);
    $("#mobilePreviewBtn").addEventListener("click", openPreview);
    $("#mobileDownloadBtn").addEventListener("click", downloadPdf);

    $("#laudosSearch").addEventListener("input", renderLaudos);
    $("#clientesSearch").addEventListener("input", renderClientes);
    $("#recibosSearch").addEventListener("input", renderRecibos);
    const termosSearch = $("#termosSearch");
    if (termosSearch) termosSearch.addEventListener("input", renderTermos);
    const termosNewBtn = $("#termosNewBtn");
    if (termosNewBtn) termosNewBtn.addEventListener("click", () => startNewTermo());

    // Receipt form
    Object.entries(RECEIPT_BIND).forEach(([id, key]) => {
      const input = document.getElementById(id);
      if (!input) return;
      input.addEventListener("input", () => {
        if (key === "payerCep") {
          const formatted = formatCep(input.value);
          if (input.value !== formatted) input.value = formatted;
          receipt.payerCep = formatted;
          scheduleReceiptCepLookup(formatted);
        } else if (key === "payerDoc") {
          const formatted = formatCpfCnpj(input.value);
          if (input.value !== formatted) input.value = formatted;
          receipt.payerDoc = formatted;
        } else {
          if (key === "city") {
            cityManual.recibo = true;
            setGeoCityStatus("recibo", "");
          }
          receipt[key] = input.value;
        }
        input.classList.remove("invalid");
        renderReceipt();
      });
      input.addEventListener("change", () => {
        receipt[key] = input.value;
        if (key === "payerDoc") {
          const formatted = formatCpfCnpj(input.value);
          input.value = formatted;
          receipt.payerDoc = formatted;
          renderReceipt();
          const check = validateDocumentStatus(formatted, $("#reciboCnpjStatus"));
          if (check.complete && check.valid && check.type === "CNPJ") {
            lookupCnpj(formatted, { statusEl: $("#reciboCnpjStatus"), onData: applyCnpjToReceipt });
          }
        } else if (key === "payerCep") {
          const formatted = formatCep(input.value);
          input.value = formatted;
          receipt.payerCep = formatted;
          scheduleReceiptCepLookup(formatted);
          renderReceipt();
        } else if (key === "paymentMode") {
          updateReciboPaymentUI(input.value === "Outro");
          renderReceipt();
        }
      });
    });
    const reciboAddItem = $("#reciboAddItem");
    if (reciboAddItem) {
      reciboAddItem.addEventListener("click", () => {
        ensureReceiptItems();
        receipt.items.push(emptyReceiptItem());
        renderReceiptItemRows();
        syncReceiptDerived();
        renderReceipt();
        requestAnimationFrame(() => {
          const rows = $$(".receipt-item", $("#reciboItems") || document);
          const last = rows[rows.length - 1];
          const input = last && $(".receipt-item-title", last);
          if (input) input.focus({ preventScroll: true });
        });
      });
    }
    const reciboItems = $("#reciboItems");
    if (reciboItems) {
      reciboItems.addEventListener("input", (e) => {
        const field = e.target.dataset.receiptField;
        if (!field) return;
        const row = e.target.closest("[data-receipt-item]");
        if (!row) return;
        const item = (receipt.items || [])[Number(row.dataset.receiptItem)];
        if (!item) return;
        item[field] = e.target.value;
        e.target.classList.remove("invalid");
        syncReceiptDerived();
        updateReceiptRowTotals();
        renderReceipt();
      });
      reciboItems.addEventListener("change", (e) => {
        const field = e.target.dataset.receiptField;
        if (field !== "unit") return;
        const row = e.target.closest("[data-receipt-item]");
        if (!row) return;
        const item = (receipt.items || [])[Number(row.dataset.receiptItem)];
        if (!item) return;
        const formatted = maskMoneyInput(e.target.value);
        e.target.value = formatted;
        item.unit = formatted;
        syncReceiptDerived();
        updateReceiptRowTotals();
        renderReceipt();
      });
      reciboItems.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-receipt-remove]");
        if (!btn) return;
        e.preventDefault();
        const index = Number(btn.dataset.receiptRemove);
        ensureReceiptItems();
        if (receipt.items.length <= 1) receipt.items[0] = emptyReceiptItem();
        else receipt.items.splice(index, 1);
        renderReceiptItemRows();
        syncReceiptDerived();
        renderReceipt();
      });
    }
    els.reciboForm.addEventListener("submit", (e) => e.preventDefault());
    $("#reciboClientSelect").addEventListener("change", (e) => {
      if (e.target.value) useReceiptClient(e.target.value);
    });
    $("#reciboPreviewBtn").addEventListener("click", openPreview);
    $("#reciboClosePreviewBtn").addEventListener("click", closePreview);
    $("#reciboDownload").addEventListener("click", downloadReciboPdf);
    $("#reciboPreviewDownloadBtn").addEventListener("click", downloadReciboPdf);
    $("#reciboSave").addEventListener("click", async () => {
      const teamCtx = teamEditing && teamEditing.kind === "recibos" ? { ...teamEditing } : null;
      const snapshot = { ...receipt, items: (receipt.items || []).map((item) => ({ ...item })) };
      const saved = await saveRecibo();
      if (!saved) return;
      if (teamCtx) {
        finishTeamEdit(teamCtx, "recibos");
        return;
      }
      navigate("recibos");
      offerFinanceAfterRecibo(snapshot);
    });

    // Orçamento
    const orcamentosNewBtn = $("#orcamentosNewBtn");
    if (orcamentosNewBtn) orcamentosNewBtn.addEventListener("click", () => startNewOrcamento());
    const orcamentosSearch = $("#orcamentosSearch");
    if (orcamentosSearch) orcamentosSearch.addEventListener("input", renderOrcamentos);

    if (els.budgetForm) {
      els.budgetForm.addEventListener("submit", (e) => e.preventDefault());
      Object.entries(BUDGET_BIND).forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (!input) return;
        input.addEventListener("input", () => {
          input.classList.remove("invalid");
          if (key === "clientDoc") {
            const formatted = formatCpfCnpj(input.value);
            if (input.value !== formatted) input.value = formatted;
            budget.clientDoc = formatted;
          } else {
            if (key === "city") {
              cityManual.orcamento = true;
              setGeoCityStatus("orcamento", "");
            }
            budget[key] = input.value;
          }
          if (key === "notes") growTextarea(input);
          renderBudgetPreview();
        });
        input.addEventListener("change", () => {
          budget[key] = input.value;
          if (key === "discount") {
            const formatted = input.value.trim() ? formatBRL(input.value) : "";
            if (formatted) input.value = formatted;
            budget.discount = formatted || input.value;
          }
          renderBudgetPreview();
        });
      });
    }

    const budgetPaymentGrid = $("#budgetPaymentGrid");
    if (budgetPaymentGrid) {
      budgetPaymentGrid.addEventListener("change", (e) => {
        const box = e.target.closest('input[name="budgetPaymentModes"]');
        if (!box) return;
        const selected = new Set(Array.isArray(budget.paymentModes) ? budget.paymentModes : []);
        if (box.checked) selected.add(box.value);
        else selected.delete(box.value);
        budget.paymentModes = BUDGET_PAYMENT_OPTIONS.filter((mode) => selected.has(mode));
        updateBudgetPaymentUI(box.checked && box.value === "Outro");
        renderBudgetPreview();
      });
    }
    const budgetPaymentCustom = $("#orcamentoPaymentCustom");
    if (budgetPaymentCustom) {
      budgetPaymentCustom.addEventListener("input", () => {
        budget.paymentCustom = budgetPaymentCustom.value;
        renderBudgetPreview();
      });
    }

    const budgetClientSelect = $("#budgetClientSelect");
    if (budgetClientSelect) {
      budgetClientSelect.addEventListener("change", () => {
        const client = clientes.find((c) => c.id === budgetClientSelect.value);
        if (!client) {
          budget.clientId = "";
          return;
        }
        applyClientToBudget(client);
        bindBudgetForm();
        showToast(`Dados de ${client.name} preenchidos.`);
      });
    }

    const budgetAddItem = $("#budgetAddItem");
    if (budgetAddItem) {
      budgetAddItem.addEventListener("click", () => {
        budget.items.push(emptyBudgetItem());
        renderBudgetItemRows();
        renderBudgetPreview();
        requestAnimationFrame(() => {
          const rows = $$(".budget-item", $("#budgetItems") || document);
          const last = rows[rows.length - 1];
          const input = last && $(".budget-item-desc", last);
          if (input) input.focus({ preventScroll: true });
        });
      });
    }

    const budgetItems = $("#budgetItems");
    if (budgetItems) {
      budgetItems.addEventListener("input", (e) => {
        const field = e.target.dataset.budgetField;
        if (!field) return;
        const row = e.target.closest("[data-budget-item]");
        if (!row) return;
        const item = budget.items[Number(row.dataset.budgetItem)];
        if (!item) return;
        item[field] = e.target.value;
        e.target.classList.remove("invalid");
        updateBudgetRowTotals();
        renderBudgetPreview();
      });
      budgetItems.addEventListener("change", (e) => {
        const field = e.target.dataset.budgetField;
        if (field !== "unit") return;
        const row = e.target.closest("[data-budget-item]");
        if (!row) return;
        const item = budget.items[Number(row.dataset.budgetItem)];
        if (!item) return;
        const formatted = e.target.value.trim() ? formatBRL(e.target.value) : "";
        if (formatted) {
          e.target.value = formatted;
          item.unit = formatted;
        }
        updateBudgetRowTotals();
        renderBudgetPreview();
      });
      budgetItems.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-budget-remove]");
        if (!btn) return;
        e.preventDefault();
        const index = Number(btn.dataset.budgetRemove);
        if (budget.items.length <= 1) {
          budget.items[0] = emptyBudgetItem();
        } else {
          budget.items.splice(index, 1);
        }
        renderBudgetItemRows();
        renderBudgetPreview();
      });
    }

    const orcamentoPreviewBtn = $("#orcamentoPreviewBtn");
    if (orcamentoPreviewBtn) orcamentoPreviewBtn.addEventListener("click", openPreview);
    const budgetClosePreviewBtn = $("#budgetClosePreviewBtn");
    if (budgetClosePreviewBtn) budgetClosePreviewBtn.addEventListener("click", closePreview);
    const orcamentoDownload = $("#orcamentoDownload");
    if (orcamentoDownload) orcamentoDownload.addEventListener("click", downloadOrcamentoPdf);
    const budgetPreviewDownloadBtn = $("#budgetPreviewDownloadBtn");
    if (budgetPreviewDownloadBtn) budgetPreviewDownloadBtn.addEventListener("click", downloadOrcamentoPdf);
    const orcamentoSave = $("#orcamentoSave");
    if (orcamentoSave) {
      orcamentoSave.addEventListener("click", async () => {
        const teamCtx = teamEditing && teamEditing.kind === "orcamentos" ? { ...teamEditing } : null;
        const saved = await saveOrcamento();
        if (!saved) return;
        if (teamCtx) {
          finishTeamEdit(teamCtx, "orcamentos");
          return;
        }
        navigate("orcamentos");
      });
    }

    // Termo
    if (els.termoForm) {
      els.termoForm.addEventListener("submit", (e) => e.preventDefault());
      Object.entries(TERMO_BIND).forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (!input) return;
        input.addEventListener("input", () => {
          input.classList.remove("invalid");
          if (key === "clientDoc") {
            const formatted = formatCpfCnpj(input.value);
            if (input.value !== formatted) input.value = formatted;
            termo.clientDoc = formatted;
          } else {
            termo[key] = input.value;
          }
          if (key === "text") growTextarea(input);
          renderTermoPreview();
        });
        input.addEventListener("change", () => {
          termo[key] = input.value;
          if (key === "clientDoc") {
            const formatted = formatCpfCnpj(input.value);
            input.value = formatted;
            termo.clientDoc = formatted;
          }
          renderTermoPreview();
        });
      });
    }
    const termoClientSelect = $("#termoClientSelect");
    if (termoClientSelect) {
      termoClientSelect.addEventListener("change", (e) => {
        if (e.target.value) useTermoClient(e.target.value);
      });
    }
    const termoRestoreText = $("#termoRestoreText");
    if (termoRestoreText) {
      termoRestoreText.addEventListener("click", () => {
        termo.text = TERMO_DEFAULT_TEXT;
        const input = $("#termoText");
        if (input) {
          input.value = termo.text;
          growTextarea(input);
        }
        renderTermoPreview();
        showToast("Texto padrão restaurado.");
      });
    }
    const termoPreviewBtn = $("#termoPreviewBtn");
    if (termoPreviewBtn) termoPreviewBtn.addEventListener("click", openPreview);
    const termoClosePreviewBtn = $("#termoClosePreviewBtn");
    if (termoClosePreviewBtn) termoClosePreviewBtn.addEventListener("click", closePreview);
    const termoDownload = $("#termoDownload");
    if (termoDownload) termoDownload.addEventListener("click", downloadTermoPdf);
    const termoPreviewDownloadBtn = $("#termoPreviewDownloadBtn");
    if (termoPreviewDownloadBtn) termoPreviewDownloadBtn.addEventListener("click", downloadTermoPdf);
    const termoSave = $("#termoSave");
    if (termoSave) {
      termoSave.addEventListener("click", async () => {
        const saved = await saveTermo();
        if (!saved) return;
        navigate("termos");
      });
    }

    const openSignature = () => {
      renderSignatureUI();
      openDialog(els.signatureDialog);
      requestAnimationFrame(() => signaturePadClear());
    };
    $("#signatureBtn").addEventListener("click", openSignature);
    $("#signatureEditBtn").addEventListener("click", openSignature);
    $("#signatureUploadBtn").addEventListener("click", openSignature);

    const signatureInput = $("#signatureDialogInput");
    signatureInput.addEventListener("click", () => { signatureInput.value = ""; });
    signatureInput.addEventListener("change", async () => {
      const file = signatureInput.files && signatureInput.files[0];
      if (file) await handleSignatureFile(file);
      signatureInput.value = "";
    });
    $("#signatureRemoveBtn").addEventListener("click", removeSignature);
    $("#signatureDialogRemove").addEventListener("click", removeSignature);

    // Dialog buttons close the dialog through the form, but some browsers do
    // not fire the "close" event in that flow. Handle the buttons directly so
    // the page never stays locked with body.modal-open.
    $("#confirmOk").addEventListener("click", (e) => {
      e.preventDefault();
      const action = confirmAction;
      confirmAction = null;
      confirmCancelAction = null;
      body.classList.remove("modal-open");
      if (els.confirmDialog.open) els.confirmDialog.close("confirm");
      if (action) action();
    });
    $("#confirmCancel").addEventListener("click", (e) => {
      e.preventDefault();
      const action = confirmCancelAction;
      confirmAction = null;
      confirmCancelAction = null;
      body.classList.remove("modal-open");
      if (els.confirmDialog.open) els.confirmDialog.close("cancel");
      if (action) action();
    });
    els.confirmDialog.addEventListener("close", () => {
      // close fires asynchronously; ignore it if the dialog was reopened
      // right away (e.g. "Now now" chaining into a second confirmation).
      if (els.confirmDialog.open) return;
      confirmAction = null;
      confirmCancelAction = null;
      els.confirmDialog.returnValue = "";
      body.classList.toggle("modal-open", !!document.querySelector("dialog[open]"));
    });
    els.confirmDialog.addEventListener("cancel", () => {
      confirmAction = null;
      confirmCancelAction = null;
      body.classList.toggle("modal-open", !!document.querySelector("dialog[open]"));
    });

    [els.clientDialog, els.financeDialog].forEach((dialog) => {
      if (!dialog) return;
      dialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        if (dialog === els.clientDialog) closeClientDialog();
        else closeFinanceDialog();
      });
    });

    [els.signatureDialog, els.installDialog, els.docChoiceDialog, els.companyDialog, els.clientDialog].forEach((dialog) => {
      if (!dialog) return;
      dialog.addEventListener("click", (e) => {
        if (dialog === els.clientDialog) {
          const isCloser = e.target.closest('button[value="close"]');
          if (isCloser || e.target === dialog) {
            e.preventDefault();
            closeClientDialog();
            return;
          }
        }
        const closer = e.target.closest('button[value="close"]');
        if (closer) {
          e.preventDefault();
          dialog.returnValue = closer.value || "close";
          if (dialog.open) dialog.close();
          body.classList.remove("modal-open");
          return;
        }
        // Tapping the backdrop closes the dialog too.
        if (e.target === dialog) {
          dialog.returnValue = "";
          if (dialog.open) dialog.close();
          body.classList.remove("modal-open");
        }
      });
      dialog.addEventListener("close", () => body.classList.remove("modal-open"));
      dialog.addEventListener("cancel", () => body.classList.remove("modal-open"));
    });

    els.installBtn.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } catch { /* ignore */ }
        deferredPrompt = null;
        if (!isStandalone()) els.installBtn.hidden = false;
      } else {
        openDialog(els.installDialog);
      }
    });

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      els.installBtn.hidden = false;
    });
    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      els.installBtn.hidden = true;
      showToast("Aplicativo instalado! Procure o G Laudos na tela inicial.");
    });

    const routeDialog = $("#routeDialog");
    const routeClose = $("#routeClose");
    if (routeClose) routeClose.addEventListener("click", closeAgendaRouteDialog);
    ["routeWaze", "routeMaps"].forEach((id) => {
      const link = document.getElementById(id);
      if (link) link.addEventListener("click", () => closeAgendaRouteDialog());
    });
    if (routeDialog) {
      routeDialog.addEventListener("click", (e) => {
        if (e.target === routeDialog) closeAgendaRouteDialog();
      });
      routeDialog.addEventListener("close", () => body.classList.remove("modal-open"));
      routeDialog.addEventListener("cancel", () => body.classList.remove("modal-open"));
    }

    document.addEventListener("click", (e) => {
      const closeHomeDialog = () => {
        if ($("#homeCollectionDialog") && $("#homeCollectionDialog").open) closeHomeCollection();
      };
      if (!e.target.closest("#homeSearchBox") && !e.target.closest("#homeSearchPanel")) {
        const searchPanelEl = $("#homeSearchPanel");
        if (searchPanelEl && !searchPanelEl.hidden) searchPanelEl.hidden = true;
      }
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        e.preventDefault();
        navigate(nav.dataset.nav);
        return;
      }
      const quickCreate = e.target.closest("[data-quick-create]");
      if (quickCreate) {
        e.preventDefault();
        const kind = quickCreate.dataset.quickCreate;
        if (kind === "laudo") newLaudo();
        else if (kind === "recibo") navigate("recibos");
        else if (kind === "orcamento") navigate("orcamentos");
        else if (kind === "termo") navigate("termos");
        else if (kind === "cliente") navigate("clientes");
        return;
      }
      const homeCollection = e.target.closest("[data-home-collection]");
      if (homeCollection) {
        e.preventDefault();
        openHomeCollection(homeCollection.dataset.homeCollection);
        return;
      }
      const newBtn = e.target.closest("[data-new-laudo]");
      if (newBtn) {
        e.preventDefault();
        newLaudo();
        return;
      }
      const newReceipt = e.target.closest("[data-new-receipt]");
      if (newReceipt) {
        e.preventDefault();
        startNewRecibo();
        return;
      }
      const newBudget = e.target.closest("[data-new-orcamento]");
      if (newBudget) {
        e.preventDefault();
        startNewOrcamento();
        return;
      }
      const newTermo = e.target.closest("[data-new-termo]");
      if (newTermo) {
        e.preventDefault();
        startNewTermo();
        return;
      }
      const scanBill = e.target.closest("[data-scan-bill]");
      if (scanBill) {
        e.preventDefault();
        openBillPicker(scanBill.dataset.scanBill);
        return;
      }
      const agendaNew = e.target.closest("[data-agenda-new]");
      if (agendaNew) {
        e.preventDefault();
        resetAgendaForm();
        navigate("agenda");
        revealAgendaForm();
        return;
      }
      const agendaEdit = e.target.closest("[data-agenda-edit]");
      if (agendaEdit) {
        e.preventDefault();
        e.stopPropagation();
        editAgenda(agendaEdit.dataset.agendaEdit);
        return;
      }
      const agendaDel = e.target.closest("[data-agenda-del]");
      if (agendaDel) {
        e.preventDefault();
        e.stopPropagation();
        requestDeleteAgenda(agendaDel.dataset.agendaDel);
        return;
      }
      const agendaArchiveOpen = e.target.closest("[data-agenda-archive-open]");
      if (agendaArchiveOpen) {
        e.preventDefault();
        openAgendaArchive();
        return;
      }
      const homeRoute = e.target.closest("[data-home-agenda-route]");
      if (homeRoute) {
        e.preventDefault();
        openAgendaRouteDialog(homeRoute.dataset.homeAgendaRoute);
        return;
      }
      const agendaOpen = e.target.closest("[data-agenda-open]");
      if (agendaOpen) {
        const action = e.target.closest("a[href], button:not([data-agenda-open])");
        if (!action) {
          e.preventDefault();
          if ($("#agendaArchiveDialog") && $("#agendaArchiveDialog").open) closeAgendaArchive();
          openAgendaDetail(agendaOpen.dataset.agendaOpen);
        }
        return;
      }
      const financeGroup = e.target.closest("[data-finance-group]");
      if (financeGroup) {
        e.preventDefault();
        openFinanceGroup(financeGroup.dataset.financeGroup);
        return;
      }
      const financeEdit = e.target.closest("[data-finance-edit]");
      if (financeEdit) {
        e.preventDefault();
        e.stopPropagation();
        if ($("#financeGroupDialog") && $("#financeGroupDialog").open) closeFinanceGroupDialog();
        openFinanceDialog({ id: financeEdit.dataset.financeEdit });
        return;
      }
      const financeDel = e.target.closest("[data-finance-del]");
      if (financeDel) {
        e.preventDefault();
        e.stopPropagation();
        if ($("#financeGroupDialog") && $("#financeGroupDialog").open) closeFinanceGroupDialog();
        requestDeleteFinance(financeDel.dataset.financeDel);
        return;
      }
      const open = e.target.closest("[data-open-laudo]");
      if (open) {
        e.preventDefault();
        closeHomeDialog();
        openLaudo(open.dataset.openLaudo);
        return;
      }
      const openReceipt = e.target.closest("[data-open-recibo]");
      if (openReceipt) {
        e.preventDefault();
        closeHomeDialog();
        openRecibo(openReceipt.dataset.openRecibo);
        return;
      }
      const openBudget = e.target.closest("[data-open-orcamento]");
      if (openBudget) {
        e.preventDefault();
        closeHomeDialog();
        openOrcamento(openBudget.dataset.openOrcamento);
        return;
      }
      const openTermoBtn = e.target.closest("[data-open-termo]");
      if (openTermoBtn) {
        e.preventDefault();
        closeHomeDialog();
        openTermo(openTermoBtn.dataset.openTermo);
        return;
      }
      const delBudget = e.target.closest("[data-del-orcamento]");
      if (delBudget) {
        e.preventDefault();
        e.stopPropagation();
        closeHomeDialog();
        requestDeleteOrcamento(delBudget.dataset.delOrcamento);
        return;
      }
      const delTermo = e.target.closest("[data-del-termo]");
      if (delTermo) {
        e.preventDefault();
        e.stopPropagation();
        closeHomeDialog();
        requestDeleteTermo(delTermo.dataset.delTermo);
        return;
      }
      const del = e.target.closest("[data-del-laudo]");
      if (del) {
        e.preventDefault();
        e.stopPropagation();
        closeHomeDialog();
        requestDeleteLaudo(del.dataset.delLaudo);
        return;
      }
      const delReceipt = e.target.closest("[data-del-recibo]");
      if (delReceipt) {
        e.preventDefault();
        e.stopPropagation();
        closeHomeDialog();
        requestDeleteRecibo(delReceipt.dataset.delRecibo);
        return;
      }
      const editClient = e.target.closest("[data-edit-client]");
      if (editClient) {
        e.preventDefault();
        e.stopPropagation();
        closeHomeDialog();
        openClientDialog(editClient.dataset.editClient);
        return;
      }
      const delClient = e.target.closest("[data-del-client]");
      if (delClient) {
        e.preventDefault();
        e.stopPropagation();
        closeHomeDialog();
        requestDeleteClient(delClient.dataset.delClient);
        return;
      }
      const openClient = e.target.closest("[data-open-client]");
      if (openClient) {
        e.preventDefault();
        closeHomeDialog();
        openClientBank(openClient.dataset.openClient);
        return;
      }
      const bankDelete = e.target.closest("[data-bank-delete]");
      if (bankDelete) {
        e.preventDefault();
        e.stopPropagation();
        const kind = bankDelete.dataset.bankDelete;
        const id = bankDelete.dataset.bankId;
        if (kind === "laudo") requestDeleteLaudo(id);
        else if (kind === "recibo") requestDeleteRecibo(id);
        else if (kind === "orcamento") requestDeleteOrcamento(id);
        else if (kind === "finance") requestDeleteFinance(id);
        return;
      }
      const bankLaudo = e.target.closest("[data-bank-laudo]");
      if (bankLaudo) {
        e.preventDefault();
        const id = bankLaudo.dataset.bankLaudo;
        closeClientBank();
        openLaudo(id);
        return;
      }
      const bankRecibo = e.target.closest("[data-bank-recibo]");
      if (bankRecibo) {
        e.preventDefault();
        const id = bankRecibo.dataset.bankRecibo;
        closeClientBank();
        openRecibo(id);
        return;
      }
      const bankOrcamento = e.target.closest("[data-bank-orcamento]");
      if (bankOrcamento) {
        e.preventDefault();
        const id = bankOrcamento.dataset.bankOrcamento;
        closeClientBank();
        openOrcamento(id);
        return;
      }
      const bankFinance = e.target.closest("[data-bank-finance]");
      if (bankFinance) {
        e.preventDefault();
        const id = bankFinance.dataset.bankFinance;
        closeClientBank();
        openFinanceDialog({ id });
        return;
      }
      const goto = e.target.closest("[data-goto-step]");
      if (goto) {
        e.preventDefault();
        setStep(Number(goto.dataset.gotoStep));
      }
    });

    document.addEventListener("keydown", (e) => {
      const routeCard = e.target && e.target.closest ? e.target.closest("[data-home-agenda-route]") : null;
      if (routeCard && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        openAgendaRouteDialog(routeCard.dataset.homeAgendaRoute);
        return;
      }
      if (e.key !== "Escape") return;
      if (body.classList.contains("preview-open")) closePreview();
    });

    window.addEventListener("resize", () => {
      clearTimeout(window.__glaudosResizeT);
      window.__glaudosResizeT = setTimeout(() => {
        fitPreview();
        applyFit();
        applyReceiptFit();
        applyBudgetFit();
        applyTermoFit();
      }, 120);
    });

    window.addEventListener("scroll", syncHeaderState, { passive: true });
    syncHeaderState();

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        fitPreview();
        updateAgendaNotifyStatus();
        checkAgendaReminders();
        if (pendingLaudoAttachment) {
          pendingLaudoAttachment = false;
          showToast("Anexe o PDF no WhatsApp em Anexar > Documento.");
          setTimeout(() => offerReciboAfterLaudo(), 1400);
        }
      }
    });

    window.addEventListener("hashchange", () => {
      navigate(location.hash.replace(/^#\/?/, ""), { updateHash: false });
    });
  }

  function syncHeaderState() {
    body.classList.toggle("header-scrolled", window.scrollY > 8);
  }

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  /* ---------------- init ---------------- */

  /* ---------------- nuvem (Supabase) ---------------- */

  const CLOUD_META_KEY = "glaudos.cloud.meta.v1";
  const CLOUD_COLLECTIONS = ["laudos", "recibos", "orcamentos", "clientes", "agenda", "financeiro"];
  let cloudApplying = false;

  function cloudApi() {
    return window.GLaudosCloud && window.GLaudosCloud.configured ? window.GLaudosCloud : null;
  }

  function cloudMeta() {
    try { return JSON.parse(safeStorageGet(CLOUD_META_KEY) || "{}"); } catch { return {}; }
  }
  function cloudSetMeta(key, value) {
    const meta = cloudMeta();
    if (value) meta[key] = value;
    else delete meta[key];
    safeStorageSet(CLOUD_META_KEY, JSON.stringify(meta));
  }

  function cloudQueue(key, getter) {
    if (cloudApplying) return;
    const api = cloudApi();
    if (api && api.profile) api.queuePush(key, getter);
  }

  function cloudSnapshot(key) {
    switch (key) {
      case "laudos": return laudos;
      case "recibos": return recibos;
      case "orcamentos": return orcamentos;
      case "clientes": return clientes;
      case "agenda": return agenda;
      case "financeiro": return finances;
      case "settings": return { company, signature: signatureData };
      default: return undefined;
    }
  }

  function cloudSortByUpdated(list) {
    return list.filter((item) => item && item.id)
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }

  function cloudApplyCollection(key, value) {
    if (!Array.isArray(value)) return;
    if (key === "laudos") laudos = cloudSortByUpdated(value);
    else if (key === "recibos") recibos = cloudSortByUpdated(value);
    else if (key === "orcamentos") orcamentos = cloudSortByUpdated(value);
    else if (key === "clientes") clientes = cloudSortByUpdated(value);
    else if (key === "agenda") agenda = value.filter((item) => item && item.id && item.date && item.time);
    else if (key === "financeiro") {
      finances = value.filter((item) => item && item.id && item.amount).map((item) => {
        const category = financeCategoryName(item.category);
        return category === item.category ? item : { ...item, category };
      });
      finances.sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
    }
    normalizeDocCityFields();
  }

  function cloudPersistAllLocal() {
    safeStorageSet(LAUDOS_KEY, JSON.stringify(laudos));
    safeStorageSet(RECIBOS_KEY, JSON.stringify(recibos));
    safeStorageSet(ORCAMENTOS_KEY, JSON.stringify(orcamentos));
    safeStorageSet(CLIENTES_KEY, JSON.stringify(clientes));
    safeStorageSet(AGENDA_KEY, JSON.stringify(agenda));
    safeStorageSet(FINANCE_KEY, JSON.stringify(finances));
    safeStorageSet(TERMOS_KEY, JSON.stringify(termos));
  }

  function cloudLocalCount() {
    return CLOUD_COLLECTIONS.reduce((sum, key) => sum + (cloudSnapshot(key) || []).length, 0);
  }

  // Cada conta (dono ou dependente) tem o próprio espaço local.
  // O identificador é o id do perfil: assim um dependente que entra
  // no mesmo aparelho não herda nada do dono (começa zerado).
  function cloudClearLocalAccount(workspaceId) {
    cloudApplying = true;
    try {
      laudos = [];
      recibos = [];
      orcamentos = [];
      clientes = [];
      agenda = [];
      finances = [];
      termos = [];
      currentTermoId = null;
      termo = emptyTermo();
      accountCreatedAt = "";
      company = { ...DEFAULT_COMPANY };
      signatureData = "";
      cloudPersistAllLocal();
      safeStorageSet(COMPANY_KEY, JSON.stringify(company));
      [DRAFT_KEY, DRAFT_PHOTOS_KEY, COUNTER_KEY, BUDGET_COUNTER_KEY, TERMO_COUNTER_KEY, ACCOUNT_CREATED_KEY, CEP_CACHE_KEY, CNPJ_CACHE_KEY, "glaudos.cloud.queue.v1", TEAM_CACHE_KEY].forEach((key) => {
        try { localStorage.removeItem(key); } catch { /* ignore */ }
      });
      try { idb.del(DRAFT_PHOTOS_KEY); idb.del(SIGNATURE_KEY); } catch { /* ignore */ }
      safeStorageSet(CLOUD_META_KEY, JSON.stringify({ __owner: workspaceId }));
      teamData = emptyTeamData();
      teamLastFetch = 0;
      teamRepairJobs = new Map();
      if (typeof applyCompany === "function") applyCompany();
      if (typeof bindTermoForm === "function" && body.classList.contains("view-termo")) bindTermoForm();
    } finally {
      cloudApplying = false;
    }
  }

  function cloudResetForOwner(profile, options = {}) {
    const workspaceId = profile.id;
    if (options && options.newAccount) {
      cloudClearLocalAccount(workspaceId);
      return true;
    }
    const meta = cloudMeta();
    const isOwner = profile.role === "owner";
    if (!meta.__owner) {
      if (isOwner) {
        // Primeiro login do dono: mantém os dados locais para importar.
        safeStorageSet(CLOUD_META_KEY, JSON.stringify({ ...meta, __owner: workspaceId }));
        return false;
      }
      cloudClearLocalAccount(workspaceId);
      return true;
    }
    if (meta.__owner === workspaceId) return false;
    cloudClearLocalAccount(workspaceId);
    return true;
  }

  async function cloudApplySettings(value) {
    if (!value || typeof value !== "object") return;
    if (value.company && typeof value.company === "object") {
      company = hydrateCompany(value.company);
      try { safeStorageSet(COMPANY_KEY, JSON.stringify(company)); } catch { /* ignore */ }
      applyCompany();
    }
    if (typeof value.signature === "string") {
      signatureData = value.signature;
      try {
        if (signatureData) await idb.set(SIGNATURE_KEY, signatureData);
        else await idb.del(SIGNATURE_KEY);
      } catch { /* ignore */ }
      renderSignatureUI();
      applySignatureToPaper();
      applySignatureToReceipt();
      applySignatureToBudget();
      applySignatureToTermo();
    }
  }

  function cloudUploadLocalPhotos() {
    const api = cloudApi();
    if (!api || !api.profile) return;
    const ids = laudos.map((item) => item.id);
    (async () => {
      for (const id of ids) {
        try {
          const bundle = await idb.get(`laudo:${id}`);
          if (bundle && Array.isArray(bundle.photos) && bundle.photos.some(Boolean)) {
            await api.pushPhotos(id, bundle);
          }
        } catch (err) {
          console.warn("cloud photos", err);
        }
      }
    })();
  }

  function cloudPushPhotos(id) {
    const api = cloudApi();
    if (!api || !api.profile || cloudApplying || !id) return;
    (async () => {
      try {
        const bundle = await idb.get(`laudo:${id}`);
        if (bundle) await api.pushPhotos(id, bundle);
      } catch (err) {
        console.warn("cloud photos", err);
      }
    })();
  }

  function cloudPullPhotos(id) {
    const api = cloudApi();
    if (!api || !api.profile) return Promise.resolve(null);
    return api.pullPhotos(id).catch(() => null);
  }

  function refreshUiAfterCloud() {
    if (typeof renderAll === "function") renderAll();
    if (typeof renderHome === "function") renderHome();
    if (typeof renderLaudos === "function") renderLaudos();
    if (typeof renderRecibos === "function") renderRecibos();
    if (typeof renderOrcamentos === "function") renderOrcamentos();
    if (typeof renderTermos === "function") renderTermos();
    if (typeof renderClientes === "function") renderClientes();
    if (typeof renderFinance === "function") renderFinance();
    if (typeof renderAgenda === "function") renderAgenda();
    if (typeof renderHomeAgenda === "function") renderHomeAgenda();
    if (typeof fillSavedClientSelect === "function") fillSavedClientSelect();
    if (typeof fillReceiptClientSelect === "function") fillReceiptClientSelect();
    if (typeof fillBudgetClientSelect === "function") fillBudgetClientSelect();
    if (typeof fillAgendaClientSelect === "function") fillAgendaClientSelect();
    if (typeof renderReceipt === "function") renderReceipt();
    if (typeof renderBudgetPreview === "function") renderBudgetPreview();
    if (typeof renderTermoPreview === "function") renderTermoPreview();
    if (typeof renderPaper === "function") renderPaper();
  }

  async function cloudImportLocalData(api) {
    const keys = [...CLOUD_COLLECTIONS, "settings"];
    if (typeof api.pushCollections === "function") {
      await api.pushCollections(keys.map((key) => ({ key, payload: cloudSnapshot(key) })));
    } else {
      for (const key of keys) await api.pushCollection(key, cloudSnapshot(key));
    }
    cloudUploadLocalPhotos();
  }

  /* ---------------- equipe: dados dos dependentes ---------------- */

  function stripTeamMeta(item) {
    const out = {};
    Object.keys(item || {}).forEach((key) => {
      if (!key.startsWith("__")) out[key] = item[key];
    });
    return out;
  }

  function teamPaymentText(st) {
    if (!st) return "";
    if (Array.isArray(st.paymentModes) && st.paymentModes.length) {
      return st.paymentModes
        .map((mode) => (mode === "Outro" ? (String(st.paymentCustom || "").trim() || "Outro") : String(mode || "").trim()))
        .filter(Boolean)
        .join(" · ");
    }
    if (st.paymentMode === "Outro") return String(st.paymentCustom || "").trim() || "Outro";
    return st.paymentMode || "";
  }

  function teamEditErrorToast(api, fallback) {
    const outdated = !!(api && api.schemaOutdated);
    if (outdated) {
      showToast("Não foi possível salvar no dependente. Atualize o banco no Supabase executando supabase/schema.sql novamente.", "error");
    } else {
      showToast(fallback || "Não foi possível salvar a alteração agora. Tente novamente.", "error");
    }
  }

  function renderTeamEditBars() {
    const map = [
      ["laudos", "teamEditBarLaudo", "teamEditBarLaudoText", "laudo"],
      ["recibos", "teamEditBarRecibo", "teamEditBarReciboText", "recibo"],
      ["orcamentos", "teamEditBarOrcamento", "teamEditBarOrcamentoText", "orçamento"]
    ];
    map.forEach(([kind, barId, textId, label]) => {
      const bar = document.getElementById(barId);
      if (!bar) return;
      const active = !!(teamEditing && teamEditing.kind === kind);
      bar.hidden = !active;
      const text = document.getElementById(textId);
      if (text && active) {
        text.textContent = `Editando ${label} de ${teamEditing.authorName || "dependente"}`;
      }
    });
  }

  function teamSnapshotCurrent(kind) {
    if (kind === "laudos") {
      return {
        state: JSON.parse(JSON.stringify(state)),
        photos: photos.slice(),
        photoLabels: photoLabels.slice(),
        currentLaudoId,
        draftDirty,
        draftStep,
        cityManualLaudo: !!cityManual.laudo
      };
    }
    if (kind === "recibos") {
      return {
        receipt: JSON.parse(JSON.stringify(receipt)),
        currentReciboId,
        cityManualRecibo: !!cityManual.recibo
      };
    }
    if (kind === "orcamentos") {
      return {
        budget: JSON.parse(JSON.stringify(budget)),
        currentBudgetId,
        cityManualOrcamento: !!cityManual.orcamento
      };
    }
    return null;
  }

  function restoreTeamEditPrev(ctx) {
    const prev = ctx && ctx.prev;
    if (!prev) return;
    if (ctx.kind === "laudos") {
      state = prev.state;
      photos = prev.photos;
      photoLabels = prev.photoLabels;
      currentLaudoId = prev.currentLaudoId || null;
      draftDirty = !!prev.draftDirty;
      cityManual.laudo = !!prev.cityManualLaudo;
      renderAll();
      setStep(Number.isFinite(prev.draftStep) ? prev.draftStep : 0);
      schedulePhotoSave();
    } else if (ctx.kind === "recibos") {
      receipt = prev.receipt;
      currentReciboId = prev.currentReciboId || null;
      cityManual.recibo = !!prev.cityManualRecibo;
      bindReceiptForm();
      renderReceipt();
    } else if (ctx.kind === "orcamentos") {
      budget = prev.budget;
      currentBudgetId = prev.currentBudgetId || null;
      cityManual.orcamento = !!prev.cityManualOrcamento;
      bindBudgetForm();
      renderBudgetPreview();
    }
  }

  function finishTeamEdit(ctx, tab) {
    const reopen = !!(ctx && ctx.reopenMember);
    teamEditing = null;
    renderTeamEditBars();
    restoreTeamEditPrev(ctx);
    if (reopen) {
      navigate((ctx && ctx.returnView) || "home");
      teamMemberOpenId = ctx.memberId || "";
      teamMemberOpenName = ctx.memberName || "";
      teamMemberTab = tab || "home";
      renderTeamMemberDialog();
      const dialog = $("#teamMemberDialog");
      if (dialog && teamMemberOpenId) {
        openDialog(dialog);
        setBodyModalOpenState();
      }
    } else {
      navigate((ctx && ctx.returnView) || "home");
    }
  }

  function cancelTeamEdit() {
    const ctx = teamEditing;
    if (!ctx) return;
    if (ctx.kind === "agenda") {
      resetAgendaForm();
      finishTeamEdit(ctx, "agenda");
      showToast("Edição cancelada.");
      return;
    }
    if (ctx.kind === "financeiro") {
      closeFinanceDialog();
      return;
    }
    if (ctx.kind === "clientes") {
      closeClientDialog();
      return;
    }
    if (ctx.kind === "laudos" || ctx.kind === "recibos" || ctx.kind === "orcamentos") {
      finishTeamEdit(ctx, ctx.kind);
      showToast("Edição cancelada.");
    }
  }

  async function saveTeamEditedItem(kind, rec, { silent = false, photos: photoBundle = null, photoLabels: photoLabelsArg = null, authorId: authorIdArg = "" } = {}) {
    const authorId = authorIdArg || (teamEditing && teamEditing.authorId) || rec.__authorId || "";
    const list = Array.isArray(teamData[kind]) ? teamData[kind] : [];
    const index = list.findIndex((item) => item && item.id === rec.id && item.__authorId === authorId);
    if (index === -1) {
      showToast("Registro não encontrado. Atualize a equipe.", "error");
      return false;
    }
    const api = cloudApi();
    if (!api || !api.profile) {
      showToast("Entre na sua conta para editar dados da equipe.", "error");
      return false;
    }
    if (!navigator.onLine) {
      showToast("Sem conexão para salvar alterações da equipe.", "error");
      return false;
    }
    const previous = list.slice();
    const existing = list[index];
    const updatedItem = {
      ...stripTeamMeta(rec),
      __team: true,
      __authorId: authorId,
      __authorName: existing.__authorName || "Dependente",
      __rowUpdatedAt: existing.__rowUpdatedAt || ""
    };
    const nextList = list.map((item, i) => (i === index ? updatedItem : item));
    teamData[kind] = nextList;
    try {
      const ok = await api.pushCollections([{ key: kind, payload: teamAuthorPayload(kind, authorId), authorId }]);
      if (!ok) {
        teamData[kind] = previous;
        teamEditErrorToast(api);
        return false;
      }
      const now = new Date().toISOString();
      nextList.forEach((item) => {
        if (item && item.__authorId === authorId) item.__rowUpdatedAt = now;
      });
      if (kind === "laudos" && photoBundle) {
        try {
          await api.pushPhotos(rec.id, { photos: photoBundle, photoLabels: photoLabelsArg || [] }, authorId);
        } catch (err) {
          console.warn("team photos", err);
        }
        if (api.schemaOutdated) {
          showToast("Laudo atualizado, mas as fotos não foram enviadas. Atualize o banco no Supabase.", "error");
        } else if (!silent) {
          showToast("Laudo atualizado.");
        }
      } else if (!silent) {
        const labels = {
          laudos: "Laudo atualizado.",
          recibos: "Recibo atualizado.",
          orcamentos: "Orçamento atualizado.",
          clientes: "Cliente atualizado.",
          agenda: "Compromisso atualizado.",
          financeiro: "Lançamento atualizado."
        };
        showToast(labels[kind] || "Item atualizado.");
      }
      teamLastFetch = Date.now();
      saveTeamCache();
      renderTeamViews();
      return true;
    } catch (err) {
      console.warn("team save", err);
      teamData[kind] = previous;
      teamEditErrorToast(api);
      return false;
    }
  }

  async function deleteTeamItem(kind, authorId, id) {
    if (!navigator.onLine) {
      showToast("Sem conexão para excluir dados da equipe.", "error");
      return false;
    }
    const api = cloudApi();
    if (!api || !api.profile) {
      showToast("Entre na sua conta para excluir dados da equipe.", "error");
      return false;
    }
    const list = Array.isArray(teamData[kind]) ? teamData[kind] : [];
    const previous = list.slice();
    const nextList = list.filter((item) => !(item && item.id === id && item.__authorId === authorId));
    if (nextList.length === previous.length) return false;
    teamData[kind] = nextList;
    try {
      const ok = await api.pushCollections([{ key: kind, payload: teamAuthorPayload(kind, authorId), authorId }]);
      if (!ok) {
        teamData[kind] = previous;
        teamEditErrorToast(api, "Não foi possível excluir agora. Tente novamente.");
        return false;
      }
      const now = new Date().toISOString();
      nextList.forEach((item) => {
        if (item && item.__authorId === authorId) item.__rowUpdatedAt = now;
      });
      if (kind === "laudos") {
        try {
          await api.pushPhotos(id, { photos: [null, null, null], photoLabels: ["", "", ""] }, authorId);
        } catch (err) {
          console.warn("team photos delete", err);
        }
      }
      teamLastFetch = Date.now();
      saveTeamCache();
      renderTeamViews();
      showToast("Item excluído.");
      return true;
    } catch (err) {
      console.warn("team delete", err);
      teamData[kind] = previous;
      teamEditErrorToast(api, "Não foi possível excluir agora. Tente novamente.");
      return false;
    }
  }

  function teamSignatureFor(authorId) {
    const entry = (teamData.settings || []).find((item) => item && item.__authorId === authorId);
    return entry && typeof entry.signature === "string" ? entry.signature : "";
  }

  async function editTeamLaudo(item, ctx) {
    const prev = teamSnapshotCurrent("laudos");
    const api = cloudApi();
    let bundle = null;
    if (api && api.profile && navigator.onLine) {
      try { bundle = await api.pullPhotos(item.id, ctx.authorId); } catch { bundle = null; }
    }
    state = normalizeLaudoState(JSON.parse(JSON.stringify(item.state || {})));
    if (!String(state.laudoNumber || "").trim()) state.laudoNumber = item.number || "";
    if (!String(state.laudoDate || "").trim()) state.laudoDate = item.date || todayISO();
    photos = bundle && Array.isArray(bundle.photos)
      ? [0, 1, 2].map((i) => bundle.photos[i] || null)
      : [null, null, null];
    photoLabels = bundle && Array.isArray(bundle.photoLabels) && bundle.photoLabels.length === 3
      ? bundle.photoLabels.slice()
      : (Array.isArray(item.photoLabels) && item.photoLabels.length === 3 ? item.photoLabels.slice() : [...DEFAULT_LABELS]);
    const photosLoaded = !!(bundle && Array.isArray(bundle.photos)) || !item.photoCount;
    currentLaudoId = item.id;
    cityManual.laudo = true;
    draftDirty = false;
    teamEditing = { ...ctx, kind: "laudos", id: item.id, prev, photosLoaded };
    renderTeamEditBars();
    if (body.classList.contains("preview-open")) closePreview();
    renderAll();
    setStep(0);
    navigate("novo");
    showToast("Editando laudo do dependente.");
  }

  function editTeamRecibo(item, ctx) {
    const prev = teamSnapshotCurrent("recibos");
    receipt = { ...emptyReceipt(), ...JSON.parse(JSON.stringify(item.state || {})) };
    if (!receipt.number) receipt.number = item.number || "";
    if (!receipt.date) receipt.date = item.date || todayISO();
    if (!receipt.payerName) receipt.payerName = item.payerName || "";
    if (!String(receipt.amount || "").trim() && item.amount) receipt.amount = formatBRL(item.amount) || "";
    ensureReceiptItems(receipt);
    receipt.payerAddress = normalizeCityText(receipt.payerAddress);
    receipt.city = normalizeCityText(receipt.city);
    currentReciboId = item.id;
    payerCollapsed = false;
    cityManual.recibo = true;
    teamEditing = { ...ctx, kind: "recibos", id: item.id, prev };
    renderTeamEditBars();
    if (body.classList.contains("preview-open")) closePreview();
    bindReceiptForm();
    renderReceipt();
    navigate("recibo");
    showToast("Editando recibo do dependente.");
  }

  function editTeamOrcamento(item, ctx) {
    const prev = teamSnapshotCurrent("orcamentos");
    budget = { ...emptyBudget(), ...JSON.parse(JSON.stringify(item.state || {})) };
    delete budget.paymentMode;
    if (!Array.isArray(budget.paymentModes)) budget.paymentModes = DEFAULT_BUDGET_PAYMENT_MODES.slice();
    normalizeBudgetPaymentState();
    if (!String(budget.number || "").trim()) budget.number = item.number || "";
    if (!String(budget.date || "").trim()) budget.date = item.date || todayISO();
    if (!Array.isArray(budget.items) || !budget.items.length) budget.items = [emptyBudgetItem()];
    budget.items = budget.items.map((entry) => ({ ...emptyBudgetItem(), ...entry }));
    currentBudgetId = item.id;
    cityManual.orcamento = true;
    teamEditing = { ...ctx, kind: "orcamentos", id: item.id, prev };
    renderTeamEditBars();
    if (body.classList.contains("preview-open")) closePreview();
    bindBudgetForm();
    renderBudgetPreview();
    navigate("orcamento");
    showToast("Editando orçamento do dependente.");
  }

  function beginTeamEdit(kind, authorId, id) {
    if (!navigator.onLine) {
      showToast("Sem conexão para editar dados da equipe.", "error");
      return;
    }
    const list = teamData[kind] || [];
    const item = list.find((entry) => entry && entry.id === id && entry.__authorId === authorId);
    if (!item) {
      showToast("Registro não encontrado. Atualize a equipe.", "error");
      return;
    }
    const reopenMember = !!teamMemberOpenId;
    const ctx = {
      authorId,
      authorName: item.__authorName || "Dependente",
      reopenMember,
      memberId: teamMemberOpenId,
      memberName: teamMemberOpenName,
      returnView: VIEWS.find((name) => body.classList.contains(`view-${name}`)) || "home"
    };
    closeTeamItem();
    if (teamMemberOpenId) closeTeamMember();
    if (kind === "laudos") return editTeamLaudo(item, ctx);
    if (kind === "recibos") return editTeamRecibo(item, ctx);
    if (kind === "orcamentos") return editTeamOrcamento(item, ctx);
    if (kind === "clientes") return openTeamClientEdit(item, { ...ctx, kind: "clientes", id: item.id });
    if (kind === "agenda") return openTeamAgendaEdit(item, ctx);
    if (kind === "financeiro") return openTeamFinanceDialog(item, ctx);
  }

  async function downloadTeamItemPdf(kind, item) {
    if (!item || !["laudos", "recibos", "orcamentos"].includes(kind)) return;
    if (!(await requirePdfLibraries())) return;
    const api = cloudApi();
    const authorId = item.__authorId || "";
    const prevState = state;
    const prevPhotos = photos.slice();
    const prevPhotoLabels = photoLabels.slice();
    const prevReceipt = receipt;
    const prevBudget = budget;
    const prevCompany = company;
    const prevSignature = signatureData;
    suppressPreparedInvalidate = true;
    setBusy(true);
    await nextFrame();
    try {
      company = teamSettingsFor(authorId);
      signatureData = teamSignatureFor(authorId);
      let paperEl = null;
      let exportOpts = null;
      if (kind === "laudos") {
        let bundle = null;
        if (api && api.profile && navigator.onLine) {
          try { bundle = await api.pullPhotos(item.id, authorId); } catch { bundle = null; }
        }
        state = normalizeLaudoState(JSON.parse(JSON.stringify(item.state || {})));
        if (!String(state.laudoNumber || "").trim()) state.laudoNumber = item.number || "";
        if (!String(state.laudoDate || "").trim()) state.laudoDate = item.date || todayISO();
        photos = bundle && Array.isArray(bundle.photos)
          ? [0, 1, 2].map((i) => bundle.photos[i] || null)
          : [null, null, null];
        photoLabels = bundle && Array.isArray(bundle.photoLabels) && bundle.photoLabels.length === 3
          ? bundle.photoLabels.slice()
          : (Array.isArray(item.photoLabels) && item.photoLabels.length === 3 ? item.photoLabels.slice() : [...DEFAULT_LABELS]);
        renderPaper();
        const filename = pdfFilename();
        paperEl = els.paper;
        exportOpts = {
          filename,
          title: state.laudoNumber.trim() ? `Laudo técnico ${state.laudoNumber.trim()}` : "Laudo técnico",
          subject: "Laudo técnico hidráulico",
          keywords: "laudo técnico, caça vazamentos, serviço hidráulico",
          fit: applyFit
        };
      } else if (kind === "recibos") {
        receipt = { ...emptyReceipt(), ...JSON.parse(JSON.stringify(item.state || {})) };
        if (!receipt.number) receipt.number = item.number || "";
        if (!receipt.date) receipt.date = item.date || todayISO();
        if (!receipt.payerName) receipt.payerName = item.payerName || "";
        if (!String(receipt.amount || "").trim() && item.amount) receipt.amount = formatBRL(item.amount) || "";
        ensureReceiptItems(receipt);
        receipt.payerAddress = normalizeCityText(receipt.payerAddress);
        receipt.city = normalizeCityText(receipt.city);
        renderReceipt();
        paperEl = els.receiptPaper;
        exportOpts = {
          filename: reciboPdfFilename(),
          title: receipt.number ? `Recibo ${receipt.number}` : "Recibo",
          subject: "Recibo de pagamento",
          keywords: "recibo, pagamento, caça vazamentos, serviço hidráulico",
          fit: applyReceiptFit
        };
      } else {
        budget = { ...emptyBudget(), ...JSON.parse(JSON.stringify(item.state || {})) };
        delete budget.paymentMode;
        if (!Array.isArray(budget.paymentModes)) budget.paymentModes = DEFAULT_BUDGET_PAYMENT_MODES.slice();
        normalizeBudgetPaymentState();
        if (!String(budget.number || "").trim()) budget.number = item.number || "";
        if (!Array.isArray(budget.items) || !budget.items.length) budget.items = [emptyBudgetItem()];
        budget.items = budget.items.map((entry) => ({ ...emptyBudgetItem(), ...entry }));
        renderBudgetPreview();
        paperEl = els.budgetPaper;
        exportOpts = {
          filename: orcamentoPdfFilename(),
          title: budget.number ? `Orçamento ${budget.number}` : "Orçamento",
          subject: "Orçamento de serviços hidráulicos",
          keywords: "orçamento, caça vazamentos, serviço hidráulico",
          fit: applyBudgetFit
        };
      }
      await nextFrame();
      const { overflowing, pdf, filename } = await exportPaper(paperEl, exportOpts);
      saveBlobFile(pdf.output("blob"), filename);
      if (overflowing) showToast("PDF baixado. Atenção: o conteúdo ficou longo e pode ter sido reduzido.", "error");
      else showToast("PDF baixado no aparelho.");
    } catch (err) {
      console.error(err);
      showToast("Não foi possível gerar o PDF. Tente novamente.", "error");
    } finally {
      state = prevState;
      photos = prevPhotos;
      photoLabels = prevPhotoLabels;
      receipt = prevReceipt;
      budget = prevBudget;
      company = prevCompany;
      signatureData = prevSignature;
      applyCompany();
      applySignatureToPaper();
      applySignatureToReceipt();
      applySignatureToBudget();
      renderPaper();
      renderReceipt();
      renderBudgetPreview();
      suppressPreparedInvalidate = false;
      setBusy(false);
      invalidatePreparedLaudo();
    }
  }

  const TEAM_KIND_LABEL = {
    laudos: "laudo",
    recibos: "recibo",
    orcamentos: "orçamento",
    clientes: "cliente",
    agenda: "compromisso",
    financeiro: "lançamento"
  };
  const TEAM_CACHE_KEY = "glaudos.cloud.team.v1";
  let teamData = emptyTeamData();
  let teamLastFetch = 0;
  let teamRefreshing = null;
  let teamDetailToken = 0;
  let teamRepairJobs = new Map();

  function emptyTeamData() {
    return { laudos: [], recibos: [], orcamentos: [], clientes: [], agenda: [], financeiro: [], settings: [] };
  }

  function teamStampValue(item) {
    const t = Date.parse(String((item && item.__rowUpdatedAt) || ""));
    return Number.isFinite(t) ? t : Infinity;
  }

  function teamItemOwner(copies) {
    if (!copies || !copies.length) return "";
    if (copies.length === 1) return copies[0].__authorId || "";
    const sorted = copies.slice().sort((a, b) => {
      const diff = teamStampValue(a) - teamStampValue(b);
      if (Number.isFinite(diff) && diff !== 0) return diff;
      return String(a.__authorId || "").localeCompare(String(b.__authorId || ""));
    });
    return sorted[0].__authorId || "";
  }

  function teamMarkRepair(kind, authorId) {
    if (!kind || !authorId) return;
    if (!teamRepairJobs.has(kind)) teamRepairJobs.set(kind, new Set());
    teamRepairJobs.get(kind).add(authorId);
  }

  // Cada linha de dependent guarda somente os itens daquele author.
  // Se o mesmo id aparecer em mais de um author (dados antigos duplicados),
  // o item fica com a linha mais antiga.
  function teamAuthorPayload(kind, authorId) {
    const all = Array.isArray(teamData[kind]) ? teamData[kind] : [];
    const byId = new Map();
    all.forEach((item) => {
      if (!item || !item.id) return;
      if (!byId.has(item.id)) byId.set(item.id, []);
      byId.get(item.id).push(item);
    });
    return all
      .filter((item) => item && item.id && item.__authorId === authorId
        && teamItemOwner(byId.get(item.id) || [item]) === authorId)
      .map(stripTeamMeta);
  }

  async function flushTeamRepairs(api) {
    if (!api || typeof api.pushCollections !== "function" || !teamRepairJobs.size) return;
    const jobs = Array.from(teamRepairJobs.entries());
    teamRepairJobs = new Map();
    const entries = [];
    jobs.forEach(([kind, authors]) => {
      authors.forEach((authorId) => {
        entries.push({ key: kind, payload: teamAuthorPayload(kind, authorId), authorId });
      });
    });
    if (!entries.length) return;
    try {
      const ok = await api.pushCollections(entries);
      if (!ok) return;
      const now = new Date().toISOString();
      entries.forEach(({ key, authorId }) => {
        (teamData[key] || []).forEach((item) => {
          if (item && item.__authorId === authorId) item.__rowUpdatedAt = now;
        });
      });
      teamLastFetch = Date.now();
      saveTeamCache();
    } catch (err) {
      console.warn("team repair", err);
    }
  }

  function teamHasAny() {
    return CLOUD_COLLECTIONS.some((key) => Array.isArray(teamData[key]) && teamData[key].length > 0);
  }

  function saveTeamCache(workspaceId) {
    const api = cloudApi();
    const id = workspaceId || (api && api.profile ? api.profile.id : "");
    if (!id) return;
    try {
      safeStorageSet(TEAM_CACHE_KEY, JSON.stringify({ workspace: id, at: new Date().toISOString(), data: teamData }));
    } catch { /* ignore */ }
  }

  function loadTeamCache(workspaceId) {
    const api = cloudApi();
    const id = workspaceId || (api && api.profile ? api.profile.id : "");
    if (!id) return false;
    try {
      const saved = JSON.parse(safeStorageGet(TEAM_CACHE_KEY) || "null");
      if (!saved || saved.workspace !== id || !saved.data || typeof saved.data !== "object") return false;
      const data = emptyTeamData();
      CLOUD_COLLECTIONS.forEach((key) => {
        if (Array.isArray(saved.data[key])) data[key] = saved.data[key];
      });
      if (Array.isArray(saved.data.settings)) data.settings = saved.data.settings;
      teamData = data;
      return true;
    } catch { return false; }
  }

  function teamInitial(name) {
    return String(name || "?").trim().slice(0, 1).toUpperCase() || "?";
  }

  function teamAuthorPill(item) {
    return `<span class="pill-soft team-pill">Por: ${esc(item.__authorName || "Equipe")}</span>`;
  }

  function teamMatches(item, query, fields) {
    if (!query) return true;
    return norm(fields.map((field) => item[field] || "").join(" ")).includes(query);
  }

  function cloudApplyTeamRows(rows) {
    const data = emptyTeamData();
    teamRepairJobs = new Map();
    (rows || []).forEach((row) => {
      const key = row && row.key;
      const authorId = row.authorId || "";
      const authorName = row.authorName || "Dependente";
      if (key === "settings") {
        if (!row.data || typeof row.data !== "object" || Array.isArray(row.data)) return;
        data.settings.push({
          __authorId: authorId,
          __authorName: authorName,
          company: row.data.company && typeof row.data.company === "object" ? row.data.company : null,
          signature: typeof row.data.signature === "string" ? row.data.signature : "",
          updatedAt: row.updatedAt || ""
        });
        return;
      }
      if (!CLOUD_COLLECTIONS.includes(key) || !Array.isArray(row.data)) return;
      let items = row.data.filter((item) => item && item.id);
      if (key === "agenda") {
        items = items.filter((item) => item.date && item.time);
      } else if (key === "financeiro") {
        items = items.map((item) => {
          const category = financeCategoryName(item.category);
          return category === item.category ? item : { ...item, category };
        });
        items.sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
      } else {
        items = cloudSortByUpdated(items);
      }
      items.forEach((item) => {
        item.__team = true;
        item.__authorId = authorId;
        item.__authorName = authorName;
        item.__rowUpdatedAt = row.updatedAt || "";
        data[key].push(item);
      });
    });
    // Remove copias que ficaram em outra linha por causa do bug antigo de
    // sincronizacao da equipe (o payload levava itens de todos os autores).
    CLOUD_COLLECTIONS.forEach((key) => {
      const list = data[key];
      if (!Array.isArray(list) || list.length < 2) return;
      const byId = new Map();
      list.forEach((item) => {
        if (!byId.has(item.id)) byId.set(item.id, []);
        byId.get(item.id).push(item);
      });
      let changed = false;
      const kept = list.filter((item) => {
        const copies = byId.get(item.id) || [item];
        if (copies.length <= 1) return true;
        const owner = teamItemOwner(copies);
        if (owner === item.__authorId) return true;
        teamMarkRepair(key, item.__authorId);
        changed = true;
        return false;
      });
      if (changed) data[key] = kept;
    });
    return data;
  }

  function cloudRefreshTeamData(force = false) {
    const api = cloudApi();
    if (!api || !api.profile) return Promise.resolve(false);
    if (!navigator.onLine) return Promise.resolve(false);
    if (teamRefreshing) return teamRefreshing;
    if (!force && Date.now() - teamLastFetch < 15000) return Promise.resolve(false);
    teamRefreshing = (async () => {
      try {
        const rows = await api.pullTeamCollections([...CLOUD_COLLECTIONS, "settings"]);
        if (rows === null || rows === undefined) return false;
        teamData = cloudApplyTeamRows(rows);
        teamLastFetch = Date.now();
        saveTeamCache();
        await flushTeamRepairs(api);
        return true;
      } catch (err) {
        console.warn("cloud team data", err);
        return false;
      } finally {
        teamRefreshing = null;
      }
    })();
    return teamRefreshing.then((ok) => {
      if (ok) renderTeamViews();
      return ok;
    });
  }

  function renderTeamViews() {
    if (typeof renderHome === "function") renderHome();
    if (typeof renderLaudos === "function") renderLaudos();
    if (typeof renderRecibos === "function") renderRecibos();
    if (typeof renderOrcamentos === "function") renderOrcamentos();
    if (typeof renderClientes === "function") renderClientes();
    if (typeof renderAgenda === "function") renderAgenda();
    if (typeof renderFinance === "function") renderFinance();
    renderTeamMemberDialog();
  }

  async function cloudSignedIn(profile, options = {}) {
    const api = cloudApi();
    if (!api || !profile) return;
    const createdFromProfile = profile && profile.created_at ? String(profile.created_at) : "";
    const isNewAccount = !!(options && options.newAccount);
    cloudApplying = true;
    let imported = false;
    let changed = false;
    let teamPromise = Promise.resolve(false);
    try {
      const workspaceChanged = cloudResetForOwner(profile, options);
      cloudApplying = true;
      if (workspaceChanged) changed = true;
      accountCreatedAt = createdFromProfile || (isNewAccount ? "" : (safeStorageGet(ACCOUNT_CREATED_KEY) || ""));
      if (createdFromProfile) safeStorageSet(ACCOUNT_CREATED_KEY, createdFromProfile);
      if (isNewAccount) {
        company = companyFromCloud(options.company, profile);
        signatureData = "";
        try { safeStorageSet(COMPANY_KEY, JSON.stringify(company)); } catch { /* ignore */ }
        applyCompany();
        changed = true;
      }

      if (navigator.onLine) {
        // A equipe é buscada em paralelo com os dados do próprio usuário.
        teamPromise = cloudRefreshTeamData(true);
        const allKeys = [...CLOUD_COLLECTIONS, "settings"];
        let remote = null;
        try {
          if (typeof api.pullCollections === "function") remote = await api.pullCollections(allKeys);
        } catch (err) {
          remote = null;
        }
        if (!remote) {
          remote = {};
          await Promise.all(allKeys.map(async (key) => {
            try { remote[key] = await api.pullCollection(key); } catch (err) { remote[key] = null; }
          }));
        }
        const remoteHasAny = allKeys.some((key) => remote[key]);
        const pushBatch = [];
        const flushPushBatch = async () => {
          if (!pushBatch.length) return;
          if (typeof api.pushCollections === "function") {
            await api.pushCollections(pushBatch.splice(0));
          } else {
            for (const entry of pushBatch.splice(0)) await api.pushCollection(entry.key, entry.payload);
          }
        };

        if (!remoteHasAny) {
          if (cloudLocalCount() > 0) {
            await cloudImportLocalData(api);
            imported = true;
          }
        } else if (!isNewAccount) {
          const meta = cloudMeta();
          const pending = new Set(Array.isArray(meta.__pending) ? meta.__pending : []);
          for (const key of CLOUD_COLLECTIONS) {
            if (pending.has(key)) {
              pushBatch.push({ key, payload: cloudSnapshot(key) });
              continue;
            }
            const row = remote[key];
            if (!row) continue;
            if (meta[key] && meta[key] === row.updatedAt) continue;
            cloudApplyCollection(key, row.data);
            cloudSetMeta(key, row.updatedAt);
            changed = true;
          }
          if (pending.has("settings")) {
            pushBatch.push({ key: "settings", payload: cloudSnapshot("settings") });
          } else if (remote.settings && meta.settings !== remote.settings.updatedAt) {
            await cloudApplySettings(remote.settings.data);
            cloudSetMeta("settings", remote.settings.updatedAt);
            changed = true;
          }

          for (const key of allKeys) {
            if (remote[key]) continue;
            const snapshot = cloudSnapshot(key);
            const hasData = key === "settings"
              ? (Boolean(signatureData) || JSON.stringify(company) !== JSON.stringify(DEFAULT_COMPANY))
              : Array.isArray(snapshot) && snapshot.length > 0;
            if (hasData) pushBatch.push({ key, payload: snapshot });
          }
          await flushPushBatch();
          cloudUploadLocalPhotos();
        }
        if (isNewAccount) {
          try {
            if (typeof api.pushCollections === "function") {
              await api.pushCollections([{ key: "settings", payload: cloudSnapshot("settings") }]);
            } else if (typeof api.pushCollection === "function") {
              await api.pushCollection("settings", cloudSnapshot("settings"));
            }
          } catch (err) {
            console.warn("cloud new account settings", err);
          }
        }
      }
    } catch (err) {
      console.warn("cloud sync", err);
    } finally {
      cloudApplying = false;
    }
    if (changed) cloudPersistAllLocal();
    if (navigator.onLine) await teamPromise;
    else if (loadTeamCache(profile.id)) renderTeamViews();
    if (changed) refreshUiAfterCloud();
    if (isNewAccount) markTutorialPending(profile);
    if (tutorialStateFor(profile) === "pending") {
      setTimeout(() => {
        if (!tutorialActive && tutorialStateFor(profile) === "pending" && !body.classList.contains("auth-locked")) {
          startOnboardingTutorial({ profile });
        }
      }, 650);
    }
    if (imported) {
      showToast("Dados deste aparelho enviados para a nuvem.");
    }
    if (api.schemaOutdated) {
      showToast("Atualize o banco no Supabase executando supabase/schema.sql novamente.", "error");
    }
  }

  /* ---------------- equipe: exibição somente leitura ---------------- */

  const TEAM_PANEL_NOTE = "Criados pelos dependentes, separados por pessoa. Toque para abrir, editar, baixar ou excluir.";

  function teamPanelHeadHTML(title, icon, note) {
    return `
      <div class="team-panel-head">
        <div class="team-panel-title-row">
          <span class="team-panel-icon"><svg class="icon"><use href="#${icon}"/></svg></span>
          <div>
            <h3 class="team-panel-title">${esc(title)}</h3>
            <p class="team-panel-note">${esc(note || TEAM_PANEL_NOTE)}</p>
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-team-refresh><svg class="icon"><use href="#i-refresh"/></svg><span>Atualizar</span></button>
      </div>`;
  }

  function teamCountText(count, one, many) {
    return `${count} ${count === 1 ? one : many}`;
  }

  function teamPanelHTML({ kind, title, icon, items, cardFn, note }) {
    if (!items || !items.length) return "";
    const groups = new Map();
    items.forEach((item) => {
      const id = item.__authorId || "?";
      let group = groups.get(id);
      if (!group) {
        group = { id, name: item.__authorName || "Dependente", items: [] };
        groups.set(id, group);
      }
      group.items.push(item);
    });
    const kindLabel = TEAM_KIND_LABEL[kind] || "item";
    const groupsHtml = [...groups.values()]
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .map((group) => {
        const count = group.items.length;
        return `
          <div class="team-group">
            <div class="team-group-head">
              <span class="team-group-avatar">${esc(teamInitial(group.name))}</span>
              <strong class="team-group-name">${esc(group.name)}</strong>
              <span class="team-group-meta">${count} ${esc(kindLabel)}${count === 1 ? "" : "s"}</span>
            </div>
            <div class="record-grid team-grid">${group.items.map(cardFn).join("")}</div>
          </div>`;
      }).join("");
    return `${teamPanelHeadHTML(title, icon, note)}<div class="team-groups">${groupsHtml}</div>`;
  }

  function teamLaudoCardHTML(rec) {
    const number = rec.number ? `Nº ${rec.number}` : "Laudo";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    const thumb = rec.thumb
      ? `<img src="${esc(rec.thumb)}" alt="" loading="lazy" />`
      : `<svg class="icon"><use href="#i-file"/></svg>`;
    const photosLabel = rec.photoCount ? `${rec.photoCount} foto${rec.photoCount > 1 ? "s" : ""}` : "Sem fotos";
    return `
      <article class="record-card laudo-card is-team">
        <button type="button" class="record-main team-card-main" data-team-view="laudos" data-team-id="${esc(rec.id)}" data-team-author="${esc(rec.__authorId || "")}">
          <span class="record-thumb">${thumb}</span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.clientName || "Cliente não informado")}</strong>
            <span class="record-sub">${esc(rec.serviceTitle || "Serviço")}</span>
            <span class="record-foot"><span class="pill-soft">${esc(photosLabel)}</span>${teamAuthorPill(rec)}<span class="record-link">Ver <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
      </article>`;
  }

  function teamReciboCardHTML(rec) {
    const number = rec.number ? `Nº ${rec.number}` : "Recibo";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    const amount = rec.amountText || formatBRL(rec.amount) || "—";
    return `
      <article class="record-card recibo-card is-team">
        <button type="button" class="record-main team-card-main" data-team-view="recibos" data-team-id="${esc(rec.id)}" data-team-author="${esc(rec.__authorId || "")}">
          <span class="record-thumb recibo-thumb"><svg class="icon"><use href="#i-receipt"/></svg></span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.payerName || "Pagador não informado")}</strong>
            <span class="record-sub">${esc(rec.serviceTitle || "Serviço")}</span>
            <span class="record-foot"><span class="pill-soft pill-amount">${esc(amount)}</span>${teamAuthorPill(rec)}<span class="record-link">Ver <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
      </article>`;
  }

  function teamBudgetCardHTML(rec) {
    const number = rec.number ? `Nº ${rec.number}` : "Orçamento";
    const date = formatDateBR(rec.date) || formatDateBR((rec.updatedAt || "").slice(0, 10));
    const amount = rec.totalText || formatBRL(rec.total) || "—";
    return `
      <article class="record-card budget-card is-team">
        <button type="button" class="record-main team-card-main" data-team-view="orcamentos" data-team-id="${esc(rec.id)}" data-team-author="${esc(rec.__authorId || "")}">
          <span class="record-thumb budget-thumb"><svg class="icon"><use href="#i-tag"/></svg></span>
          <span class="record-body">
            <span class="record-top"><span class="record-number">${esc(number)}</span><span class="record-date">${esc(date)}</span></span>
            <strong class="record-title">${esc(rec.clientName || "Cliente não informado")}</strong>
            <span class="record-sub">${esc(rec.serviceSummary || "Serviço")}</span>
            <span class="record-foot"><span class="pill-soft pill-budget">${esc(amount)}</span>${teamAuthorPill(rec)}<span class="record-link">Ver <svg class="icon"><use href="#i-arrow-right"/></svg></span></span>
          </span>
        </button>
      </article>`;
  }

  function teamClientLaudoCount(client) {
    const nameKey = norm(client.name);
    return teamData.laudos.filter((rec) => (
      rec.__authorId === client.__authorId && norm(rec.clientName || (rec.state && rec.state.clientName)) === nameKey
    )).length;
  }

  function teamClienteCardHTML(client) {
    const initials = String(client.name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
    const count = teamClientLaudoCount(client);
    const meta = [client.phone, client.city].filter(Boolean).join(" · ");
    return `
      <article class="record-card client-card is-team">
        <button type="button" class="client-main team-card-main" data-team-view="clientes" data-team-id="${esc(client.id)}" data-team-author="${esc(client.__authorId || "")}">
          <span class="client-avatar">${esc(initials || "?")}</span>
          <span class="record-body">
            <strong class="record-title">${esc(client.name)}</strong>
            <span class="record-sub">${esc(meta || "Sem telefone ou cidade")}</span>
            <span class="record-foot"><span class="pill-soft">${esc(teamCountText(count, "laudo", "laudos"))}</span>${teamAuthorPill(client)}</span>
          </span>
        </button>
      </article>`;
  }

  function teamAgendaCardHTML(item) {
    const past = agendaIsPast(item);
    const status = agendaStatusInfo(item);
    const waze = agendaWazeUrl(item);
    const maps = agendaMapsUrl(item);
    const whats = agendaWhatsAppUrl(item);
    const meta = [item.service, item.phone].filter(Boolean).join(" · ");
    const weekday = formatWeekdayBR(item.date);
    const weekdayShort = formatWeekdayLabelBR(item.date);
    return `
      <article class="agenda-card is-team${past ? " is-past" : ""}">
        <div class="agenda-time-block">
          <strong>${esc(item.time || "-")}</strong>
          <span>${esc(formatDateBR(item.date) || "")}</span>
          ${weekdayShort ? `<span class="agenda-weekday${weekdayShort.length > 5 ? " is-long" : ""}" title="${esc(weekday)}">${esc(weekdayShort)}</span>` : ""}
        </div>
        <div class="agenda-card-body team-agenda-body">
          <span class="agenda-card-kicker">
            <span class="agenda-status ${status.className}">${esc(status.label)}</span>
            ${item.duration ? `<span class="agenda-card-duration">${Number(item.duration)} min</span>` : ""}
          </span>
          <strong class="agenda-card-name">${esc(item.name || "Cliente")}</strong>
          ${meta ? `<span class="agenda-card-meta">${esc(meta)}</span>` : ""}
          ${item.address ? `<span class="agenda-card-address"><svg class="icon"><use href="#i-map"/></svg>${esc(item.address)}</span>` : ""}
          <span class="team-agenda-by">${teamAuthorPill(item)}</span>
        </div>
        <div class="agenda-card-actions">
          <button type="button" class="agenda-action" data-team-view="agenda" data-team-id="${esc(item.id)}" data-team-author="${esc(item.__authorId || "")}"><svg class="icon"><use href="#i-list"/></svg><span>Detalhes</span></button>
          ${waze ? `<a class="agenda-action primary" href="${esc(waze)}" target="_blank" rel="noopener"><svg class="icon"><use href="#i-navigation"/></svg><span>Waze</span></a>` : ""}
          ${maps ? `<a class="agenda-action" href="${esc(maps)}" target="_blank" rel="noopener" title="Abrir no Google Maps (alternativa)"><svg class="icon"><use href="#i-map"/></svg><span>Maps</span></a>` : ""}
          ${whats ? `<a class="agenda-action whats" href="${esc(whats)}"><svg class="icon"><use href="#i-whatsapp"/></svg><span>WhatsApp</span></a>` : ""}
        </div>
      </article>`;
  }

  function teamFinanceItemHTML(item) {
    const isIncome = item.type === "income";
    const amount = formatBRL(item.amount) || "R$ 0,00";
    return `
      <article class="finance-item ${isIncome ? "income" : "expense"}">
        <span class="finance-item-icon"><svg class="icon"><use href="#i-trend-${isIncome ? "up" : "down"}"/></svg></span>
        <button type="button" class="finance-item-body" data-team-view="financeiro" data-team-id="${esc(item.id)}" data-team-author="${esc(item.__authorId || "")}">
          <span class="finance-item-top">
            <span class="finance-item-cat">${esc(financeCategoryOf(item))}</span>
            <span class="finance-item-date">${esc(formatDateShort(item.date))}</span>
          </span>
          <strong class="finance-item-desc">${esc(item.description || financeCategoryOf(item) || "Lançamento")}</strong>
          ${financeNoteHTML(item.note)}
          <span class="team-finance-by">${teamAuthorPill(item)}</span>
        </button>
        <span class="finance-item-amount">${isIncome ? "+" : "−"} ${esc(amount)}</span>
      </article>`;
  }

  function renderLaudosTeam(query) {
    const box = $("#laudosTeam");
    if (!box) return;
    const items = teamData.laudos.filter((rec) => teamMatches(rec, query, ["number", "clientName", "serviceTitle", "clientCity", "__authorName"]));
    const html = teamPanelHTML({
      kind: "laudos",
      title: "Laudos da equipe",
      icon: "i-file",
      items,
      cardFn: teamLaudoCardHTML,
      note: "Laudos criados pelos dependentes, separados por pessoa. Toque para ver, editar, baixar ou excluir."
    });
    box.hidden = !html;
    box.innerHTML = html;
  }

  function renderRecibosTeam(query) {
    const box = $("#recibosTeam");
    if (!box) return;
    const items = teamData.recibos.filter((rec) => teamMatches(rec, query, ["number", "payerName", "serviceTitle", "amountText", "__authorName"]));
    const html = teamPanelHTML({
      kind: "recibos",
      title: "Recibos da equipe",
      icon: "i-receipt",
      items,
      cardFn: teamReciboCardHTML,
      note: "Recibos criados pelos dependentes, separados por pessoa. Toque para ver, editar, baixar ou excluir."
    });
    box.hidden = !html;
    box.innerHTML = html;
  }

  function renderOrcamentosTeam(query) {
    const box = $("#orcamentosTeam");
    if (!box) return;
    const items = teamData.orcamentos.filter((rec) => teamMatches(rec, query, ["number", "clientName", "serviceSummary", "totalText", "__authorName"]));
    const html = teamPanelHTML({
      kind: "orcamentos",
      title: "Orçamentos da equipe",
      icon: "i-tag",
      items,
      cardFn: teamBudgetCardHTML,
      note: "Orçamentos criados pelos dependentes, separados por pessoa. Toque para ver, editar, baixar ou excluir."
    });
    box.hidden = !html;
    box.innerHTML = html;
  }

  function renderClientesTeam(query) {
    const box = $("#clientesTeam");
    if (!box) return;
    const items = teamData.clientes.filter((client) => teamMatches(client, query, ["name", "phone", "city", "email", "__authorName"]));
    const html = teamPanelHTML({
      kind: "clientes",
      title: "Clientes da equipe",
      icon: "i-users",
      items,
      cardFn: teamClienteCardHTML,
      note: "Clientes salvos pelos dependentes, separados por pessoa. Toque para ver, editar ou excluir."
    });
    box.hidden = !html;
    box.innerHTML = html;
  }

  function renderAgendaTeam() {
    const box = $("#agendaTeam");
    if (!box) return;
    const items = teamData.agenda.slice().sort((a, b) => {
      const aPast = agendaIsPast(a);
      const bPast = agendaIsPast(b);
      if (aPast !== bPast) return aPast ? 1 : -1;
      const diff = (agendaDateTime(a) || 0) - (agendaDateTime(b) || 0);
      return aPast ? -diff : diff;
    });
    const html = teamPanelHTML({
      kind: "agenda",
      title: "Agenda da equipe",
      icon: "i-calendar",
      items,
      cardFn: teamAgendaCardHTML,
      note: "Compromissos criados pelos dependentes, separados por pessoa. Toque em Detalhes para ver, editar ou excluir."
    });
    box.hidden = !html;
    box.innerHTML = html;
  }

  function renderFinanceTeam() {
    const box = $("#financeTeam");
    if (!box) return;
    const monthKey = financeCurrentMonthKey();
    const entries = teamData.financeiro
      .filter((item) => financeMonthKey(item.date) === monthKey)
      .sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
    if (!entries.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const groups = new Map();
    entries.forEach((item) => {
      const id = item.__authorId || "?";
      let group = groups.get(id);
      if (!group) {
        group = { id, name: item.__authorName || "Dependente", items: [] };
        groups.set(id, group);
      }
      group.items.push(item);
    });
    const money = (value) => esc(formatBRL(value) || "R$ 0,00");
    const teamTotals = financeTotals(entries);
    const ownTotals = financeTotals(financeMonthEntries());
    const allTotals = {
      income: ownTotals.income + teamTotals.income,
      expense: ownTotals.expense + teamTotals.expense,
      net: ownTotals.net + teamTotals.net
    };
    const groupsHtml = [...groups.values()]
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .map((group) => {
        const totals = financeTotals(group.items);
        const count = group.items.length;
        return `
          <div class="team-group">
            <div class="team-group-head">
              <span class="team-group-avatar">${esc(teamInitial(group.name))}</span>
              <strong class="team-group-name">${esc(group.name)}</strong>
              <span class="team-group-meta">
                <span>${count} lançamento${count === 1 ? "" : "s"}</span>
                <span class="team-money is-income">Entradas ${money(totals.income)}</span>
                <span class="team-money is-expense">Gastos ${money(totals.expense)}</span>
                <span class="team-money ${totals.net < 0 ? "is-expense" : "is-income"}">${totals.net < 0 ? "Prejuízo" : "Lucro"} ${money(totals.net)}</span>
              </span>
            </div>
            <div class="finance-list team-finance-list">${group.items.map(teamFinanceItemHTML).join("")}</div>
          </div>`;
      }).join("");
    const summaryHtml = `
      <div class="team-finance-summary">
        <div class="team-finance-summary-head">
          <strong>Soma de todos</strong>
          <span>Você + dependentes em ${esc(financeMonthLabel(monthKey))}</span>
        </div>
        <div class="team-finance-summary-grid">
          <div class="team-finance-kpi is-income">
            <span>Entradas</span>
            <strong>${money(allTotals.income)}</strong>
            <small>Você ${money(ownTotals.income)} · Equipe ${money(teamTotals.income)}</small>
          </div>
          <div class="team-finance-kpi is-expense">
            <span>Gastos</span>
            <strong>${money(allTotals.expense)}</strong>
            <small>Você ${money(ownTotals.expense)} · Equipe ${money(teamTotals.expense)}</small>
          </div>
          <div class="team-finance-kpi ${allTotals.net < 0 ? "is-expense" : "is-total"}">
            <span>${allTotals.net < 0 ? "Prejuízo" : "Lucro"} do mês</span>
            <strong>${money(allTotals.net)}</strong>
            <small>Você ${money(ownTotals.net)} · Equipe ${money(teamTotals.net)}</small>
          </div>
        </div>
        <p class="team-finance-summary-note">Os seus valores continuam nos cartões acima. Cada dependente aparece separado abaixo, com o próprio resultado.</p>
      </div>`;
    box.innerHTML = `${teamPanelHeadHTML("Financeiro da equipe", "i-wallet", `Seus números e os dos dependentes em ${financeMonthLabel(monthKey)}, separados por pessoa. Toque em um lançamento para ver, editar ou excluir.`)}${summaryHtml}<div class="team-groups">${groupsHtml}</div>`;
    box.hidden = false;
  }

  function renderHomeTeam() {
    const box = $("#homeTeam");
    if (!box) return;
    const monthKey = financeCurrentMonthKey();
    const authors = new Map();
    const api = cloudApi();
    const me = api && api.profile ? api.profile.id : "";
    const members = api && Array.isArray(api.members) ? api.members : [];
    members.forEach((member) => {
      if (!member || !member.id || member.id === me || member.role === "owner") return;
      authors.set(member.id, {
        id: member.id,
        name: member.name || member.email || "Dependente",
        counts: { laudos: 0, recibos: 0, orcamentos: 0, clientes: 0, agenda: 0 },
        ready: []
      });
    });
    CLOUD_COLLECTIONS.forEach((key) => {
      teamData[key].forEach((item) => {
        const id = item.__authorId || "?";
        let author = authors.get(id);
        if (!author) {
          author = {
            id,
            name: item.__authorName || "Dependente",
            counts: { laudos: 0, recibos: 0, orcamentos: 0, clientes: 0, agenda: 0 },
            ready: []
          };
          authors.set(id, author);
        }
        if (key === "financeiro") {
          if (financeMonthKey(item.date) === monthKey) author.ready.push(item);
        } else if (Object.prototype.hasOwnProperty.call(author.counts, key)) {
          author.counts[key] += 1;
        }
      });
    });
    if (!authors.size) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const rows = [...authors.values()]
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .map((author) => {
        const totals = financeTotals(author.ready);
        const bits = [];
        if (author.counts.laudos) bits.push(teamCountText(author.counts.laudos, "laudo", "laudos"));
        if (author.counts.recibos) bits.push(teamCountText(author.counts.recibos, "recibo", "recibos"));
        if (author.counts.orcamentos) bits.push(teamCountText(author.counts.orcamentos, "orçamento", "orçamentos"));
        if (author.counts.clientes) bits.push(teamCountText(author.counts.clientes, "cliente", "clientes"));
        if (author.counts.agenda) bits.push(teamCountText(author.counts.agenda, "compromisso", "compromissos"));
        if (author.ready.length) bits.push(`Mês: entradas ${formatBRL(totals.income) || "R$ 0,00"} · gastos ${formatBRL(totals.expense) || "R$ 0,00"}`);
        return `
          <button type="button" class="team-home-member" data-team-member-open="${esc(author.id)}" aria-label="Abrir o sistema de ${esc(author.name)}">
            <span class="team-group-avatar">${esc(teamInitial(author.name))}</span>
            <span class="team-home-member-id">
              <strong>${esc(author.name)}</strong>
              <span>${esc(bits.length ? bits.join(" · ") : "Sem movimentos ainda")}</span>
            </span>
            <span class="team-home-member-go"><svg class="icon"><use href="#i-arrow-right"/></svg></span>
          </button>`;
      }).join("");
    box.innerHTML = `
      <header class="block-head">
        <span class="block-icon tone-ink"><svg class="icon"><use href="#i-users"/></svg></span>
        <div class="block-title">
          <h2>Equipe</h2>
          <p>Toque em um dependente para abrir o sistema dele com os próprios dados</p>
        </div>
        <button type="button" class="btn-icon" data-team-refresh aria-label="Atualizar dados da equipe" title="Atualizar equipe"><svg class="icon"><use href="#i-refresh"/></svg></button>
      </header>
      <div class="team-home-list">${rows}</div>`;
    box.hidden = false;
  }

  function teamDetailRow(label, value) {
    const text = String(value == null ? "" : value).trim();
    if (!text) return "";
    return `<div class="team-detail-row"><span>${esc(label)}</span><strong>${esc(text)}</strong></div>`;
  }

  function closeTeamItem() {
    const dialog = $("#teamItemDialog");
    if (dialog && dialog.open) dialog.close();
    teamItemContext = null;
    teamDetailToken++;
    setBodyModalOpenState();
  }

  function teamItemButtons(kind) {
    const editable = !!TEAM_KIND_LABEL[kind] || ["laudos", "recibos", "orcamentos", "clientes", "agenda", "financeiro"].includes(kind);
    const downloadable = ["laudos", "recibos", "orcamentos"].includes(kind);
    const edit = $("#teamItemEdit");
    const del = $("#teamItemDelete");
    const download = $("#teamItemDownload");
    if (edit) edit.hidden = !editable;
    if (del) del.hidden = !editable;
    if (download) download.hidden = !downloadable;
  }

  function openTeamItem(kind, authorId, id) {
    const list = teamData[kind];
    if (!Array.isArray(list)) return;
    const item = list.find((entry) => entry.id === id && (!authorId || entry.__authorId === authorId));
    if (!item) {
      showToast("Registro não encontrado. Atualize a equipe.", "error");
      return;
    }
    const dialog = $("#teamItemDialog");
    if (!dialog) return;
    teamItemContext = { kind, authorId: item.__authorId || authorId || "", id: item.id };
    let icon = "i-file";
    let title = "Detalhes";
    let bodyHtml = "";
    const authorText = item.__authorName || "Dependente";
    const dateText = item.date ? formatDateBR(item.date) : "";

    if (kind === "laudos") {
      const st = normalizeLaudoState(item.state || {});
      const address = normalizeCityText([st.clientAddress, st.clientNumber, st.clientNeighborhood, st.clientCity].filter(Boolean).join(", "));
      const payment = teamPaymentText(st);
      const titles = (Array.isArray(st.services) ? st.services : [])
        .map((entry) => String((entry && entry.title) || "").trim())
        .filter(Boolean);
      const servicesHtml = titles
        .map((serviceTitle) => `<div class="team-detail-item team-detail-service">
          <span><strong>${esc(serviceTitle)}</strong></span>
        </div>`).join("");
      icon = "i-file";
      title = `Laudo${item.number ? ` Nº ${item.number}` : ""}`;
      bodyHtml = `<div class="team-detail-grid">
        ${teamDetailRow("Feito por", authorText)}
        ${teamDetailRow("Cliente", st.clientName || item.clientName)}
        ${teamDetailRow("Data", dateText || formatDateBR(st.laudoDate))}
        ${teamDetailRow("Endereço", address)}
        ${teamDetailRow("Relatório", st.report)}
        ${teamDetailRow("Pagamento", payment)}
        ${teamDetailRow("Observações", st.additionalInfo)}
      </div>
      ${servicesHtml ? `<h4 class="team-detail-subtitle">Serviços</h4><div class="team-detail-items">${servicesHtml}</div>` : ""}
      <div class="team-detail-photos" hidden></div>`;
    } else if (kind === "recibos") {
      const st = item.state || {};
      const payment = teamPaymentText(st);
      icon = "i-receipt";
      title = `Recibo${item.number ? ` Nº ${item.number}` : ""}`;
      bodyHtml = `<div class="team-detail-grid">
        ${teamDetailRow("Feito por", authorText)}
        ${teamDetailRow("Pagador", item.payerName)}
        ${teamDetailRow("CPF/CNPJ", st.payerDoc)}
        ${teamDetailRow("Valor", item.amountText || formatBRL(item.amount))}
        ${teamDetailRow("Data", dateText)}
        ${teamDetailRow("Serviço", item.serviceTitle)}
        ${teamDetailRow("Relatório", st.serviceDescription)}
        ${teamDetailRow("Pagamento", payment)}
        ${teamDetailRow("Cidade", st.city)}
      </div>`;
    } else if (kind === "orcamentos") {
      const st = item.state || {};
      const items = (st.items || []).filter((entry) => String(entry.description || "").trim());
      const itemsHtml = items.length ? `
        <div class="team-detail-items">
          ${items.map((entry) => {
            const qty = budgetQty(entry);
            const unit = parseAmount(entry.unit);
            const lineTotal = budgetLineTotal(entry);
            return `<div class="team-detail-item">
              <span>${esc(String(entry.description || "").trim())}<small>${esc(`${String(qty).replace(".", ",")} × ${formatBRL(unit) || "R$ 0,00"}`)}</small></span>
              <strong>${esc(formatBRL(lineTotal) || "R$ 0,00")}</strong>
            </div>`;
          }).join("")}
        </div>` : "";
      icon = "i-tag";
      title = `Orçamento${item.number ? ` Nº ${item.number}` : ""}`;
      bodyHtml = `<div class="team-detail-grid">
        ${teamDetailRow("Feito por", authorText)}
        ${teamDetailRow("Cliente", item.clientName)}
        ${teamDetailRow("Data", dateText)}
        ${teamDetailRow("Total", item.totalText || formatBRL(item.total))}
        ${teamDetailRow("Validade", st.validity)}
        ${teamDetailRow("Relatório", st.notes)}
      </div>
      ${itemsHtml ? `<h4 class="team-detail-subtitle">Serviços</h4>${itemsHtml}` : ""}`;
    } else if (kind === "clientes") {
      const address = [item.address, item.number, item.neighborhood, item.city].filter(Boolean).join(", ");
      icon = "i-user";
      title = "Cliente";
      bodyHtml = `<div class="team-detail-grid">
        ${teamDetailRow("Feito por", authorText)}
        ${teamDetailRow("Nome", item.name)}
        ${teamDetailRow("Empresa", item.company)}
        ${teamDetailRow("CPF/CNPJ", item.cnpj)}
        ${teamDetailRow("Telefone", item.phone)}
        ${teamDetailRow("E-mail", item.email)}
        ${teamDetailRow("CEP", item.cep)}
        ${teamDetailRow("Endereço", address)}
      </div>`;
    } else if (kind === "agenda") {
      const status = agendaStatusInfo(item);
      const address = [item.address, item.number, item.neighborhood, item.city].filter(Boolean).join(", ");
      icon = "i-calendar";
      title = "Compromisso";
      bodyHtml = `<div class="team-detail-grid">
        ${teamDetailRow("Feito por", authorText)}
        ${teamDetailRow("Nome", item.name || "Cliente")}
        ${teamDetailRow("Telefone", item.phone)}
        ${teamDetailRow("Serviço", item.service)}
        ${teamDetailRow("Data", dateText)}
        ${teamDetailRow("Horário", item.time)}
        ${teamDetailRow("Duração", item.duration ? `${Number(item.duration)} min` : "")}
        ${teamDetailRow("Status", status.label)}
        ${teamDetailRow("Endereço", address)}
      </div>`;
    } else if (kind === "financeiro") {
      const isIncome = item.type === "income";
      icon = "i-wallet";
      title = "Lançamento";
      bodyHtml = `<div class="team-detail-grid">
        ${teamDetailRow("Feito por", authorText)}
        ${teamDetailRow("Tipo", isIncome ? "Entrada" : "Gasto")}
        ${teamDetailRow("Valor", formatBRL(item.amount) || "R$ 0,00")}
        ${teamDetailRow("Categoria", financeCategoryOf(item))}
        ${teamDetailRow("Descrição", item.description)}
        ${teamDetailRow("Observação", item.note)}
        ${teamDetailRow("Data", dateText)}
      </div>`;
    } else {
      return;
    }

    const token = ++teamDetailToken;
    setText("teamItemTitle", title);
    setText("teamItemSubtitle", `Feito por ${authorText}`);
    const iconUse = $("#teamItemIcon use");
    if (iconUse) iconUse.setAttribute("href", `#${icon}`);
    teamItemButtons(kind);
    const bodyEl = $("#teamItemBody");
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    openDialog(dialog);
    setBodyModalOpenState();

    if (kind === "laudos") {
      const api = cloudApi();
      if (api && api.profile && navigator.onLine) {
        api.pullPhotos(item.id, item.__authorId).then((bundle) => {
          if (token !== teamDetailToken) return;
          const box = bodyEl ? bodyEl.querySelector(".team-detail-photos") : null;
          if (!box || !bundle || !Array.isArray(bundle.photos)) return;
          const photos = bundle.photos.filter(Boolean);
          if (!photos.length) return;
          box.hidden = false;
          box.innerHTML = `<h4 class="team-detail-subtitle">Fotos</h4><div class="team-detail-photo-grid">${photos.map((src, index) => `<img src="${esc(src)}" alt="Foto ${index + 1}" />`).join("")}</div>`;
        }).catch(() => {});
      }
    }
  }

  /* ---------------- equipe: sistema completo do dependente (popup) ---------------- */

  const TEAM_MEMBER_TABS = [
    { key: "home", label: "Início", icon: "i-home" },
    { key: "laudos", label: "Laudos", icon: "i-file" },
    { key: "recibos", label: "Recibos", icon: "i-receipt" },
    { key: "orcamentos", label: "Orçamentos", icon: "i-tag" },
    { key: "agenda", label: "Agenda", icon: "i-calendar" },
    { key: "clientes", label: "Clientes", icon: "i-users" },
    { key: "financeiro", label: "Financeiro", icon: "i-wallet" }
  ];
  let teamMemberOpenId = "";
  let teamMemberOpenName = "";
  let teamMemberTab = "home";

  function teamSettingsFor(authorId) {
    const entry = (teamData.settings || []).find((item) => item && item.__authorId === authorId);
    if (!entry || !entry.company) return { ...DEFAULT_COMPANY };
    return hydrateCompany(entry.company);
  }

  function teamMemberItems(authorId) {
    const pick = (key) => (teamData[key] || []).filter((item) => item && item.__authorId === authorId);
    return {
      laudos: pick("laudos"),
      recibos: pick("recibos"),
      orcamentos: pick("orcamentos"),
      clientes: pick("clientes"),
      agenda: pick("agenda"),
      financeiro: pick("financeiro")
    };
  }

  function teamMemberEmptyHTML(icon, title, text) {
    return `
      <div class="team-member-empty">
        <span class="team-panel-icon"><svg class="icon"><use href="#${icon}"/></svg></span>
        <strong>${esc(title)}</strong>
        <p>${esc(text)}</p>
      </div>`;
  }

  function teamMemberSortAgenda(items) {
    return items.slice().sort((a, b) => {
      const aPast = agendaIsPast(a);
      const bPast = agendaIsPast(b);
      if (aPast !== bPast) return aPast ? 1 : -1;
      const diff = (agendaDateTime(a) || 0) - (agendaDateTime(b) || 0);
      return aPast ? -diff : diff;
    });
  }

  function teamMemberFinanceSummaryHTML(items, monthKey) {
    const monthEntries = items.filter((item) => financeMonthKey(item.date) === monthKey);
    const totals = financeTotals(monthEntries);
    const money = (value) => esc(formatBRL(value) || "R$ 0,00");
    return `
      <div class="team-finance-summary team-member-finance-summary">
        <div class="team-finance-summary-head">
          <strong>Financeiro de ${esc(financeMonthLabel(monthKey))}</strong>
          <span>${monthEntries.length} lançamento${monthEntries.length === 1 ? "" : "s"} no mês</span>
        </div>
        <div class="team-finance-summary-grid">
          <div class="team-finance-kpi is-income">
            <span>Entradas</span>
            <strong>${money(totals.income)}</strong>
          </div>
          <div class="team-finance-kpi is-expense">
            <span>Gastos</span>
            <strong>${money(totals.expense)}</strong>
          </div>
          <div class="team-finance-kpi ${totals.net < 0 ? "is-expense" : "is-total"}">
            <span>${totals.net < 0 ? "Prejuízo" : "Lucro"} do mês</span>
            <strong>${money(totals.net)}</strong>
          </div>
        </div>
      </div>`;
  }

  function teamMemberHomeHTML(items) {
    const monthKey = financeCurrentMonthKey();
    const company = teamSettingsFor(teamMemberOpenId);
    const plural = (count, one, many) => (count === 1 ? one : many);
    const stats = [
      { key: "laudos", label: plural(items.laudos.length, "laudo", "laudos"), count: items.laudos.length, icon: "i-file", tone: "tone-blue" },
      { key: "recibos", label: plural(items.recibos.length, "recibo", "recibos"), count: items.recibos.length, icon: "i-receipt", tone: "tone-teal" },
      { key: "orcamentos", label: plural(items.orcamentos.length, "orçamento", "orçamentos"), count: items.orcamentos.length, icon: "i-tag", tone: "tone-violet" },
      { key: "clientes", label: plural(items.clientes.length, "cliente", "clientes"), count: items.clientes.length, icon: "i-users", tone: "tone-sky" },
      { key: "agenda", label: items.agenda.length === 1 ? "compromisso" : "agenda", count: items.agenda.length, icon: "i-calendar", tone: "tone-ink" }
    ];
    const statsHtml = stats.map((stat) => `
      <button type="button" class="stat-card team-member-stat" data-team-tab="${stat.key}" aria-label="Abrir ${stat.label}">
        <span class="stat-icon ${stat.tone}"><svg class="icon"><use href="#${stat.icon}"/></svg></span>
        <span class="stat-text"><strong>${stat.count}</strong><span>${stat.label}</span></span>
      </button>`).join("");
    const upcoming = teamMemberSortAgenda(items.agenda).slice(0, 3);
    const agendaHtml = upcoming.length
      ? `<div class="record-list team-member-agenda">${upcoming.map(teamAgendaCardHTML).join("")}</div>`
      : teamMemberEmptyHTML("i-calendar", "Nenhum compromisso", "A agenda deste dependente está vazia.");
    return `
      <div class="team-member-company">
        <span class="team-panel-icon"><svg class="icon"><use href="#i-building"/></svg></span>
        <div>
          <strong>${esc(company.name || "Empresa")}</strong>
          <span>${esc([company.cnpj, company.city, company.phone].filter(Boolean).join(" · "))}</span>
        </div>
      </div>
      ${teamMemberFinanceSummaryHTML(items.financeiro, monthKey)}
      <div class="stat-row team-member-stats">${statsHtml}</div>
      <section class="block-card team-member-agenda-block">
        <header class="block-head">
          <span class="block-icon tone-amber"><svg class="icon"><use href="#i-calendar"/></svg></span>
          <div class="block-title">
            <h2>Agenda</h2>
            <p>Próximos compromissos</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-team-tab="agenda">Ver todos</button>
        </header>
        ${agendaHtml}
      </section>`;
  }

  function teamMemberTabHTML(items) {
    const monthKey = financeCurrentMonthKey();
    if (teamMemberTab === "home") return teamMemberHomeHTML(items);
    if (teamMemberTab === "laudos") {
      if (!items.laudos.length) return teamMemberEmptyHTML("i-file", "Nenhum laudo ainda", "Os laudos criados por este dependente aparecem aqui.");
      return `<div class="record-grid team-grid team-member-grid">${items.laudos.map(teamLaudoCardHTML).join("")}</div>`;
    }
    if (teamMemberTab === "recibos") {
      if (!items.recibos.length) return teamMemberEmptyHTML("i-receipt", "Nenhum recibo ainda", "Os recibos criados por este dependente aparecem aqui.");
      return `<div class="record-grid team-grid team-member-grid">${items.recibos.map(teamReciboCardHTML).join("")}</div>`;
    }
    if (teamMemberTab === "orcamentos") {
      if (!items.orcamentos.length) return teamMemberEmptyHTML("i-tag", "Nenhum orçamento ainda", "Os orçamentos criados por este dependente aparecem aqui.");
      return `<div class="record-grid team-grid team-member-grid">${items.orcamentos.map(teamBudgetCardHTML).join("")}</div>`;
    }
    if (teamMemberTab === "clientes") {
      if (!items.clientes.length) return teamMemberEmptyHTML("i-users", "Nenhum cliente salvo", "Os clientes salvos por este dependente aparecem aqui.");
      return `<div class="record-grid team-grid team-member-grid">${items.clientes.map(teamClienteCardHTML).join("")}</div>`;
    }
    if (teamMemberTab === "agenda") {
      const ordered = teamMemberSortAgenda(items.agenda);
      if (!ordered.length) return teamMemberEmptyHTML("i-calendar", "Nenhum compromisso", "A agenda deste dependente está vazia.");
      return `<div class="record-list team-member-agenda">${ordered.map(teamAgendaCardHTML).join("")}</div>`;
    }
    if (teamMemberTab === "financeiro") {
      const ordered = items.financeiro
        .slice()
        .sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
      const summary = teamMemberFinanceSummaryHTML(ordered, monthKey);
      const monthEntries = ordered.filter((item) => financeMonthKey(item.date) === monthKey);
      const listHtml = monthEntries.length
        ? `<div class="finance-list team-finance-list">${monthEntries.map(teamFinanceItemHTML).join("")}</div>`
        : teamMemberEmptyHTML("i-wallet", "Nenhum lançamento neste mês", "Os lançamentos financeiros deste dependente aparecem aqui.");
      return `${summary}${listHtml}`;
    }
    return "";
  }

  function teamMemberTabCount(items, key) {
    if (key === "home") return 0;
    if (key === "financeiro") return items.financeiro.length;
    return (items[key] || []).length;
  }

  function renderTeamMemberDialog() {
    if (!teamMemberOpenId) return;
    const dialog = $("#teamMemberDialog");
    if (!dialog) return;
    const authorId = teamMemberOpenId;
    const items = teamMemberItems(authorId);
    const api = cloudApi();
    const member = api && Array.isArray(api.members) ? api.members.find((m) => m.id === authorId) : null;
    const name = (member && (member.name || member.email)) || teamMemberOpenName || "Dependente";
    teamMemberOpenName = name;
    if (!TEAM_MEMBER_TABS.some((tab) => tab.key === teamMemberTab)) teamMemberTab = "home";
    const avatar = $("#teamMemberAvatar");
    if (avatar) avatar.textContent = teamInitial(name);
    setText("teamMemberName", name);
    const company = teamSettingsFor(authorId);
    setText("teamMemberSubtitle", `Sistema de ${name}${company.name ? ` · ${company.name}` : ""}`);
    const nav = $("#teamMemberNav");
    if (nav) {
      nav.innerHTML = TEAM_MEMBER_TABS.map((tab) => {
        const count = teamMemberTabCount(items, tab.key);
        const badge = count > 0 && tab.key !== "home" ? `<span class="team-member-tab-count">${count}</span>` : "";
        return `<button type="button" class="${tab.key === teamMemberTab ? "is-active" : ""}" data-team-tab="${tab.key}" aria-pressed="${tab.key === teamMemberTab ? "true" : "false"}"><svg class="icon"><use href="#${tab.icon}"/></svg><span>${esc(tab.label)}</span>${badge}</button>`;
      }).join("");
    }
    const content = $("#teamMemberBody");
    if (content) {
      content.innerHTML = teamMemberTabHTML(items);
      content.scrollTop = 0;
    }
  }

  function openTeamMember(authorId) {
    if (!authorId) return;
    const api = cloudApi();
    const member = api && Array.isArray(api.members) ? api.members.find((m) => m.id === authorId) : null;
    let name = member ? (member.name || member.email || "") : "";
    if (!name) {
      for (const key of CLOUD_COLLECTIONS) {
        const found = (teamData[key] || []).find((item) => item && item.__authorId === authorId);
        if (found && found.__authorName) { name = found.__authorName; break; }
      }
    }
    if (!name) {
      showToast("Dependente não encontrado. Atualize a equipe.", "error");
      return;
    }
    teamMemberOpenId = authorId;
    teamMemberOpenName = name;
    teamMemberTab = "home";
    renderTeamMemberDialog();
    const dialog = $("#teamMemberDialog");
    openDialog(dialog);
    setBodyModalOpenState();
  }

  function closeTeamMember() {
    const dialog = $("#teamMemberDialog");
    if (dialog && dialog.open) dialog.close();
    teamMemberOpenId = "";
    teamMemberTab = "home";
    setBodyModalOpenState();
    teamDetailToken++;
  }

  function setBodyModalOpenState() {
    body.classList.toggle("modal-open", !!document.querySelector("dialog[open]") || !els.busyOverlay.hidden);
  }

  let teamUiWired = false;
  function wireTeamUI() {
    if (teamUiWired) return;
    teamUiWired = true;
    const dialog = $("#teamItemDialog");
    if (dialog) {
      const closeX = $("#teamItemCloseX");
      const closeBtn = $("#teamItemClose");
      if (closeX) closeX.addEventListener("click", closeTeamItem);
      if (closeBtn) closeBtn.addEventListener("click", closeTeamItem);
      dialog.addEventListener("click", (e) => { if (e.target === dialog) closeTeamItem(); });
      dialog.addEventListener("close", () => { teamItemContext = null; setBodyModalOpenState(); teamDetailToken++; });
      dialog.addEventListener("cancel", () => { teamItemContext = null; setBodyModalOpenState(); teamDetailToken++; });
      const editBtn = $("#teamItemEdit");
      if (editBtn) {
        editBtn.addEventListener("click", () => {
          const ctx = teamItemContext;
          if (!ctx) return;
          beginTeamEdit(ctx.kind, ctx.authorId, ctx.id);
        });
      }
      const downloadBtn = $("#teamItemDownload");
      if (downloadBtn) {
        downloadBtn.addEventListener("click", () => {
          const ctx = teamItemContext;
          if (!ctx) return;
          const item = (teamData[ctx.kind] || []).find((entry) => entry.id === ctx.id && entry.__authorId === ctx.authorId);
          if (item) downloadTeamItemPdf(ctx.kind, item);
        });
      }
      const deleteBtn = $("#teamItemDelete");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", () => {
          const ctx = teamItemContext;
          if (!ctx) return;
          const labels = {
            laudos: "laudo",
            recibos: "recibo",
            orcamentos: "orçamento",
            clientes: "cliente",
            agenda: "compromisso",
            financeiro: "lançamento"
          };
          askConfirm({
            title: `Excluir este ${labels[ctx.kind] || "item"}?`,
            text: "O item será removido do dependente e não poderá ser recuperado.",
            okLabel: "Excluir",
            danger: true
          }, async () => {
            const ok = await deleteTeamItem(ctx.kind, ctx.authorId, ctx.id);
            if (ok) closeTeamItem();
          });
        });
      }
    }
    const memberDialog = $("#teamMemberDialog");
    if (memberDialog) {
      const closeX = $("#teamMemberCloseX");
      const closeBtn = $("#teamMemberClose");
      const refreshBtn = $("#teamMemberRefresh");
      if (closeX) closeX.addEventListener("click", closeTeamMember);
      if (closeBtn) closeBtn.addEventListener("click", closeTeamMember);
      if (refreshBtn) refreshBtn.addEventListener("click", () => {
        if (refreshBtn.disabled) return;
        refreshBtn.disabled = true;
        cloudRefreshTeamData(true).then((ok) => {
          refreshBtn.disabled = false;
          if (ok) { showToast("Equipe atualizada."); renderTeamMemberDialog(); }
          else if (navigator.onLine) showToast("Não foi possível atualizar a equipe agora.", "error");
        });
      });
      memberDialog.addEventListener("click", (e) => { if (e.target === memberDialog) closeTeamMember(); });
      memberDialog.addEventListener("close", () => {
        teamMemberOpenId = "";
        teamMemberTab = "home";
        setBodyModalOpenState();
      });
      memberDialog.addEventListener("cancel", () => {
        teamMemberOpenId = "";
        teamMemberTab = "home";
        setBodyModalOpenState();
      });
    }
    document.addEventListener("click", (e) => {
      const cancelEdit = e.target.closest("[data-team-edit-cancel]");
      if (cancelEdit) {
        e.preventDefault();
        cancelTeamEdit();
        return;
      }
      const refresh = e.target.closest("[data-team-refresh]");
      if (refresh) {
        e.preventDefault();
        if (refresh.disabled) return;
        refresh.disabled = true;
        cloudRefreshTeamData(true).then((ok) => {
          refresh.disabled = false;
          if (ok) showToast("Equipe atualizada.");
          else if (navigator.onLine) showToast("Não foi possível atualizar a equipe agora.", "error");
        });
        return;
      }
      const memberOpen = e.target.closest("[data-team-member-open]");
      if (memberOpen) {
        e.preventDefault();
        openTeamMember(memberOpen.dataset.teamMemberOpen);
        return;
      }
      const tabBtn = e.target.closest("#teamMemberDialog [data-team-tab]");
      if (tabBtn) {
        e.preventDefault();
        teamMemberTab = tabBtn.dataset.teamTab || "home";
        renderTeamMemberDialog();
        return;
      }
      const view = e.target.closest("[data-team-view]");
      if (view) {
        e.preventDefault();
        openTeamItem(view.dataset.teamView, view.dataset.teamAuthor, view.dataset.teamId);
      }
    });
    window.addEventListener("online", () => { cloudRefreshTeamData(true); });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) cloudRefreshTeamData(true);
    });
    setInterval(() => {
      if (!document.hidden) cloudRefreshTeamData();
    }, 60000);
  }

  async function cloudClearLocalData() {
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith("glaudos."))
        .forEach((key) => localStorage.removeItem(key));
    } catch { /* ignore */ }
    try {
      await new Promise((resolve) => {
        const req = indexedDB.open("glaudos-db", 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("draft")) db.createObjectStore("draft");
        };
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("draft")) { db.close(); resolve(); return; }
          const tx = db.transaction("draft", "readwrite");
          tx.objectStore("draft").clear();
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); resolve(); };
        };
        req.onerror = () => resolve();
      });
    } catch { /* ignore */ }
    location.reload();
  }

  /* ---------------- tutorial de primeiro acesso ---------------- */
  let tutorialActive = false;
  let tutorialSteps = [];
  let tutorialStepIndex = 0;
  let tutorialRaf = 0;
  let tutorialLastRectKey = "";
  let tutorialLastCardKey = "";
  let tutorialWired = false;
  let tutorialProfileRef = null;
  let tutorialCompanyTimer = 0;

  function readTutorialState() {
    try {
      const raw = JSON.parse(safeStorageGet(TUTORIAL_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch { return {}; }
  }

  function writeTutorialState(map) {
    try { safeStorageSet(TUTORIAL_KEY, JSON.stringify(map || {})); } catch { /* ignore */ }
  }

  function tutorialWorkspaceKey(profile) {
    const p = profile || (cloudApi() && cloudApi().profile) || null;
    return p ? String(p.owner_id || p.id || "") : "";
  }

  function tutorialStateFor(profile) {
    const key = tutorialWorkspaceKey(profile);
    if (!key) return "";
    const map = readTutorialState();
    return typeof map[key] === "string" ? map[key] : "";
  }

  function setTutorialState(state, profile) {
    const key = tutorialWorkspaceKey(profile || tutorialProfileRef) || "local";
    const map = readTutorialState();
    map[key] = state;
    writeTutorialState(map);
  }

  function markTutorialPending(profile) {
    setTutorialState("pending", profile);
  }

  function tutorialStepsList() {
    return [
      {
        id: "empresa",
        target: () => $("#companySettingsBtn"),
        title: "Configure os dados da sua empresa",
        text: "Toque na engrenagem para abrir os ajustes. É aqui que ficam o nome, a logo e os dados que aparecem nos laudos, recibos e orçamentos.",
        actionLabel: "Abrir ajustes",
        action: () => {
          const btn = $("#companySettingsBtn");
          if (btn) btn.click();
        }
      },
      {
        id: "logo",
        target: () => document.querySelector("#companyDialog .company-logo-field"),
        title: "Adicione a logo da sua empresa",
        text: "Escolha uma imagem em JPG ou PNG para aparecer no cabeçalho dos documentos. Se preferir, adicione depois.",
        actionLabel: "Próximo"
      },
      {
        id: "dados",
        target: () => {
          const el = $("#companyName");
          return el ? el.closest(".field") : null;
        },
        title: "Confira os dados da empresa",
        text: "Os dados do CNPJ já vieram preenchidos. Escolha também a cor dos detalhes e complete o que faltar: endereço, contato, responsável e cargo — tudo isso entra nos documentos.",
        actionLabel: "Próximo"
      },
      {
        id: "salvar",
        target: () => $("#companySave"),
        title: "Salve os dados",
        text: "Toque em Salvar dados para aplicar as informações nos laudos, recibos e orçamentos.",
        actionLabel: "Salvar e continuar",
        action: () => {
          const btn = $("#companySave");
          if (btn) btn.click();
        }
      },
      {
        id: "assinatura",
        target: () => document.querySelector("#view-home .signature-panel"),
        title: "Adicione sua assinatura",
        text: "Toque em Desenhar assinatura para ela aparecer nos laudos e recibos. Você também pode enviar uma imagem ou fazer isso depois.",
        actionLabel: "Próximo"
      },
      {
        id: "laudo",
        target: () => document.querySelector('#view-home [data-quick-create="laudo"]'),
        title: "Tudo pronto para começar!",
        text: "Sua empresa está configurada. Toque em Laudos para criar seu primeiro laudo técnico.",
        actionLabel: "Criar meu primeiro laudo",
        action: () => {
          const btn = document.querySelector('#view-home [data-quick-create="laudo"]');
          if (btn) btn.click();
        },
        final: true
      }
    ];
  }

  function currentTutorialStep() {
    return tutorialSteps[tutorialStepIndex] || null;
  }

  function currentTutorialTarget() {
    const step = currentTutorialStep();
    if (!step) return null;
    try { return step.target() || null; } catch { return null; }
  }

  function mountTutorialRoot(container) {
    const root = $("#appTutorial");
    if (!root) return;
    const parent = container || body;
    if (root.parentNode !== parent) parent.appendChild(root);
  }

  function positionTutorial() {
    if (!tutorialActive) return;
    const root = $("#appTutorial");
    const step = currentTutorialStep();
    const target = currentTutorialTarget();
    if (!root || !step || !target || !target.isConnected) return;
    const rect = target.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const pad = (step.id === "empresa" || step.id === "laudo") ? 8 : 7;
    const x = Math.max(4, Math.min(rect.left - pad, vw - 8));
    const y = Math.max(4, Math.min(rect.top - pad, vh - 8));
    const w = Math.max(8, Math.min(rect.width + pad * 2, vw - x - 4));
    const h = Math.max(8, Math.min(rect.height + pad * 2, vh - y - 4));
    const rectKey = `${Math.round(x)}|${Math.round(y)}|${Math.round(w)}|${Math.round(h)}|${vw}|${vh}|${step.id}`;
    if (rectKey !== tutorialLastRectKey) {
      tutorialLastRectKey = rectKey;
      const top = root.querySelector('[data-tutorial-panel="top"]');
      const right = root.querySelector('[data-tutorial-panel="right"]');
      const bottom = root.querySelector('[data-tutorial-panel="bottom"]');
      const left = root.querySelector('[data-tutorial-panel="left"]');
      if (top) {
        top.style.left = "0px";
        top.style.top = "0px";
        top.style.width = `${vw}px`;
        top.style.height = `${Math.max(0, y)}px`;
      }
      if (bottom) {
        bottom.style.left = "0px";
        bottom.style.top = `${y + h}px`;
        bottom.style.width = `${vw}px`;
        bottom.style.height = `${Math.max(0, vh - y - h)}px`;
      }
      if (left) {
        left.style.left = "0px";
        left.style.top = `${y}px`;
        left.style.width = `${Math.max(0, x)}px`;
        left.style.height = `${h}px`;
      }
      if (right) {
        right.style.left = `${x + w}px`;
        right.style.top = `${y}px`;
        right.style.width = `${Math.max(0, vw - x - w)}px`;
        right.style.height = `${h}px`;
      }
      const spot = $("#tutorialSpot");
      if (spot) {
        let radius = 18;
        try {
          const tr = parseFloat(getComputedStyle(target).borderTopLeftRadius || "");
          if (Number.isFinite(tr)) radius = Math.min(26, Math.max(12, tr + pad));
        } catch { /* ignore */ }
        spot.style.left = `${x}px`;
        spot.style.top = `${y}px`;
        spot.style.width = `${w}px`;
        spot.style.height = `${h}px`;
        spot.style.borderRadius = `${radius}px`;
      }
    }
    const card = $("#tutorialCard");
    if (!card) return;
    const cw = card.offsetWidth || Math.min(320, vw - 24);
    const ch = card.offsetHeight || 150;
    const gap = 14;
    const margin = 12;
    let cardTop;
    if (y + h + gap + ch <= vh - margin) cardTop = y + h + gap;
    else if (y - gap - ch >= margin) cardTop = y - gap - ch;
    else {
      cardTop = Math.max(margin, Math.min(vh - margin - ch, y + h + gap));
      if (cardTop < y + h && cardTop + ch > y) cardTop = Math.max(margin, y - gap - ch);
      if (cardTop < margin) cardTop = Math.max(margin, Math.min(vh - margin - ch, (vh - ch) / 2));
    }
    let cardLeft;
    if (vw <= 520) cardLeft = Math.max(margin, (vw - cw) / 2);
    else cardLeft = Math.max(margin, Math.min(x + w / 2 - cw / 2, vw - margin - cw));
    const cardKey = `${Math.round(cardLeft)}|${Math.round(cardTop)}|${Math.round(cw)}|${Math.round(ch)}`;
    if (cardKey !== tutorialLastCardKey) {
      tutorialLastCardKey = cardKey;
      card.style.transform = `translate3d(${Math.round(cardLeft)}px, ${Math.round(cardTop)}px, 0)`;
    }
    if (!card.classList.contains("is-positioned")) card.classList.add("is-positioned");
  }

  function startTutorialLoop() {
    cancelAnimationFrame(tutorialRaf);
    const loop = () => {
      if (!tutorialActive) return;
      positionTutorial();
      tutorialRaf = requestAnimationFrame(loop);
    };
    tutorialRaf = requestAnimationFrame(loop);
  }

  function renderTutorialStep(index) {
    if (!tutorialActive) return;
    const root = $("#appTutorial");
    if (!root) return;
    if (index >= tutorialSteps.length) {
      finishOnboardingTutorial("done");
      return;
    }
    tutorialStepIndex = index;
    const step = tutorialSteps[index];
    const target = step.target();
    if (!target) {
      if (step.final || index + 1 >= tutorialSteps.length) {
        finishOnboardingTutorial("done");
        return;
      }
      renderTutorialStep(index + 1);
      return;
    }
    const dialog = target.closest ? target.closest("dialog") : null;
    if (dialog && !dialog.open) {
      if (dialog.id === "companyDialog") {
        openCompanyDialog();
        return;
      }
      finishOnboardingTutorial("done");
      return;
    }
    if (root) root.classList.toggle("is-modal", !!dialog);
    mountTutorialRoot(dialog || body);
    const card = $("#tutorialCard");
    if (card) card.classList.remove("is-positioned");
    setText("tutorialStep", `Passo ${index + 1} de ${tutorialSteps.length}`);
    setText("tutorialTitle", step.title || "");
    setText("tutorialText", step.text || "");
    const next = $("#tutorialNext");
    if (next) next.textContent = step.actionLabel || "Próximo";
    root.dataset.step = step.id;
    root.hidden = false;
    tutorialLastRectKey = "";
    tutorialLastCardKey = "";
    requestAnimationFrame(() => {
      if (!tutorialActive) return;
      const t = currentTutorialTarget();
      if (!t) return;
      const r = t.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const margin = 70;
      if (r.left < 8 || r.right > vw - 8 || r.top < margin || r.bottom > vh - margin) {
        try { t.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" }); } catch { try { t.scrollIntoView(); } catch { /* ignore */ } }
      }
      positionTutorial();
    });
  }

  function finishOnboardingTutorial(state = "done") {
    if (!tutorialActive) return;
    tutorialActive = false;
    clearTimeout(tutorialCompanyTimer);
    cancelAnimationFrame(tutorialRaf);
    tutorialRaf = 0;
    const root = $("#appTutorial");
    if (root) {
      root.hidden = true;
      root.removeAttribute("data-step");
      root.classList.remove("is-modal");
      if (root.parentNode && root.parentNode !== body) body.appendChild(root);
    }
    const card = $("#tutorialCard");
    if (card) card.classList.remove("is-positioned");
    body.classList.remove("tutorial-active");
    setTutorialState(state, tutorialProfileRef);
    tutorialLastRectKey = "";
    tutorialLastCardKey = "";
  }

  function tutorialOnCompanyOpen() {
    if (!tutorialActive) return;
    const step = currentTutorialStep();
    if (!step || step.id !== "empresa") return;
    clearTimeout(tutorialCompanyTimer);
    tutorialCompanyTimer = setTimeout(() => {
      if (!tutorialActive) return;
      const cur = currentTutorialStep();
      const dlg = $("#companyDialog");
      if (!cur || cur.id !== "empresa" || !dlg || !dlg.open) return;
      tutorialStepIndex += 1;
      renderTutorialStep(tutorialStepIndex);
    }, 360);
  }

  function tutorialOnCompanyClose() {
    if (!tutorialActive) return;
    clearTimeout(tutorialCompanyTimer);
    const cur = currentTutorialStep();
    if (!cur || !["empresa", "logo", "dados", "salvar"].includes(cur.id)) return;
    setTimeout(() => {
      if (!tutorialActive) return;
      const nowStep = currentTutorialStep();
      if (!nowStep || !["empresa", "logo", "dados", "salvar"].includes(nowStep.id)) return;
      const targetIdx = tutorialSteps.findIndex((s) => s.id === "assinatura");
      if (targetIdx >= 0) {
        tutorialStepIndex = targetIdx;
        renderTutorialStep(targetIdx);
      }
    }, 260);
  }

  function wireTutorial() {
    if (tutorialWired) return;
    tutorialWired = true;
    const next = $("#tutorialNext");
    if (next) {
      next.addEventListener("click", () => {
        if (!tutorialActive) return;
        const step = currentTutorialStep();
        if (!step) { finishOnboardingTutorial("done"); return; }
        if (step.final) {
          const action = step.action;
          finishOnboardingTutorial("done");
          if (typeof action === "function") setTimeout(action, 50);
          return;
        }
        if (step.id === "empresa" || step.id === "salvar") {
          if (typeof step.action === "function") step.action();
          return;
        }
        tutorialStepIndex += 1;
        renderTutorialStep(tutorialStepIndex);
      });
    }
    const skip = $("#tutorialSkip");
    if (skip) skip.addEventListener("click", () => finishOnboardingTutorial("done"));
    const companyDialog = $("#companyDialog");
    if (companyDialog) companyDialog.addEventListener("close", () => tutorialOnCompanyClose());
    document.addEventListener("click", (e) => {
      if (!tutorialActive) return;
      const step = currentTutorialStep();
      if (!step) return;
      const target = currentTutorialTarget();
      if (step.id === "assinatura" && e.target && e.target.closest && e.target.closest("#signatureEditBtn, #signatureUploadBtn")) {
        const idx = tutorialStepIndex;
        setTimeout(() => {
          if (!tutorialActive || tutorialStepIndex !== idx) return;
          tutorialStepIndex += 1;
          renderTutorialStep(tutorialStepIndex);
        }, 80);
        return;
      }
      if (step.final && target && (e.target === target || (target.contains && target.contains(e.target)))) {
        finishOnboardingTutorial("done");
      }
    }, true);
  }

  function startOnboardingTutorial({ force = false, profile = null } = {}) {
    if (tutorialActive) return;
    const activeProfile = profile || (cloudApi() && cloudApi().profile) || null;
    if (!force && activeProfile && activeProfile.role && activeProfile.role !== "owner") return;
    const state = tutorialStateFor(profile);
    if (!force && state !== "pending") return;
    if (body.classList.contains("auth-locked")) return;
    const root = $("#appTutorial");
    if (!root) return;
    tutorialProfileRef = profile || (cloudApi() && cloudApi().profile) || null;
    if (!body.classList.contains("view-home")) {
      const openModal = document.querySelector("dialog[open]");
      if (openModal) {
        try { openModal.close(); } catch { /* ignore */ }
      }
      navigate("home");
    }
    tutorialSteps = tutorialStepsList();
    tutorialStepIndex = 0;
    tutorialActive = true;
    tutorialLastRectKey = "";
    tutorialLastCardKey = "";
    mountTutorialRoot(body);
    root.hidden = false;
    body.classList.add("tutorial-active");
    renderTutorialStep(0);
    startTutorialLoop();
  }

  window.GLaudosTutorial = {
    start: () => startOnboardingTutorial({ force: true }),
    skip: () => finishOnboardingTutorial("done"),
    get active() { return tutorialActive; }
  };

  window.GLAUDOS_CLOUD_HOOKS = {
    signedIn: (profile, options) => cloudSignedIn(profile, options || {}),
    snapshot: (key) => cloudSnapshot(key),
    clearLocal: () => cloudClearLocalData(),
    signedOut: () => {
      cloudApplying = true;
    }
  };

  async function cloudStart() {
    const api = cloudApi();
    if (!api) return;
    try {
      await api.start();
    } catch (err) {
      console.warn("cloud start", err);
    }
  }

  function finishAppLoader() {
    const loader = $("#appLoader");
    body.classList.remove("app-loading");
    if (!loader || loader.dataset.done === "1") return;
    loader.dataset.done = "1";
    loader.classList.add("is-leaving");
    const hide = () => {
      loader.hidden = true;
      loader.setAttribute("aria-hidden", "true");
    };
    loader.addEventListener("transitionend", hide, { once: true });
    setTimeout(hide, 560);
  }

  async function init() {
    hideBalance = (() => {
      const saved = safeStorageGet(HIDE_BALANCE_KEY);
      return saved === "1" || saved === "true";
    })();
    applyAppearance();
    accountCreatedAt = safeStorageGet(ACCOUNT_CREATED_KEY) || "";
    loadArchive();
    loadCompany();
    applyCompany();
    await cloudStart();
    const authLocked = body.classList.contains("auth-locked");
    if (authLocked) finishAppLoader();

    let saved = null;
    try {
      const raw = safeStorageGet(DRAFT_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch { saved = null; }

    if (saved && typeof saved === "object") {
      const { __id: savedId, __step: savedStep, __stepV: savedStepV, __cityManual: savedCityManual, ...draft } = saved;
      state = normalizeLaudoState(draft);
      currentLaudoId = savedId && laudos.some((l) => l.id === savedId) ? savedId : null;
      cityManual.laudo = !!savedCityManual || !!currentLaudoId;
      // Rascunhos antigos tinham 5 etapas (sem a etapa Relatório): desloca as etapas 2+ em uma posição.
      const rawStep = Number.isFinite(savedStep) ? savedStep : 0;
      const migratedStep = savedStepV === 2 ? rawStep : (rawStep >= 2 ? rawStep + 1 : rawStep);
      draftStep = Math.max(0, Math.min(LAST_STEP, migratedStep));
      photoLabels = Array.isArray(saved.photoLabels) && saved.photoLabels.length === 3
        ? saved.photoLabels.slice()
        : [...DEFAULT_LABELS];
      photos = [null, null, null];
    } else {
      state = emptyState();
      state.laudoNumber = nextDocumentNumber();
      state.laudoDate = todayISO();
      photoLabels = [...DEFAULT_LABELS];
      photos = [null, null, null];
      draftStep = 0;
      saveDraft();
    }

    if (!Array.isArray(photoLabels) || photoLabels.length !== 3) photoLabels = [...DEFAULT_LABELS];
    if (!Array.isArray(photos) || photos.length !== 3) photos = [null, null, null];

    signatureData = (await idb.get(SIGNATURE_KEY)) || "";

    renderAll();
    wireForm();
    wirePhotoCards();
    wireUI();
    wireTutorial();
    bindReceiptForm();
    bindBudgetForm();
    applyHideBalance();
    resetAgendaForm();
    fillAgendaClientSelect();
    updateAgendaNotifyStatus();
    startAgendaWatcher();
    setStep(draftStep);

    if (!isStandalone()) els.installBtn.hidden = false;

    // Restore the photo draft (photos live in IndexedDB, not localStorage).
    const photoDraft = await idb.get(DRAFT_PHOTOS_KEY);
    if (photoDraft && Array.isArray(photoDraft.photos)) {
      for (let i = 0; i < 3; i++) photos[i] = photoDraft.photos[i] || null;
      if (Array.isArray(photoDraft.photoLabels) && photoDraft.photoLabels.length === 3) {
        photoLabels = photoDraft.photoLabels.slice();
      }
      renderPhotosForm();
      renderPaper();
      renderReview();
    }

    const initial = location.hash.replace(/^#\/?/, "");
    navigate(VIEWS.includes(initial) ? initial : "home");
    if (!authLocked) requestAnimationFrame(finishAppLoader);

    requestAnimationFrame(() => {
      fitPreview();
      applyFit();
      growAllTextareas();
    });

    document.fonts.ready.then(() => {
      fitPreview();
      applyFit();
    });

    const pendingTutorial = tutorialStateFor();
    if (pendingTutorial === "pending" && !body.classList.contains("auth-locked")) {
      setTimeout(() => {
        if (!tutorialActive && tutorialStateFor() === "pending" && !body.classList.contains("auth-locked")) {
          startOnboardingTutorial();
        }
      }, 720);
    }
  }

  // Service worker (needs https/localhost). Registered outside init so it
  // never misses the load event while photos are being restored from IndexedDB.
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    const registerServiceWorker = () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    };
    if (document.readyState === "complete") registerServiceWorker();
    else window.addEventListener("load", registerServiceWorker, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
