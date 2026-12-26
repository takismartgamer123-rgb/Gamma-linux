(() => {
  "use strict";
  const config = window.GAMMA_AI_CONFIG || {};
  const endpoint = String(config.endpoint || "").replace(/\/+$/, "");
  const chat = document.getElementById("ai-chat");
  const form = document.getElementById("ai-form");
  const input = document.getElementById("ai-input");
  const send = document.getElementById("ai-send");
  const clear = document.getElementById("ai-clear");
  const statusText = document.getElementById("ai-status-text");
  const statusDot = document.getElementById("ai-status-dot");
  const errorBox = document.getElementById("ai-error");
  const langButtons = Array.from(document.querySelectorAll("[data-ai-lang]"));
  const modeSelect = document.getElementById("ai-mode");
  const providerSelect = document.getElementById("ai-provider");
  const modelSelect = document.getElementById("ai-model");
  const modelRow = document.getElementById("ai-model-row");
  const providerHelp = document.getElementById("ai-provider-help");
  const geminiWarning = document.getElementById("ai-gemini-warning");
  const modelCount = document.getElementById("ai-model-count");
  const providerDots = {
    groq: document.getElementById("ai-provider-groq"),
    cloudflare: document.getElementById("ai-provider-cloudflare"),
    gemini: document.getElementById("ai-provider-gemini")
  };

  const translations = {
    en: {
      subtitle: "A practical assistant for Linux and Gamma Linux.",
      quickLabel: "Try asking", promptPackages: "Package troubleshooting", promptMoksha: "Moksha desktop", promptLegacy: "Old PC performance",
      modeLabel: "Provider mode", providerLabel: "Preferred provider", modelLabel: "Cloudflare model",
      modeAuto: "Auto · recommended", modeManual: "Manual · selected only", modeFallback: "Manual + fallback",
      autoHelp: "Auto order: Groq → Cloudflare → Gemini.", manualHelp: "Only the selected provider will be used.",
      fallbackHelp: "Try your selected provider first, then the remaining providers. Gemini stays last in automatic fallback.",
      catalogLoading: "Loading available models…", catalogUnavailable: "Model catalog unavailable — using the configured default.",
      geminiWarning: "⚠️ Gemini is unstable. Your answer may arrive in 5 seconds, 5 minutes, or approximately one geological era. Please bring snacks and patience.",
      providerResult: "Provider", ratePolicy: "Rate limit: 5 requests/minute · 60/hour. Invalid requests do not count.",
      heading: "Your Linux companion.", brandSubtitle: "Linux Knowledge Assistant · v0.6", back: "← Gamma Linux", footer: "Gamma AI is an experimental assistant. Verify important commands and consult the Gamma Linux source.",
      notice: "Guidance only: Gamma AI cannot run commands on your computer. Review commands before using them. Do not share passwords or API keys.",
      checking: "Checking service…", ready: "AI service ready", setup: "AI service not configured yet",
      offline: "AI service unavailable", placeholder: "Ask about Linux, Debian, Moksha, packages or troubleshooting…",
      send: "Send", clear: "New chat", session: "Session-only chat · Cleared on refresh or when you leave. A short-lived IP-derived hash is used for rate limiting.",
      welcome: "Hello! I’m Gamma AI. Ask me about Linux, Debian, troubleshooting, or Gamma Linux development. I’ll use project documentation when it is relevant.",
      you: "You", assistant: "Gamma AI", sources: "References used", copied: "Copied", copy: "Copy",
      working: "Thinking…", empty: "Write a question first.", notConfigured: "The AI backend has not been connected yet. The website interface is ready, but the service must be deployed and configured.",
      requestFailed: "The request failed. Check the service configuration and try again.",
      rate: "Too many requests. Please wait a little and try again.",
      newChat: "Conversation cleared."
    },
    fr: {
      subtitle: "Un assistant pratique pour Linux et Gamma Linux.",
      quickLabel: "Essayez une question", promptPackages: "Dépannage des paquets", promptMoksha: "Bureau Moksha", promptLegacy: "Performances des vieux PC",
      modeLabel: "Mode du fournisseur", providerLabel: "Fournisseur préféré", modelLabel: "Modèle Cloudflare",
      modeAuto: "Auto · recommandé", modeManual: "Manuel · sélection uniquement", modeFallback: "Manuel + secours",
      autoHelp: "Ordre automatique : Groq → Cloudflare → Gemini.", manualHelp: "Seul le fournisseur sélectionné sera utilisé.",
      fallbackHelp: "Essayer d’abord le fournisseur choisi, puis les autres. Gemini reste le dernier recours automatique.",
      catalogLoading: "Chargement des modèles disponibles…", catalogUnavailable: "Catalogue indisponible — modèle par défaut utilisé.",
      geminiWarning: "⚠️ Gemini est instable. La réponse peut arriver en 5 secondes, 5 minutes ou environ une ère géologique. Prévoyez des snacks et beaucoup de patience.",
      providerResult: "Fournisseur", ratePolicy: "Limite : 5 requêtes/minute · 60/heure. Les requêtes invalides ne sont pas comptées.",
      heading: "Votre compagnon Linux.", brandSubtitle: "Assistant de connaissances Linux · v0.6", back: "← Gamma Linux", footer: "Gamma AI est un assistant expérimental. Vérifiez les commandes importantes et consultez le code source de Gamma Linux.",
      notice: "Conseils uniquement : Gamma AI ne peut pas exécuter de commandes sur votre ordinateur. Vérifiez les commandes avant de les utiliser. Ne partagez pas de mots de passe ni de clés API.",
      checking: "Vérification du service…", ready: "Service IA disponible", setup: "Service IA non configuré",
      offline: "Service IA indisponible", placeholder: "Posez une question sur Linux, Debian, Moksha, les paquets ou le dépannage…",
      send: "Envoyer", clear: "Nouvelle discussion", session: "Discussion temporaire · Effacée à la fermeture ou à l’actualisation. Un hachage temporaire dérivé de l’adresse IP sert à limiter les requêtes.",
      welcome: "Bonjour ! Je suis Gamma AI. Posez vos questions sur Linux, Debian, le dépannage ou le développement de Gamma Linux. J'utiliserai la documentation du projet lorsqu'elle est pertinente.",
      you: "Vous", assistant: "Gamma AI", sources: "Références utilisées", copied: "Copié", copy: "Copier",
      working: "Réflexion…", empty: "Écrivez d'abord une question.", notConfigured: "Le backend IA n'est pas encore connecté. L'interface est prête, mais le service doit être déployé et configuré.",
      requestFailed: "La requête a échoué. Vérifiez la configuration du service et réessayez.",
      rate: "Trop de requêtes. Patientez un peu avant de réessayer.",
      newChat: "Conversation effacée."
    },
    ar: {
      subtitle: "مساعد عملي لنظام Linux وGamma Linux.",
      quickLabel: "جرّب أن تسأل", promptPackages: "حل مشاكل الحزم", promptMoksha: "سطح مكتب Moksha", promptLegacy: "تحسين الحواسيب القديمة",
      modeLabel: "وضع المزوّد", providerLabel: "المزوّد المفضّل", modelLabel: "نموذج Cloudflare",
      modeAuto: "تلقائي · موصى به", modeManual: "يدوي · المزوّد المختار فقط", modeFallback: "يدوي + احتياطي",
      autoHelp: "الترتيب التلقائي: Groq ← Cloudflare ← Gemini.", manualHelp: "سيُستخدم المزوّد الذي اخترته فقط.",
      fallbackHelp: "جرّب المزوّد المختار أولاً ثم البقية. يبقى Gemini آخر حل في التحويل التلقائي.",
      catalogLoading: "جارٍ تحميل النماذج المتاحة…", catalogUnavailable: "قائمة النماذج غير متاحة — سيتم استخدام النموذج الافتراضي.",
      geminiWarning: "⚠️ Gemini غير مستقر. قد تصلك الإجابة بعد 5 ثوانٍ أو 5 دقائق أو حقبة جيولوجية كاملة. أحضر بعض الوجبات والكثير من الصبر.",
      providerResult: "المزوّد", ratePolicy: "حد الطلبات: 5 في الدقيقة · 60 في الساعة. الطلبات غير الصالحة لا تُحتسب.",
      heading: "رفيقك في عالم Linux.", brandSubtitle: "مساعد معرفة Linux · v0.6", back: "← Gamma Linux", footer: "Gamma AI مساعد تجريبي. تحقّق من الأوامر المهمة وراجع الشيفرة المصدرية لـ Gamma Linux.",
      notice: "للتوجيه فقط: لا يستطيع Gamma AI تنفيذ الأوامر على حاسوبك. راجع الأوامر قبل استعمالها. لا تشارك كلمات المرور أو مفاتيح API.",
      checking: "جارٍ فحص الخدمة…", ready: "خدمة الذكاء الاصطناعي جاهزة", setup: "الخدمة غير مهيأة بعد",
      offline: "الخدمة غير متاحة", placeholder: "اسأل عن Linux أو Debian أو Moksha أو الحزم أو حل المشاكل…",
      send: "إرسال", clear: "محادثة جديدة", session: "محادثة مؤقتة · تُمسح عند مغادرة الصفحة أو تحديثها. يُستخدم تجزؤ مؤقت مشتق من عنوان IP للحد من الطلبات.",
      welcome: "مرحباً! أنا Gamma AI. اسألني عن Linux أو Debian أو حل المشاكل أو تطوير Gamma Linux. سأستخدم توثيق المشروع عندما يكون مرتبطاً بسؤالك.",
      you: "أنت", assistant: "Gamma AI", sources: "المراجع المستخدمة", copied: "تم النسخ", copy: "نسخ",
      working: "جارٍ التفكير…", empty: "اكتب سؤالك أولاً.", notConfigured: "لم يتم ربط محرك الذكاء الاصطناعي بعد. الواجهة جاهزة، لكن يجب نشر الخدمة وإعدادها.",
      requestFailed: "فشل الطلب. تحقق من إعدادات الخدمة وحاول مجدداً.",
      rate: "عدد الطلبات كبير. انتظر قليلاً ثم حاول مجدداً.",
      newChat: "تم مسح المحادثة."
    }
  };

  let language = ["ar", "fr"].includes(document.documentElement.lang) ? document.documentElement.lang : "en";
  let history = [];
  let cloudflareModels = [];
  let cloudflareDefaultModel = "@cf/google/gemma-4-26b-a4b-it";
  let modelCatalogReady = false;
  let activeRatePolicy = null;
  let settings = { mode: "auto", provider: "groq", model: cloudflareDefaultModel };
  try {
    const saved = JSON.parse(localStorage.getItem("gamma-ai-provider-settings") || "null");
    if (saved && ["auto", "manual", "fallback"].includes(saved.mode) &&
        ["groq", "cloudflare", "gemini"].includes(saved.provider)) {
      settings = { mode: saved.mode, provider: saved.provider,
        model: typeof saved.model === "string" ? saved.model : cloudflareDefaultModel };
    }
  } catch (_) {}
  let busy = false;
  function t(key) { return translations[language][key] || translations.en[key] || key; }

  function applyLanguage(next) {
    language = translations[next] ? next : "en";
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.getElementById("ai-subtitle").textContent = t("subtitle");
    document.getElementById("ai-quick-label").textContent = t("quickLabel");
    document.querySelectorAll("[data-ai-prompt-key]").forEach(button => { button.textContent = t(button.dataset.aiPromptKey); });
    document.getElementById("ai-heading").textContent = t("heading");
    document.getElementById("ai-brand-subtitle").textContent = t("brandSubtitle");
    document.getElementById("ai-back-link").textContent = t("back");
    document.getElementById("ai-footer-text").textContent = t("footer");
    document.getElementById("ai-notice").textContent = t("notice");
    input.placeholder = t("placeholder");
    send.setAttribute("aria-label", t("send"));
    clear.textContent = t("clear");
    document.getElementById("ai-session-note").textContent = t("session");
    const policyNode = document.getElementById("ai-rate-policy");
    if (policyNode && activeRatePolicy) {
      policyNode.textContent = language === "ar"
        ? "حد الطلبات: " + activeRatePolicy.perMinute + " في الدقيقة · " + activeRatePolicy.perHour + " في الساعة. الطلبات غير الصالحة لا تُحتسب."
        : language === "fr"
          ? "Limite : " + activeRatePolicy.perMinute + " requêtes/minute · " + activeRatePolicy.perHour + "/heure. Les requêtes invalides ne sont pas comptées."
          : "Rate limit: " + activeRatePolicy.perMinute + " requests/minute · " + activeRatePolicy.perHour + "/hour. Invalid requests do not count.";
    }
    langButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.aiLang === language)));
    applyProviderSettings();
    if (!busy && !endpoint) setStatus("setup", "error");
  }

  function saveSettings() {
    try { localStorage.setItem("gamma-ai-provider-settings", JSON.stringify(settings)); } catch (_) {}
  }

  function applyProviderSettings() {
    modeSelect.value = settings.mode;
    providerSelect.value = settings.provider;
    modeSelect.options[0].textContent = t("modeAuto");
    modeSelect.options[1].textContent = t("modeManual");
    modeSelect.options[2].textContent = t("modeFallback");
    document.getElementById("ai-mode-label").textContent = t("modeLabel");
    document.getElementById("ai-provider-label").textContent = t("providerLabel");
    document.getElementById("ai-model-label").textContent = t("modelLabel");
    providerSelect.disabled = settings.mode === "auto";
    const cloudflareRelevant = settings.mode !== "manual" || settings.provider === "cloudflare";
    modelRow.hidden = !cloudflareRelevant;
    modelSelect.disabled = !cloudflareRelevant || !modelCatalogReady;
    geminiWarning.hidden = settings.mode === "manual" && settings.provider !== "gemini";
    geminiWarning.textContent = t("geminiWarning");
    providerHelp.textContent = t(settings.mode === "auto" ? "autoHelp" :
      settings.mode === "manual" ? "manualHelp" : "fallbackHelp");
  }

  async function loadCloudflareModels(fallbackModel) {
    if (!endpoint) return;
    modelSelect.replaceChildren();
    const loading = document.createElement("option");
    loading.value = "";
    loading.textContent = t("catalogLoading");
    modelSelect.appendChild(loading);
    try {
      const response = await fetch(endpoint + "/models", { method: "GET" });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.models)) throw new Error("catalog_unavailable");
      cloudflareModels = data.models.filter(item => item && typeof item.id === "string" && item.id.startsWith("@cf/"));
      if (!cloudflareModels.length) throw new Error("catalog_empty");
      modelCatalogReady = true;
    } catch (_) {
      cloudflareModels = [];
      modelCatalogReady = false;
    }

    if (modelCount) modelCount.textContent = modelCatalogReady
      ? "Cloudflare model catalog: " + cloudflareModels.length + " models available"
      : "Cloudflare model catalog unavailable";
    modelSelect.replaceChildren();
    if (modelCatalogReady) {
      cloudflareModels.forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = (item.pinned ? "★ " : "") + (item.name || item.id) + " — " + item.id;
        modelSelect.appendChild(option);
      });
      const preferred = cloudflareModels.some(item => item.id === settings.model)
        ? settings.model
        : cloudflareModels.some(item => item.id === fallbackModel) ? fallbackModel : cloudflareModels[0].id;
      settings.model = preferred;
      modelSelect.value = preferred;
    } else {
      const option = document.createElement("option");
      option.value = fallbackModel || cloudflareDefaultModel;
      option.textContent = (fallbackModel || cloudflareDefaultModel) + " · " + t("catalogUnavailable");
      modelSelect.appendChild(option);
      settings.model = option.value;
    }
    saveSettings();
    applyProviderSettings();
  }

  modeSelect.addEventListener("change", () => {
    settings.mode = modeSelect.value;
    saveSettings();
    applyProviderSettings();
  });
  providerSelect.addEventListener("change", () => {
    settings.provider = providerSelect.value;
    saveSettings();
    applyProviderSettings();
  });
  modelSelect.addEventListener("change", () => {
    settings.model = modelSelect.value;
    saveSettings();
  });

  function setStatus(key, state) {
    statusText.textContent = t(key);
    statusDot.className = "ai-dot" + (state ? " " + state : "");
  }

  function appendTextWithCode(container, text) {
    const markdown = document.createElement("div");
    markdown.className = "ai-message-text";
    if (window.marked && window.DOMPurify) {
      const html = window.marked.parse(String(text || ""), { gfm: true, breaks: false });
      markdown.innerHTML = window.DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        ADD_ATTR: ["target", "rel"]
      });
      markdown.querySelectorAll("a[href]").forEach(link => {
        const href = link.getAttribute("href") || "";
        if (/^https?:\/\//i.test(href)) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        } else if (!href.startsWith("#") && !href.startsWith("mailto:")) {
          link.removeAttribute("href");
        }
      });
      markdown.querySelectorAll("pre").forEach(pre => {
        const code = pre.querySelector("code");
        const langClass = code ? Array.from(code.classList).find(name => name.startsWith("language-")) : "";
        const lang = langClass ? langClass.slice(9) : "code";
        const codeText = code ? code.textContent : pre.textContent;
        const wrapper = document.createElement("div");
        wrapper.className = "ai-code-block";
        const head = document.createElement("div");
        head.className = "ai-code-head";
        const label = document.createElement("span");
        label.textContent = lang;
        const copyButton = document.createElement("button");
        copyButton.className = "ai-copy";
        copyButton.type = "button";
        copyButton.textContent = t("copy");
        copyButton.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(codeText);
            copyButton.textContent = t("copied");
            window.setTimeout(() => { copyButton.textContent = t("copy"); }, 1200);
          } catch (_) { copyButton.textContent = "—"; }
        });
        head.append(label, copyButton);
        wrapper.append(head, pre.cloneNode(true));
        pre.replaceWith(wrapper);
      });
    } else {
      markdown.textContent = String(text || "");
    }
    container.appendChild(markdown);
  }

  function addMessage(role, content, sources) {
    const row = document.createElement("article");
    row.className = "ai-message " + role;
    const avatar = document.createElement("div");
    avatar.className = "ai-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = role === "user" ? "U" : "G";
    const body = document.createElement("div");
    body.className = "ai-message-content";
    const label = document.createElement("strong");
    label.className = "ai-message-label";
    label.textContent = role === "user" ? t("you") : t("assistant");
    const text = document.createElement("div");
    appendTextWithCode(text, content);
    body.append(label, text);
    row.append(avatar, body);
    chat.appendChild(row);

    if (Array.isArray(sources) && sources.length) {
      const box = document.createElement("div");
      box.className = "ai-sources";
      const heading = document.createElement("strong");
      heading.textContent = t("sources");
      box.appendChild(heading);
      sources.forEach(source => {
        if (!source || typeof source.url !== "string" || !/^https:\/\//.test(source.url)) return;
        const link = document.createElement("a");
        link.href = source.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = source.title || source.url;
        box.appendChild(link);
      });
      if (box.children.length > 1) chat.appendChild(box);
    }
    chat.scrollTop = chat.scrollHeight;
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }
  function clearError() {
    errorBox.textContent = "";
    errorBox.hidden = true;
  }

  async function checkHealth() {
    if (!endpoint) {
      setStatus("setup", "error");
      input.disabled = true;
      send.disabled = true;
      showError(t("notConfigured"));
      return;
    }
    setStatus("checking", "");
    try {
      const response = await fetch(endpoint + "/health", { method: "GET" });
      const data = await response.json();
      if (response.ok && data.status === "ready") {
        cloudflareDefaultModel = data.cloudflareModel || cloudflareDefaultModel;
        const policy = data.rateLimitPolicy || {};
        activeRatePolicy = Number.isFinite(policy.perMinute) && Number.isFinite(policy.perHour)
          ? { perMinute: policy.perMinute, perHour: policy.perHour }
          : null;
        const policyNode = document.getElementById("ai-rate-policy");
        if (policyNode) policyNode.hidden = !data.rateLimitConfigured || !activeRatePolicy;
        if (activeRatePolicy) applyLanguage(language);
        Object.keys(providerDots).forEach(name => {
          const available = !!(data.providers && data.providers[name]);
          const dot = providerDots[name];
          if (dot) { dot.classList.toggle("available", available); dot.classList.toggle("unavailable", !available); dot.title = name + (available ? " available" : " unavailable"); }
        });
        setStatus("ready", "ready");
        loadCloudflareModels(cloudflareDefaultModel);
        input.disabled = false;
        send.disabled = false;
        clearError();
      } else {
        setStatus("setup", "error");
        input.disabled = true;
        send.disabled = true;
        showError(t("notConfigured"));
      }
    } catch (_) {
      setStatus("offline", "error");
      input.disabled = true;
      send.disabled = true;
      showError(t("requestFailed"));
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || busy) {
      if (!question) showError(t("empty"));
      return;
    }
    if (!endpoint) {
      showError(t("notConfigured"));
      return;
    }
    clearError();
    addMessage("user", question);
    input.value = "";
    busy = true;
    input.disabled = true;
    send.disabled = true;
    send.textContent = "…";
    setStatus("working", "");
    // Match Worker limits: at most 12 messages, 4,000 chars per message,
    // and keep the serialized request comfortably below MAX_BODY_BYTES (20 KB).
    const MAX_HISTORY_MESSAGES = 12;
    const MAX_MESSAGE_CHARS = 4000;
    const MAX_HISTORY_CHARS = 14000;
    const recentHistory = [];
    let historyChars = 0;
    for (const item of history.slice(-11).reverse()) {
      if (!item || !["user", "model"].includes(item.role) || typeof item.content !== "string") continue;
      const content = item.content.slice(0, MAX_MESSAGE_CHARS);
      if (!content || historyChars + content.length > MAX_HISTORY_CHARS) continue;
      recentHistory.unshift({ role: item.role, content });
      historyChars += content.length;
    }
    const messages = recentHistory.concat([{ role: "user", content: question.slice(0, MAX_MESSAGE_CHARS) }])
      .slice(-MAX_HISTORY_MESSAGES);
    const requestStartedAt = Date.now();
    let responseStatus = null;
    try {
      const response = await fetch(endpoint + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
          mode: settings.mode,
          provider: settings.provider,
          model: settings.model
        })
      });
      responseStatus = response.status;
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 429) throw new Error(t("rate"));
        throw new Error(data.message || data.error || t("requestFailed"));
      }
      if (!data.reply || typeof data.reply !== "string") throw new Error(t("requestFailed"));
      // The Worker rejects any individual history item longer than 4,000 chars.
      history = messages.concat([{ role: "model", content: data.reply.slice(0, MAX_MESSAGE_CHARS) }])
        .slice(-(MAX_HISTORY_MESSAGES - 1));
      addMessage("assistant", data.reply, data.sources);
      const used = data.provider ? data.provider + (data.model ? " · " + data.model : "") : "";
      if (used) {
        const meta = document.createElement("div");
        meta.className = "ai-provider-result";
        meta.textContent = t("providerResult") + ": " + used;
        chat.appendChild(meta);
      }
      setStatus("ready", "ready");
    } catch (error) {
      const elapsedMs = Date.now() - requestStartedAt;
      const errorName = error && error.name ? error.name : "Error";
      const errorMessage = error && error.message ? error.message : t("requestFailed");
      const diagnostic = responseStatus === null
        ? "no HTTP response"
        : "HTTP " + responseStatus + " received";
      console.error("[Gamma AI] Chat request failed", {
        name: errorName,
        message: errorMessage,
        elapsedMs,
        httpStatus: responseStatus
      });
      input.value = question;
      if (responseStatus === 429 || (responseStatus !== null && responseStatus >= 400 && responseStatus < 500)) {
        showError(errorMessage + " [HTTP " + responseStatus + "]");
        setStatus("ready", "ready");
      } else {
        showError(errorMessage + " [" + errorName + "; " + diagnostic + "; " + elapsedMs + "ms]");
        setStatus("offline", "error");
      }
    } finally {
      busy = false;
      input.disabled = false;
      send.disabled = false;
      send.textContent = "➤";
      input.focus();
    }
  });

  clear.addEventListener("click", () => {
    history = [];
    chat.replaceChildren();
    addMessage("assistant", t("welcome"));
    clearError();
    chat.scrollTop = 0;
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  document.querySelectorAll("[data-ai-prompt]").forEach(button => {
    button.addEventListener("click", () => {
      input.value = button.dataset.aiPrompt || "";
      input.focus();
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });
  langButtons.forEach(button => button.addEventListener("click", () => applyLanguage(button.dataset.aiLang)));
  applyLanguage(language);
  applyProviderSettings();
  addMessage("assistant", t("welcome"));
  checkHealth();
})();
