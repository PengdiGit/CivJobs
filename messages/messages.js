(function () {
  const app = document.getElementById("app");
  const msg = document.getElementById("msg");
  let me = null;
  let active = null;

  async function call(action, data) {
    const r = await sb.rpc("chat", { p_action: action, p_data: data || {} });
    if (r.error) throw new Error(r.error.message || "Something went wrong.");
    return r.data;
  }
  function contextHtml(m) {
    if (!m.job) return "";
    const label = m.job.offer_kind === "counter" ? "Counteroffer from job" : m.job.offer_kind === "offer" ? "Application from job" : "Job";
    return `<a class="chat-context-link" href="${esc(pageHref("job", { id: m.job.id }))}">${label}: ${esc(m.job.title)}</a>`;
  }
  async function loadInbox() {
    const data = await call("inbox");
    const list = document.getElementById("chat-list");
    const rows = data.conversations || [];
    list.innerHTML = rows.length ? rows.map(c => `<a class="chat-item${active && active.userId === c.person?.id ? " on" : ""}" href="${esc(pageHref("messages", { c: c.id }))}" data-c="${esc(c.id)}">
      ${c.person ? avatarImg(c.person, 36) : ""}
      <div><b>${esc(userName(c.person))}</b>
      <div class="meta">${esc(c.last_message?.body || "")}</div></div>
    </a>`).join("") : `<p class="meta" style="padding:12px">No messages yet.</p>`;
  }
  async function openConversation(params) {
    const data = await call("open", params);
    active = { conversationId: data.conversation_id, userId: data.person?.id, person: data.person };
    document.getElementById("chat-layout").classList.add("chat-open");
    const box = document.getElementById("chat-messages");
    document.getElementById("chat-person").innerHTML = `${data.person ? avatarImg(data.person, 28) : ""}<span>${esc(userName(data.person))}</span>`;
    const discord = document.getElementById("chat-discord");
    discord.innerHTML = /^\d{15,22}$/.test(String(data.person?.discord_id || ""))
      ? `<a class="small" target="_blank" rel="noopener noreferrer" href="https://discord.com/users/${esc(data.person.discord_id)}">Discord</a>` : "";
    box.innerHTML = (data.messages || []).map(m => `<div class="chat-message${m.sender_id === me ? " mine" : ""}">${contextHtml(m)}<div class="chat-body">${m.deleted ? "Message deleted" : esc(m.body)}</div></div>`).join("");
    box.scrollTop = box.scrollHeight;
    const last = (data.messages || []).at(-1);
    if (last) await call("read", { conversation_id: data.conversation_id, last_id: last.id });
    await loadInbox();
  }
  async function boot() {
    const access = await guardCivJobs();
    if (!access) return;
    me = access.session.user.id;
    const messages = await sb.rpc("feature_access", { p_feature: "messages" });
    if (messages.error || !messages.data?.allowed) {
      app.innerHTML = `<section class="panel"><h1>Messages</h1><p>Messages are not available for this account yet.</p></section>`;
      return;
    }
    app.innerHTML = `<div class="chat-layout" id="chat-layout">
      <aside class="chat-sidebar"><div style="padding:12px"><h1 style="margin:0;font-size:1.2rem">Messages</h1></div><div class="chat-list" id="chat-list"></div></aside>
      <section class="chat-panel">
        <div class="chat-header"><button type="button" class="chat-back" id="chat-back">Back</button> <b id="chat-person">Conversation</b> <span id="chat-discord"></span></div>
        <div class="chat-messages" id="chat-messages"><p class="meta">Choose a conversation.</p></div>
        <form class="chat-compose" id="chat-form"><textarea id="chat-body" maxlength="2000" placeholder="Write a message"></textarea><button class="primary" type="submit">Send</button></form>
      </section>
    </div>`;
    document.getElementById("chat-back").onclick = () => {
      document.getElementById("chat-layout").classList.remove("chat-open");
      history.replaceState(null, "", pageHref("messages"));
    };
    document.getElementById("chat-list").onclick = e => {
      const link = e.target.closest("[data-c]");
      if (!link) return;
      e.preventDefault();
      history.replaceState(null, "", link.href);
      openConversation({ conversation_id: link.dataset.c }).catch(err => setMsg(msg, err.message, "err"));
    };
    document.getElementById("chat-form").onsubmit = async e => {
      e.preventDefault();
      if (!active) return;
      const body = document.getElementById("chat-body").value.trim();
      if (!body) return;
      const job = new URLSearchParams(location.search).get("job");
      try {
        await call("send", { conversation_id: active.conversationId, user_id: active.userId, body, job_id: job || undefined });
        document.getElementById("chat-body").value = "";
        await openConversation({ conversation_id: active.conversationId });
      } catch (err) { setMsg(msg, err.message, "err"); }
    };
    await loadInbox();
    const q = new URLSearchParams(location.search);
    if (q.get("c")) await openConversation({ conversation_id: q.get("c") });
    else if (q.get("to")) await openConversation({ user_id: q.get("to") });
    setInterval(() => {
      if (document.hidden || !active) return;
      openConversation({ conversation_id: active.conversationId }).catch(() => {});
    }, 4000);
  }
  boot().catch(e => setMsg(msg, e.message, "err"));
})();
