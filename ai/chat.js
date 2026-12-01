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

  const translations = {
    en: {
      subtitle: "A practical assistant for Linux and Gamma Linux.",
      heading: "Your Linux companion.", brandSubtitle: "Linux Knowledge Assistant · v0.1", back: "← Gamma Linux", footer: "Gamma AI is an experimental assistant. Verify important commands and consult the Gamma Linux source.",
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
      heading: "Votre compagnon Linux.", brandSubtitle: "Assistant de connaissances Linux · v0.1", back: "← Gamma Linux", footer: "Gamma AI est un assistant expérimental. Vérifiez les commandes importantes et consultez le code source de Gamma Linux.",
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
      heading: "رفيقك في عالم Linux.", brandSubtitle: "مساعد معرفة Linux · v0.1", back: "← Gamma Linux", footer: "Gamma AI مساعد تجريبي. تحقّق من الأوامر المهمة وراجع الشيفرة المصدرية لـ Gamma Linux.",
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
  let busy = false;
  function t(key) { return translations[language][key] || translations.en[key] || key; }

  function applyLanguage(next) {
    language = translations[next] ? next : "en";
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.getElementById("ai-subtitle").textContent = t("subtitle");
    document.getElementById("ai-heading").textContent = t("heading");
    document.getElementById("ai-brand-subtitle").textContent = t("brandSubtitle");
    document.getElementById("ai-back-link").textContent = t("back");
    document.getElementById("ai-footer-text").textContent = t("footer");
    document.getElementById("ai-notice").textContent = t("notice");
    input.placeholder = t("placeholder");
    send.setAttribute("aria-label", t("send"));
    clear.textContent = t("clear");
    document.getElementById("ai-session-note").textContent = t("session");
    langButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.aiLang === language)));
    if (!busy && !endpoint) setStatus("setup", "error");
  }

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
        if (/^https?:\\/\\//i.test(href)) {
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
        setStatus("ready", "ready");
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
    const messages = history.slice(-10).concat([{ role: "user", content: question }]);
    try {
      const response = await fetch(endpoint + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages })
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 429) throw new Error(t("rate"));
        throw new Error(data.message || t("requestFailed"));
      }
      if (!data.reply || typeof data.reply !== "string") throw new Error(t("requestFailed"));
      history = messages.concat([{ role: "model", content: data.reply }]).slice(-10);
      addMessage("assistant", data.reply, data.sources);
      setStatus("ready", "ready");
    } catch (error) {
      showError(error.message || t("requestFailed"));
      setStatus("offline", "error");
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
  langButtons.forEach(button => button.addEventListener("click", () => applyLanguage(button.dataset.aiLang)));
  applyLanguage(language);
  addMessage("assistant", t("welcome"));
  checkHealth();
})();
