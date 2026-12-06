/* ============================================================
   G Laudos — app
   ============================================================ */

(() => {
  "use strict";

  const STORAGE_KEY = "glaudos.form.v1";
  const PHOTOS_KEY = "glaudos.photos.v1";
  const COUNTER_KEY = "glaudos.counter.v1";
  const CEP_CACHE_KEY = "glaudos.cep.cache.v1";
  const PAPER_W = 794;   // 595.5pt @ 96dpi
  const PAPER_H = 1123;  // 842.25pt @ 96dpi
  const PDF_W = 595.5;
  const PDF_H = 842.25;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const body = document.body;

  const els = {
    form: $("#laudoForm"),
    paper: $("#paper"),
    paperStage: $("#paperStage"),
    paperScaler: $("#paperScaler"),
    previewPanel: $("#previewPanel"),
    previewFoot: $(".preview-foot"),
    exampleBanner: $("#exampleBanner"),
    paymentGrid: $("#paymentGrid"),
    paymentCustomWrap: $("#paymentCustomWrap"),
    descCounter: $("#descCounter"),
    infoCounter: $("#infoCounter"),
    toast: $("#toast"),
    busyOverlay: $("#busyOverlay"),
    installDialog: $("#installDialog"),
    confirmDialog: $("#confirmDialog"),
    installBtn: $("#installBtn"),
    mobilePreviewBtn: $("#mobilePreviewBtn"),
    closePreviewBtn: $("#closePreviewBtn"),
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
    city: "Araraquara",
    clientName: "",
    clientCompany: "",
    clientCnpj: "",
    clientAddress: "",
    clientNeighborhood: "",
    clientCity: "",
    clientCep: "",
    clientEmail: "",
    clientPhone: "",
    serviceTitle: "Caça vazamentos e serviço hidráulico",
    serviceDescription: "",
    paymentMode: "Cartão de crédito ou pix.",
    paymentCustom: "",
    additionalInfo: ""
  });

  const exampleState = () => ({
    ...emptyState(),
    laudoNumber: "2647-2026",
    laudoDate: todayISO(),
    city: "Araraquara",
    clientName: "Casa São José",
    clientCompany: "PROVINCIA BRASILEIRA DA CONGREGACAO DAS IRMAS\nFRANCISCANAS DA IMACULADA CONCEICAO",
    clientCnpj: "49.624.478/0001-81",
    clientAddress: "Avenida Prudente de Moraes, 659, CASA 659",
    clientNeighborhood: "Centro",
    clientCity: "Araraquara-SP",
    clientCep: "14801-170",
    clientEmail: "contabilidadesede@terra.com.br",
    clientPhone: "+55 (16) 3303-6300",
    serviceTitle: "Caça vazamentos e serviço hidráulico",
    serviceDescription: "Vazamento detectado no corredor do imóvel, tubulação com cotovelo trincado. Conserto executado conforme fotos",
    paymentMode: "Cartão de crédito ou pix.",
    additionalInfo: "matrícula do imóvel. 218103"
  });

  const DEMO_PHOTOS = [
    "assets/demo-antes.jpg",
    "assets/demo-depois.jpg",
    "assets/demo-local.jpg"
  ];
  const DEFAULT_LABELS = ["Antes", "Depois", "Local do reparo"];

  let state = emptyState();
  let photos = [null, null, null];
  let photoLabels = [...DEFAULT_LABELS];
  let isExample = false;
  let deferredPrompt = null;
  let saveTimer = null;
  let photoSaveTimer = null;
  let toastTimer = null;
  let lastStageWidth = 0;
  let cepTimer = null;
  let cepController = null;
  const cepAutofill = { address: "", neighborhood: "", city: "" };

  /* ---------------- persistence ---------------- */

  function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeStorageSet(key, value) {
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
  }

  function readCounter() {
    const saved = parseInt(safeStorageGet(COUNTER_KEY) || "2647", 10);
    return Number.isFinite(saved) ? saved : 2647;
  }
  function bumpCounterFromCurrent() {
    const match = (state.laudoNumber || "").match(/(\d{2,6})/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n >= readCounter()) safeStorageSet(COUNTER_KEY, String(n));
    }
  }
  function nextLaudoNumber() {
    const n = Math.max(readCounter() + 1, 2648);
    safeStorageSet(COUNTER_KEY, String(n));
    return `${n}-${currentYear()}`;
  }

  // Minimal IndexedDB wrapper for photo drafts.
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
    return { set, get };
  })();

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 320);
  }
  function saveState() {
    bumpCounterFromCurrent();
    const payload = { ...state, __example: isExample, photoLabels };
    safeStorageSet(STORAGE_KEY, JSON.stringify(payload));
  }
  function schedulePhotoSave() {
    clearTimeout(photoSaveTimer);
    photoSaveTimer = setTimeout(() => {
      idb.set(PHOTOS_KEY, { photos, photoLabels });
    }, 500);
  }

  /* ---------------- formatting ---------------- */

  function formatDateBR(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ---------------- CEP lookup ---------------- */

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
      updates.push(["clientCity", data.state ? `${data.city}-${data.state}` : data.city]);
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
    clearExample();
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

  function show(el, visible) {
    if (el) el.hidden = !visible;
  }

  function paymentText() {
    if (state.paymentMode === "Outro") return (state.paymentCustom || "").trim() || "Outro";
    return (state.paymentMode || "").trim();
  }

  /* ---------------- render form ---------------- */

  function bindForm() {
    cancelCepLookup();
    cepAutofill.address = "";
    cepAutofill.neighborhood = "";
    cepAutofill.city = "";
    setCepStatus("");
    $$("[data-bind]", els.form).forEach((el) => {
      const key = el.dataset.bind;
      el.value = state[key] ?? "";
    });
    $$('input[name="paymentMode"]', els.form).forEach((radio) => {
      radio.checked = radio.value === state.paymentMode;
    });
    updatePaymentUI(false);
    updateCounters();
    requestAnimationFrame(growAllTextareas);
  }

  function updatePaymentUI(focus = false) {
    const isOther = state.paymentMode === "Outro";
    els.paymentCustomWrap.hidden = !isOther;
    if (isOther && focus) {
      requestAnimationFrame(() => $("#paymentCustom").focus());
    }
  }

  function updateCounters() {
    const d = state.serviceDescription || "";
    const a = state.additionalInfo || "";
    els.descCounter.textContent = `${d.length}/280`;
    els.infoCounter.textContent = `${a.length}/240`;
  }

  function growTextarea(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(Math.max(el.scrollHeight, 76), 190) + "px";
  }
  function growAllTextareas() {
    $$("textarea[data-bind]", els.form).forEach(growTextarea);
  }

  function setExampleBanner() {
    els.exampleBanner.hidden = !isExample;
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
        removeBtn.hidden = false;
      } else {
        img.removeAttribute("src");
        img.hidden = true;
        placeholder.hidden = false;
        thumb.classList.remove("has-image");
        removeBtn.hidden = true;
      }
      if (labelInput && labelInput.value !== photoLabels[i]) labelInput.value = photoLabels[i] || "";
    });
  }

  /* ---------------- render paper ---------------- */

  function renderPaper() {
    const fdate = formatDateBR(state.laudoDate);

    setText("paperDateTop", fdate || "—");
    setText("paperTitle", state.laudoNumber.trim() ? `Laudo técnico ${state.laudoNumber.trim()}` : "Laudo técnico");

    // Client
    setText("paperClientName", state.clientName.trim() || "—");
    const org = (state.clientCompany || "").trim();
    setText("rowClientCompany", org);
    show($("#rowClientCompany"), !!org);

    const cnpj = (state.clientCnpj || "").trim();
    setText("paperClientCnpj", cnpj);
    show($("#rowClientCnpj"), !!cnpj);

    const address = (state.clientAddress || "").trim();
    setText("paperClientAddress", address);
    show($("#rowClientAddress"), !!address);

    const neighborhood = (state.clientNeighborhood || "").trim();
    const clientCity = (state.clientCity || "").trim();
    setText("paperClientNeighborhood", neighborhood);
    setText("paperClientCity", clientCity);
    show($("#rowClientLocation"), !!(neighborhood || clientCity));
    const locationComma = $("#rowClientLocation");
    if (locationComma) {
      const comma = locationComma.querySelector("span + span");
      // hide separator when one side is empty
      if (comma) {
        const nodes = Array.from(locationComma.childNodes);
        const textNode = nodes.find((n) => n.nodeType === Node.TEXT_NODE);
        if (textNode) textNode.textContent = neighborhood && clientCity ? ", " : " ";
      }
    }

    const cep = (state.clientCep || "").trim();
    setText("paperClientCep", cep);
    show($("#rowClientCep"), !!cep);

    const email = (state.clientEmail || "").trim();
    const phone = (state.clientPhone || "").trim();
    setText("paperClientEmail", email);
    setText("paperClientPhone", phone);
    show($("#rowClientEmail"), !!email);
    show($("#rowClientPhone"), !!phone);
    show($("#clientRight"), !!(email || phone));

    // Service
    setText("paperServiceTitle", (state.serviceTitle || "").trim() || "—");
    setText("paperServiceDesc", (state.serviceDescription || "").trim());

    // Payment
    setText("paperPayment", paymentText() || "—");

    // Additional
    const additional = (state.additionalInfo || "").trim();
    setText("paperAdditional", additional);
    show($("#sectionAdditional"), !!additional);

    // Signature
    const city = (state.city || "").trim();
    let sign = "";
    if (city && fdate) sign = `${city}, ${fdate}`;
    else if (city) sign = city;
    else if (fdate) sign = fdate;
    setText("paperSignDate", sign);

    // Photos
    for (let i = 0; i < 3; i++) {
      const img = document.getElementById(`paperPhoto${i}`);
      const empty = document.getElementById(`paperPhotoEmpty${i}`);
      const src = photos[i];
      if (img) {
        if (src) {
          if (img.getAttribute("src") !== src) {
            img.onerror = () => {
              img.hidden = true;
              if (empty) empty.hidden = false;
            };
            img.src = src;
          }
          img.hidden = false;
          if (empty) empty.hidden = true;
        } else {
          img.removeAttribute("src");
          img.hidden = true;
          if (empty) empty.hidden = false;
        }
      }
      setText(`paperPhotoDate${i}`, fdate);
      setText(`paperPhotoLabel${i}`, (photoLabels[i] || "").trim() || DEFAULT_LABELS[i]);
    }

    requestAnimationFrame(() => {
      applyFit();
      if (!body.classList.contains("preview-open")) fitPreview();
    });
  }

  function renderAll() {
    bindForm();
    renderPhotosForm();
    renderPaper();
    setExampleBanner();
  }

  /* ---------------- auto-fit paper ---------------- */

  function isPaperOverflowing(el) {
    const photosSection = $(".photos-section", el);
    const footer = $(".doc-footer", el);
    if (!photosSection || !footer) return false;
    const bottom = photosSection.offsetTop + photosSection.offsetHeight;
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
    if (el === els.paper) {
      els.previewFoot.classList.toggle("warn", overflow);
      els.previewFoot.textContent = overflow
        ? "Conteúdo muito longo: reduza os textos para manter uma página."
        : "O PDF será gerado exatamente como exibido acima.";
    }
    return overflow;
  }

  /* ---------------- preview scaling ---------------- */

  function fitPreview() {
    const mobile = window.innerWidth <= 1099;
    if (mobile && !body.classList.contains("preview-open")) return;

    const stage = els.paperStage;
    const scaler = els.paperScaler;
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
      // Keep the sheet inside the sticky preview panel regardless of scroll.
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
    requestAnimationFrame(() => {
      applyFit();
      fitPreview();
      els.closePreviewBtn.focus({ preventScroll: true });
    });
  }
  function closePreview() {
    body.classList.remove("preview-open");
    requestAnimationFrame(fitPreview);
  }

  /* ---------------- toasts / busy ---------------- */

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

  /* ---------------- photos ---------------- */

  function cropToSquare(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("not-image"));
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const side = Math.min(img.naturalWidth, img.naturalHeight);
          const out = Math.min(1000, Math.max(600, side));
          const canvas = document.createElement("canvas");
          canvas.width = out;
          canvas.height = out;
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(
            img,
            (img.naturalWidth - side) / 2,
            (img.naturalHeight - side) / 2,
            side,
            side,
            0,
            0,
            out,
            out
          );
          URL.revokeObjectURL(objectUrl);
          resolve(canvas.toDataURL("image/jpeg", 0.88));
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

  async function handlePhotoFile(index, file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Escolha um arquivo de imagem.", "error");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast("A imagem é muito grande. Use uma foto com menos de 20 MB.", "error");
      return;
    }
    try {
      const dataUrl = await cropToSquare(file);
      photos[index] = dataUrl;
      clearExample();
      renderPhotosForm();
      renderPaper();
      schedulePhotoSave();
      scheduleSave();
      showToast("Foto adicionada.");
    } catch {
      showToast("Não foi possível carregar essa imagem.", "error");
    }
  }

  function clearExample() {
    if (isExample) {
      isExample = false;
      setExampleBanner();
      scheduleSave();
    }
  }

  function wirePhotoCards() {
    els.photoCards.forEach((card, index) => {
      const thumb = $(".photo-thumb", card);
      const wrap = $(".photo-thumb-wrap", card) || thumb;
      const input = $("[data-photo-input]", card);
      const removeBtn = $('[data-action="remove"]', card);
      const labelInput = $("[data-photo-label]", card);

      thumb.addEventListener("click", () => input.click());
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        input.value = "";
        if (file) handlePhotoFile(index, file);
      });

      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        photos[index] = null;
        clearExample();
        renderPhotosForm();
        renderPaper();
        schedulePhotoSave();
        scheduleSave();
        showToast("Foto removida.");
      });

      labelInput.addEventListener("input", () => {
        photoLabels[index] = labelInput.value;
        clearExample();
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

  /* ---------------- form events ---------------- */

  function wireForm() {
    els.form.addEventListener("input", (e) => {
      const el = e.target;
      if (el.matches("[data-bind]")) {
        const key = el.dataset.bind;
        if (key === "clientCep") {
          const formatted = formatCep(el.value);
          if (el.value !== formatted) el.value = formatted;
          state[key] = formatted;
          scheduleCepLookup(formatted);
        } else {
          state[key] = el.value;
        }
        el.classList.remove("invalid");
        if (el.tagName === "TEXTAREA") {
          growTextarea(el);
          updateCounters();
        }
        clearExample();
        renderPaper();
        scheduleSave();
      }
    });

    els.form.addEventListener("change", (e) => {
      const el = e.target;
      if (el.matches('[data-bind="clientCnpj"]')) {
        const formatted = formatCpfCnpj(el.value);
        el.value = formatted;
        state.clientCnpj = formatted;
        clearExample();
        renderPaper();
        scheduleSave();
        return;
      }
      if (el.matches('input[name="paymentMode"]')) {
        state.paymentMode = el.value;
        updatePaymentUI(el.value === "Outro");
        clearExample();
        renderPaper();
        scheduleSave();
      }
    });

    els.form.addEventListener("submit", (e) => e.preventDefault());
  }

  /* ---------------- validation / download ---------------- */

  function validate() {
    const checks = [
      { key: "clientName", msg: "Informe o nome do cliente." },
      { key: "serviceTitle", msg: "Informe o serviço oferecido." },
      { key: "laudoDate", msg: "Defina a data do laudo." }
    ];
    $$(".invalid", els.form).forEach((el) => el.classList.remove("invalid"));

    for (const check of checks) {
      if (!String(state[check.key] || "").trim()) {
        const input = $(`[data-bind="${check.key}"]`, els.form);
        if (input) {
          input.classList.add("invalid");
          if (body.classList.contains("preview-open")) closePreview();
          input.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => input.focus({ preventScroll: true }), 280);
        }
        showToast(check.msg, "error");
        return false;
      }
    }
    return true;
  }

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
      // Images without src, or already loaded/failed, must not block the export.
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
        // Safety net: a stuck image must never freeze the PDF generation.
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
    return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  async function downloadPdf() {
    if (!validate()) return;
    if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
      showToast("Não foi possível carregar o gerador de PDF. Recarregue a página.", "error");
      return;
    }

    clearExample();
    saveState();
    schedulePhotoSave();

    const buttons = [$("#downloadBtnTop"), $("#heroDownloadBtn"), $("#previewDownloadBtn"), $("#mobileDownloadBtn")];
    buttons.forEach((b) => { if (b) b.disabled = true; });
    setBusy(true);
    await nextFrame();

    let holder = null;
    try {
      await withTimeout(document.fonts.ready, 4000, "font-timeout");
      await waitForImages(els.paper);

      const clone = els.paper.cloneNode(true);
      clone.removeAttribute("id");
      clone.classList.add("export-mode");
      $$("[id]", clone).forEach((el) => el.removeAttribute("id"));

      holder = document.createElement("div");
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

      await waitForImages(clone);
      const overflowing = applyFit(clone);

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
        title: state.laudoNumber.trim() ? `Laudo técnico ${state.laudoNumber.trim()}` : "Laudo técnico",
        subject: "Laudo técnico hidráulico",
        author: "G Serviço e Caça Vazamentos",
        creator: "G Laudos",
        keywords: "laudo técnico, caça vazamentos, serviço hidráulico"
      });
      pdf.save(pdfFilename());

      if (overflowing) {
        showToast("PDF gerado. Atenção: o conteúdo ficou longo e pode ter sido reduzido.", "error");
      } else {
        showToast("PDF baixado com sucesso!");
      }
    } catch (err) {
      console.error(err);
      showToast("Não foi possível gerar o PDF. Tente novamente.", "error");
    } finally {
      if (holder && holder.parentNode) holder.parentNode.removeChild(holder);
      setBusy(false);
      buttons.forEach((b) => { if (b) b.disabled = false; });
    }
  }

  /* ---------------- new / example ---------------- */

  function resetToNew(skipConfirm = false) {
    if (!skipConfirm && !isExample && hasContent()) {
      openDialog(els.confirmDialog);
      return;
    }
    startNew();
  }

  function hasContent() {
    return !!(
      state.clientName.trim() ||
      state.clientCompany.trim() ||
      state.clientEmail.trim() ||
      state.clientPhone.trim() ||
      state.serviceDescription.trim() ||
      state.additionalInfo.trim() ||
      photos.some(Boolean)
    );
  }

  function startNew() {
    const number = nextLaudoNumber();
    state = emptyState();
    state.laudoNumber = number;
    state.laudoDate = todayISO();
    photos = [null, null, null];
    photoLabels = [...DEFAULT_LABELS];
    isExample = false;
    if (body.classList.contains("preview-open")) closePreview();
    renderAll();
    saveState();
    schedulePhotoSave();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Novo laudo pronto para preencher.");
    requestAnimationFrame(() => {
      renderPaper();
      const input = $("#clientName");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    });
  }

  function loadExample() {
    state = exampleState();
    photos = [...DEMO_PHOTOS];
    photoLabels = [...DEFAULT_LABELS];
    isExample = true;
    if (body.classList.contains("preview-open")) closePreview();
    renderAll();
    saveState();
    schedulePhotoSave();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Dados de exemplo carregados.");
  }

  /* ---------------- preview / dialogs / install ---------------- */

  function wireUI() {
    $("#downloadBtnTop").addEventListener("click", downloadPdf);
    $("#previewDownloadBtn").addEventListener("click", downloadPdf);
    $("#mobileDownloadBtn").addEventListener("click", downloadPdf);
    $("#heroDownloadBtn").addEventListener("click", downloadPdf);

    $("#newLaudoBtn").addEventListener("click", () => resetToNew(false));
    $("#blankBtn").addEventListener("click", () => {
      if (body.classList.contains("preview-open")) closePreview();
      startNew();
    });
    $("#loadExampleBtn").addEventListener("click", loadExample);

    els.mobilePreviewBtn.addEventListener("click", openPreview);
    els.closePreviewBtn.addEventListener("click", closePreview);

    els.confirmDialog.addEventListener("close", () => {
      body.classList.remove("modal-open");
      if (els.confirmDialog.returnValue === "confirm") startNew();
      els.confirmDialog.returnValue = "";
    });
    els.installDialog.addEventListener("close", () => body.classList.remove("modal-open"));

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

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (body.classList.contains("preview-open")) closePreview();
    });

    window.addEventListener("resize", () => {
      clearTimeout(window.__glaudosResizeT);
      window.__glaudosResizeT = setTimeout(() => {
        fitPreview();
        applyFit();
      }, 120);
    });

    window.addEventListener("scroll", syncHeaderState, { passive: true });
    syncHeaderState();

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) fitPreview();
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

  async function init() {
    let saved = null;
    try {
      const raw = safeStorageGet(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch { saved = null; }

    if (saved) {
      state = { ...emptyState(), ...saved };
      delete state.__example;
      isExample = !!saved.__example;
      photoLabels = Array.isArray(saved.photoLabels) && saved.photoLabels.length === 3
        ? saved.photoLabels.slice(0, 3)
        : [...DEFAULT_LABELS];
      photos = [null, null, null];
    } else {
      state = exampleState();
      isExample = true;
      photoLabels = [...DEFAULT_LABELS];
      photos = [...DEMO_PHOTOS];
      safeStorageSet(COUNTER_KEY, "2647");
    }

    // normalize old/partial saved values
    if (!Array.isArray(photoLabels) || photoLabels.length !== 3) photoLabels = [...DEFAULT_LABELS];
    if (!Array.isArray(photos) || photos.length !== 3) photos = [null, null, null];

    renderAll();
    wireForm();
    wirePhotoCards();
    wireUI();

    if (!isStandalone()) els.installBtn.hidden = false;

    // restore photo draft
    const photoDraft = await idb.get(PHOTOS_KEY);
    if (photoDraft && Array.isArray(photoDraft.photos)) {
      photos = photoDraft.photos.slice(0, 3);
      while (photos.length < 3) photos.push(null);
      if (Array.isArray(photoDraft.photoLabels) && photoDraft.photoLabels.length === 3) {
        photoLabels = photoDraft.photoLabels.slice();
      }
      renderPhotosForm();
      renderPaper();
    } else if (!saved) {
      photos = [...DEMO_PHOTOS];
      renderPhotosForm();
      renderPaper();
    }

    requestAnimationFrame(() => {
      fitPreview();
      applyFit();
      growAllTextareas();
    });

    document.fonts.ready.then(() => {
      fitPreview();
      applyFit();
    });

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
