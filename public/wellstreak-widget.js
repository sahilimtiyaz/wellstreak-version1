(function () {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  var scriptEl = document.currentScript;
  if (!scriptEl) {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i -= 1) {
      if (scripts[i] && scripts[i].src && scripts[i].src.indexOf("wellstreak-widget.js") !== -1) {
        scriptEl = scripts[i];
        break;
      }
    }
  }

  if (!scriptEl) {
    return;
  }

  var companyId = scriptEl.getAttribute("data-company");
  var role = scriptEl.getAttribute("data-role") || "sales";
  var title = scriptEl.getAttribute("data-title") || "Well Streak AI";
  var widgetToken = scriptEl.getAttribute("data-token") || "";

  if (!companyId) {
    return;
  }

  var widgetOrigin;
  try {
    widgetOrigin = new URL(scriptEl.src, window.location.href).origin;
  } catch (_error) {
    widgetOrigin = window.location.origin;
  }

  var storageKey = "wellstreak-widget-customer-id";
  var customerId = localStorage.getItem(storageKey);
  if (!customerId) {
    customerId = "visitor-" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(storageKey, customerId);
  }

  var style = document.createElement("style");
  style.textContent =
    ".ws-widget-shell{position:fixed;right:20px;bottom:20px;z-index:2147483646;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
    ".ws-widget-btn{width:58px;height:58px;border-radius:999px;border:0;cursor:pointer;background:linear-gradient(135deg,#1EA7FF,#4FD1FF);color:#fff;font-weight:700;box-shadow:0 14px 34px rgba(30,167,255,.4)}" +
    ".ws-widget-panel{position:absolute;right:0;bottom:72px;width:min(360px,calc(100vw - 24px));height:520px;background:#0A0F1C;color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 22px 60px rgba(0,0,0,.5)}" +
    ".ws-widget-header{padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.1);background:linear-gradient(90deg,rgba(30,167,255,.24),rgba(79,209,255,.16));font-weight:700;font-size:13px}" +
    ".ws-widget-body{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px;background:#0b1326}" +
    ".ws-widget-msg{max-width:86%;padding:9px 10px;border-radius:10px;font-size:13px;line-height:1.4;word-break:break-word}" +
    ".ws-widget-msg-user{margin-left:auto;background:rgba(30,167,255,.24);border:1px solid rgba(79,209,255,.24)}" +
    ".ws-widget-msg-ai{margin-right:auto;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}" +
    ".ws-widget-foot{padding:10px;border-top:1px solid rgba(255,255,255,.1);display:flex;gap:8px;background:#0A0F1C}" +
    ".ws-widget-meta{padding:0 10px 10px;background:#0A0F1C}" +
    ".ws-widget-powered{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:rgba(255,255,255,.62);text-decoration:none}" +
    ".ws-widget-powered:hover{color:#9EE6FF}" +
    ".ws-widget-input{flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);color:#fff;border-radius:10px;padding:9px 10px;font-size:13px}" +
    ".ws-widget-send{border:0;border-radius:10px;padding:0 14px;background:linear-gradient(135deg,#1EA7FF,#4FD1FF);color:#fff;cursor:pointer;font-weight:700}" +
    ".ws-widget-typing{font-size:11px;color:rgba(255,255,255,.68);padding:0 12px 10px}";
  document.head.appendChild(style);

  var shell = document.createElement("div");
  shell.className = "ws-widget-shell";

  var button = document.createElement("button");
  button.type = "button";
  button.className = "ws-widget-btn";
  button.textContent = "AI";
  shell.appendChild(button);

  var panel = document.createElement("div");
  panel.className = "ws-widget-panel";
  panel.style.display = "none";

  var header = document.createElement("div");
  header.className = "ws-widget-header";
  header.textContent = title + " | Live Chat";

  var body = document.createElement("div");
  body.className = "ws-widget-body";

  var typing = document.createElement("div");
  typing.className = "ws-widget-typing";
  typing.style.display = "none";
  typing.textContent = "AI is typing...";

  var foot = document.createElement("div");
  foot.className = "ws-widget-foot";
  var meta = document.createElement("div");
  meta.className = "ws-widget-meta";
  var powered = document.createElement("a");
  powered.className = "ws-widget-powered";
  powered.href = widgetOrigin;
  powered.target = "_blank";
  powered.rel = "noreferrer";
  powered.textContent = "Powered by Well Streak AI";
  meta.appendChild(powered);

  var input = document.createElement("input");
  input.className = "ws-widget-input";
  input.placeholder = "Ask a question...";

  var send = document.createElement("button");
  send.type = "button";
  send.className = "ws-widget-send";
  send.textContent = "Send";

  foot.appendChild(input);
  foot.appendChild(send);

  panel.appendChild(header);
  panel.appendChild(body);
  panel.appendChild(typing);
  panel.appendChild(foot);
  panel.appendChild(meta);
  shell.appendChild(panel);

  document.body.appendChild(shell);

  function appendMessage(text, sender) {
    var msg = document.createElement("div");
    msg.className = "ws-widget-msg " + (sender === "user" ? "ws-widget-msg-user" : "ws-widget-msg-ai");
    msg.textContent = text;
    body.appendChild(msg);
    body.scrollTop = body.scrollHeight;
    return msg;
  }

  appendMessage("Hi, I am your Well Streak AI employee. How can I help today?", "ai");

  function setTyping(visible) {
    typing.style.display = visible ? "block" : "none";
  }

  async function streamReply(messageText) {
    var headers = {
      "Content-Type": "application/json",
      "x-company-id": companyId,
    };
    if (widgetToken) {
      headers["x-widget-token"] = widgetToken;
    }

    var response = await fetch(widgetOrigin + "/api/ai/stream", {
      method: "POST",
      headers: headers,
      body: JSON.stringify({
        platform: "webchat",
        employeeRole: role,
        customerIdentifier: customerId,
        message: messageText,
      }),
    });

    if (!response.ok || !response.body) {
      appendMessage("I could not process that request right now.", "ai");
      setTyping(false);
      return;
    }

    var aiMessage = appendMessage("", "ai");
    var reader = response.body.getReader();
    var decoder = new TextDecoder();
    var done = false;
    var combined = "";

    while (!done) {
      var chunk = await reader.read();
      done = chunk.done;
      if (chunk.value) {
        combined += decoder.decode(chunk.value, { stream: true });
        aiMessage.textContent = combined;
        body.scrollTop = body.scrollHeight;
      }
    }

    if (!combined.trim()) {
      aiMessage.textContent = "I need more context to answer accurately.";
    }
    setTyping(false);
  }

  async function sendMessage() {
    var value = (input.value || "").trim();
    if (!value) {
      return;
    }
    input.value = "";
    appendMessage(value, "user");
    setTyping(true);
    await streamReply(value);
  }

  button.addEventListener("click", function () {
    var open = panel.style.display !== "none";
    panel.style.display = open ? "none" : "flex";
  });

  send.addEventListener("click", function () {
    void sendMessage();
  });

  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      void sendMessage();
    }
  });
})();

