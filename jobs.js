(function () {
  const page = document.body.dataset.page;
  const app = document.getElementById("app");
  const msg = document.getElementById("msg");

  const CATEGORY_ITEM = {
    building: "oak_planks",
    redstone: "redstone",
    farming: "wheat",
    mining: "iron_pickaxe",
    transport: "compass",
    schematics: "filled_map",
    combat: "iron_sword",
    other: "chest"
  };

  function jobHref(id) { return pageHref("job", { id }); }
  function serviceHref(id) { return pageHref("service", { id }); }
  function profileHref(person) {
    return pageHref("profile", person?.username ? { u: person.username } : { id: person?.id || "" });
  }
  function durationText(job) {
    if (job.duration === "custom" && job.deadline) return "Due " + job.deadline;
    return DURATION_LABEL[job.duration] || job.duration;
  }
  function categoryIcon(category) {
    const item = CATEGORY_ITEM[category] || "chest";
    return `<span class="slot card"><img class="job-icon" src="/img/items/${item}.png" alt=""></span>`;
  }
  function ownerChip(person) {
    if (!person) return `<span class="meta">Unknown</span>`;
    return `<a class="owner-chip" href="${esc(profileHref(person))}">${avatarImg(person, 22)}<span>${esc(userName(person))}</span></a>`;
  }
  function jobCard(job) {
    return `<a class="card job-card shop-card" href="${esc(jobHref(job.id))}">
      <div class="cardrow">${categoryIcon(job.category)}<div class="grow">
        <div class="row"><span class="tag">${job.kind === "commission" ? "Commission" : "Long-term job"}</span><span class="tag">${esc(categoryLabel(job.category))}</span>${job.commission_type && job.commission_type !== "general" ? `<span class="tag">${esc(job.commission_type)}</span>` : ""}</div>
        <div class="title">${esc(job.title)}</div>
        <div class="meta meta-line">${esc(job.city || "Any city")} · ${esc(durationText(job))} · ${esc(payLabel(job.payment_method))}</div>
        <div class="meta meta-line owner-line">${ownerChip(job.poster)}</div>
        <div>${dia(job.pay)}${job.pay_note ? ` <span class="meta">${esc(job.pay_note)}</span>` : ""}</div>
      </div></div>
    </a>`;
  }
  function serviceCard(service) {
    return `<a class="card job-card shop-card" href="${esc(serviceHref(service.id))}">
      <div class="cardrow">${categoryIcon(service.category)}<div class="grow">
        <div class="row"><span class="tag">Service</span><span class="tag">${esc(categoryLabel(service.category))}</span></div>
        <div class="title">${esc(service.title)}</div>
        <div class="meta meta-line">${esc(service.city || "Any city")}</div>
        <div class="meta meta-line owner-line">${ownerChip(service.worker)}</div>
        <div>${dia(service.price_min)} – ${dia(service.price_max)}</div>
      </div></div>
    </a>`;
  }
  function personCard(p) {
    const person = p.person || {};
    return `<a class="card job-card shop-card" href="${esc(profileHref(person))}">
      <div class="cardrow"><span class="slot card">${avatarImg(person, 96).replace('class="avatar"', 'class="avatar job-face"')}</span><div class="grow">
        <div class="title">${esc(userName(person))}</div>
        <div class="meta meta-line">${esc(p.headline || "Job profile")}</div>
        <div class="meta meta-line">${esc(p.city || "Any city")}${p.nation ? " · " + esc(p.nation) : ""}</div>
        <div class="meta meta-line">${p.rating_count ? esc(String(p.rating_avg)) + " from " + p.rating_count + " reviews" : "No reviews yet"} · ${esc(String(p.completed_count || 0))} completed</div>
      </div></div>
    </a>`;
  }
  function shopCard(shop) {
    const n = (shop.listings || []).length;
    const icon = shop.icon_path
      ? publicUrl(shop.icon_path)
      : CIVSHOPS_PUBLIC + "/Minecraft_Items/" + encodeURIComponent(shop.icon_item || "chest") + ".png";
    const href = CIVSHOPS_PUBLIC + "/shops/?id=" + encodeURIComponent(shop.id);
    return `<a class="card shop-card" href="${esc(href)}">
      <div class="cardrow"><span class="slot card"><img class="shopicon" src="${esc(icon)}" alt=""></span><div class="grow">
        <div class="title">${esc(shop.name || "Shop")}</div>
        <div class="meta meta-line">${n} listing${n === 1 ? "" : "s"}</div>
        <div class="meta meta-line">${esc([shop.city, shop.nation].filter(Boolean).join(" · ") || "No location")}</div>
      </div></div>
    </a>`;
  }

  function boardCopy(tab) {
    if (tab === "services") return { eyebrow: "Services", title: "Find a service", sub: "Hire someone who already offers the work you need. Press / to focus search.", heading: "All services" };
    if (tab === "profiles") return { eyebrow: "People", title: "Find a worker", sub: "Browse job profiles, ratings, and completed work. Press / to focus search.", heading: "All people" };
    return { eyebrow: "Board", title: "Find work", sub: "Search jobs and commissions by title, category, or city. Press / to focus search.", heading: "All listings" };
  }

  function homeBoardHtml(tab) {
    const copy = boardCopy(tab);
    const chips = tab === "board"
      ? `<button type="button" class="chip-btn" data-chip="kind" data-value="">Jobs and commissions</button>
         <button type="button" class="chip-btn" data-chip="kind" data-value="job">Long-term jobs</button>
         <button type="button" class="chip-btn" data-chip="kind" data-value="commission">Commissions</button>
         <button type="button" class="chip-btn" data-chip="payment" data-value="wallet">Wallet pay</button>
         <button type="button" class="chip-btn" data-chip="payment" data-value="physical">Physical pay</button>`
      : tab === "services"
        ? CATEGORIES.map(c => `<button type="button" class="chip-btn" data-chip="category" data-value="${c}">${esc(categoryLabel(c))}</button>`).join("")
        : "";
    return `<header class="find-board">
      <div class="find-board-top">
        <div class="find-hero-copy">
          <span class="find-eyebrow">${copy.eyebrow}</span>
          <h1>${copy.title}</h1>
          <p class="sub">${copy.sub}</p>
          <p class="find-guides"><a href="${pageHref("guides")}">Guides</a> for finding work, posting, applying, and the wallet.</p>
        </div>
        <div class="find-board-side">
          <a class="btn-post" href="${pageHref("post")}">Post</a>
        </div>
      </div>
      <div class="stickybar find-board-search">
        <div class="find-command-row">
          <input type="search" id="q" aria-label="Search" placeholder="${tab === "profiles" ? "Username or skill" : "Title, category, or city"}" autocomplete="off">
          <button class="primary" id="go" type="button">Search</button>
          <span class="find-sort"><span class="meta">Sort</span>
            <select id="sort" aria-label="Sort results">
              <option value="newest">Newest</option>
              ${tab === "board" ? `<option value="pay">Highest pay</option>` : ""}
              ${tab === "services" ? `<option value="price">Lowest price</option>` : ""}
              ${tab === "profiles" ? `<option value="rating">Highest rating</option>` : ""}
            </select>
          </span>
          <button type="button" class="find-filter-btn" id="filter-open" aria-haspopup="dialog" aria-controls="filter-overlay">
            <span>Filters</span><span class="find-filter-badge" id="filter-badge" hidden>0</span>
          </button>
        </div>
        <p class="find-active-filters meta" id="active-filters" hidden></p>
        <div class="find-quick-chips" id="quick-chips">${chips}</div>
      </div>
    </header>
    <section class="find-results">
      <div class="find-results-head"><h2 id="heading">${copy.heading}</h2></div>
      <p class="find-result-count meta" id="result-count" hidden></p>
      <div class="job-list find-cards" id="list"><p class="meta">Loading…</p></div>
    </section>
    <div class="find-overlay" id="filter-overlay" hidden>
      <div class="find-overlay-backdrop" data-close-filters tabindex="-1"></div>
      <div class="find-overlay-panel" role="dialog" aria-modal="true" aria-labelledby="filter-title">
        <div class="find-overlay-head">
          <h2 id="filter-title">Filters</h2>
          <button type="button" data-close-filters aria-label="Close filters">Close</button>
        </div>
        <div class="filter-group"><span class="meta">Category</span><input id="category" placeholder="Building" data-category></div>
        <div class="filter-group"><span class="meta">City</span><input id="city" placeholder="Any city"></div>
        ${tab === "board" ? `<div class="filter-group"><span class="meta">Listing type</span>
          <select id="kind"><option value="">Jobs and commissions</option><option value="job">Long-term jobs</option><option value="commission">Commissions</option></select></div>
          <div class="filter-group"><span class="meta">Payment</span>
          <select id="payment"><option value="">Any payment</option><option value="wallet">Wallet</option><option value="physical">Physical</option></select></div>
          <div class="filter-group"><span class="meta">Minimum pay</span><input id="min" inputmode="decimal" placeholder="Min pay"></div>` : ""}
        ${tab === "profiles" ? `<div class="filter-group"><span class="meta">Minimum rating</span><input id="min-rating" inputmode="decimal" placeholder="0 to 5"></div>` : ""}
        <div class="row" style="margin-top:8px">
          <button type="button" id="clear-filters">Clear filters</button>
          <button type="button" class="primary" data-close-filters>Done</button>
        </div>
      </div>
    </div>`;
  }

  function filterState() {
    return {
      q: (document.getElementById("q")?.value || "").trim(),
      category: categoryValue(document.getElementById("category") || { value: "", dataset: {} }),
      city: (document.getElementById("city")?.value || "").trim(),
      kind: document.getElementById("kind")?.value || "",
      payment: document.getElementById("payment")?.value || "",
      min_pay: (document.getElementById("min")?.value || "").trim(),
      min_rating: (document.getElementById("min-rating")?.value || "").trim(),
      sort: document.getElementById("sort")?.value || "newest"
    };
  }
  function activeFilterCount(f, tab) {
    let n = 0;
    if (f.category) n++;
    if (f.city) n++;
    if (tab === "board" && f.kind) n++;
    if (tab === "board" && f.payment) n++;
    if (tab === "board" && f.min_pay) n++;
    if (tab === "profiles" && f.min_rating) n++;
    return n;
  }
  function paintFilterChrome(tab) {
    const f = filterState();
    const n = activeFilterCount(f, tab);
    const badge = document.getElementById("filter-badge");
    const btn = document.getElementById("filter-open");
    if (badge) {
      badge.hidden = !n;
      badge.textContent = String(n);
    }
    if (btn) btn.classList.toggle("has-filters", n > 0);
    const bits = [];
    if (f.category) bits.push(categoryLabel(f.category));
    if (f.city) bits.push(f.city);
    if (f.kind) bits.push(f.kind === "job" ? "Long-term jobs" : "Commissions");
    if (f.payment) bits.push(f.payment === "wallet" ? "Wallet pay" : "Physical pay");
    if (f.min_pay) bits.push("Min " + f.min_pay);
    if (f.min_rating) bits.push("Rating " + f.min_rating + "+");
    const line = document.getElementById("active-filters");
    if (line) {
      line.hidden = !bits.length;
      line.textContent = bits.length ? "Filters: " + bits.join(" · ") : "";
    }
    document.querySelectorAll("[data-chip]").forEach(chip => {
      const key = chip.dataset.chip;
      const value = chip.dataset.value;
      const on = key === "kind" ? f.kind === value : key === "payment" ? f.payment === value : f.category === value;
      chip.classList.toggle("on", !!on && (value !== "" || key === "kind"));
      if (key === "kind" && value === "") chip.classList.toggle("on", !f.kind);
    });
  }

  async function bootHome() {
    const params = new URLSearchParams(location.search);
    let tab = params.get("tab") || "board";
    if (tab === "jobs" || tab === "commissions") tab = "board";
    document.body.classList.add("find-page");
    app.innerHTML = homeBoardHtml(tab);
    const cat = document.getElementById("category");
    const city = document.getElementById("city");
    if (cat) bindCategoryField(cat);
    if (city) bindSuggestions(city, () => (window.CIVMC_PLACES && CIVMC_PLACES.cities) || []);

    function openFilters() {
      const overlay = document.getElementById("filter-overlay");
      overlay.hidden = false;
      document.body.classList.add("find-filters-open");
    }
    function closeFilters() {
      const overlay = document.getElementById("filter-overlay");
      overlay.hidden = true;
      document.body.classList.remove("find-filters-open");
    }

    async function reload() {
      const f = filterState();
      const list = document.getElementById("list");
      paintFilterChrome(tab);
      try {
        if (tab === "services") {
          const data = await civjobs("services", f);
          let rows = data.services || [];
          if (f.city) rows = rows.filter(s => String(s.city || "").toLowerCase() === f.city.toLowerCase());
          if (f.sort === "price") rows = rows.slice().sort((a, b) => Number(a.price_min) - Number(b.price_min));
          document.getElementById("result-count").hidden = false;
          document.getElementById("result-count").textContent = rows.length + " service" + (rows.length === 1 ? "" : "s");
          list.innerHTML = rows.length ? rows.map(serviceCard).join("") : `<p class="meta">No services match.</p>`;
        } else if (tab === "profiles") {
          const data = await civjobs("profiles", { q: f.q });
          let rows = data.profiles || [];
          if (f.category) rows = rows.filter(p => (p.specialties || []).some(s => String(s).toLowerCase() === categoryLabel(f.category).toLowerCase() || String(s).toLowerCase() === f.category));
          if (f.city) rows = rows.filter(p => String(p.city || "").toLowerCase() === f.city.toLowerCase());
          if (f.min_rating) rows = rows.filter(p => Number(p.rating_avg || 0) >= Number(f.min_rating));
          if (f.sort === "rating") rows = rows.slice().sort((a, b) => Number(b.rating_avg || 0) - Number(a.rating_avg || 0));
          document.getElementById("result-count").hidden = false;
          document.getElementById("result-count").textContent = rows.length + " profile" + (rows.length === 1 ? "" : "s");
          list.innerHTML = rows.length ? rows.map(personCard).join("") : `<p class="meta">No job profiles yet.</p>`;
        } else {
          const data = await civjobs("board", f);
          let rows = data.jobs || [];
          if (f.sort === "pay") rows = rows.slice().sort((a, b) => Number(b.pay) - Number(a.pay));
          document.getElementById("result-count").hidden = false;
          document.getElementById("result-count").textContent = rows.length + " listing" + (rows.length === 1 ? "" : "s");
          list.innerHTML = rows.length ? rows.map(jobCard).join("") : `<p class="meta">No listings match.</p>`;
        }
      } catch (e) { setMsg(msg, e.message, "err"); }
    }

    document.getElementById("go").onclick = () => reload();
    document.getElementById("q").addEventListener("keydown", e => { if (e.key === "Enter") reload(); });
    document.getElementById("sort").onchange = () => reload();
    document.getElementById("filter-open").onclick = openFilters;
    document.getElementById("filter-overlay").onclick = e => {
      if (e.target.closest("[data-close-filters]")) { closeFilters(); reload(); }
    };
    document.getElementById("clear-filters").onclick = () => {
      ["category", "city", "kind", "payment", "min", "min-rating"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
      });
      reload();
    };
    ["category", "city", "min", "min-rating"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", () => reload());
    });
    ["kind", "payment"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", () => reload());
    });
    document.getElementById("quick-chips").onclick = e => {
      const chip = e.target.closest("[data-chip]");
      if (!chip) return;
      const key = chip.dataset.chip;
      const value = chip.dataset.value;
      if (key === "kind") document.getElementById("kind").value = document.getElementById("kind").value === value ? "" : value;
      if (key === "payment") document.getElementById("payment").value = document.getElementById("payment").value === value ? "" : value;
      if (key === "category") {
        const input = document.getElementById("category");
        input.value = input.dataset.category === value ? "" : categoryLabel(value);
        input.dataset.category = input.dataset.category === value ? "" : value;
      }
      reload();
    };
    document.addEventListener("keydown", e => {
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) {
        e.preventDefault();
        document.getElementById("q").focus();
      }
      if (e.key === "Escape") closeFilters();
    });
    await reload();
  }

  function applicationHtml(job, appn, meId) {
    const mine = appn.worker && appn.worker.id === meId;
    const employer = job.mine;
    const buttons = [];
    if (appn.status === "pending" && (mine || employer)) {
      buttons.push(`<button type="button" class="small" data-act="counter" data-id="${appn.id}" data-rev="${appn.revision}">Counter</button>`);
    }
    if (appn.status === "pending" && appn.proposed_by !== meId && (mine || employer)) {
      buttons.push(`<button type="button" class="small primary" data-act="accept" data-id="${appn.id}" data-rev="${appn.revision}">Accept</button>`);
    }
    if (appn.status === "pending" && mine) buttons.push(`<button type="button" class="small" data-act="withdraw" data-id="${appn.id}" data-rev="${appn.revision}">Withdraw</button>`);
    if (appn.status === "accepted" && mine) buttons.push(`<button type="button" class="small primary" data-act="mark_done" data-id="${appn.id}" data-rev="${appn.revision}">Mark done</button>`);
    if (appn.status === "accepted" && employer) buttons.push(`<button type="button" class="small primary" data-act="complete" data-id="${appn.id}" data-rev="${appn.revision}">Confirm done</button>`);
    if (["pending", "accepted"].includes(appn.status) && (mine || employer)) {
      buttons.push(`<button type="button" class="small" data-act="${appn.status === "accepted" ? "request_cancel" : "cancel"}" data-id="${appn.id}" data-rev="${appn.revision}">Cancel</button>`);
    }
    if (appn.status === "completed") buttons.push(`<button type="button" class="small" data-act="review" data-id="${appn.id}">Review</button>`);
    return `<article class="card">
      <div class="person-line">${appn.worker ? avatarImg(appn.worker, 28) : ""}<div><b>${esc(userName(appn.worker))}</b> · ${esc(appn.status)} · ${dia(appn.price)}</div></div>
      ${appn.message ? `<p>${esc(appn.message)}</p>` : ""}
      <div class="row">${buttons.join("")}</div>
      <form class="inline-form" data-counter-form="${appn.id}" data-rev="${appn.revision}" hidden>
        <label>New price in diamonds <input name="price" inputmode="decimal" value="${esc(String(appn.price))}" required></label>
        <label>Optional message <textarea name="message" maxlength="500"></textarea></label>
        <button class="primary" type="submit">Send counteroffer</button>
      </form>
      <form class="inline-form" data-review-form="${appn.id}" hidden>
        <label>Rating <select name="rating"><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option></select></label>
        <label>Short review <textarea name="body" maxlength="500"></textarea></label>
        <button class="primary" type="submit">Post review</button>
      </form>
    </article>`;
  }

  async function bootJob(access) {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) { app.innerHTML = `<p>Missing listing.</p>`; return; }
    const data = await civjobs("get_job", { id });
    const job = data.job;
    const meId = access.session.user.id;
    const comments = data.comments || [];
    app.innerHTML = `
      <p><a class="back" href="${pageHref("home")}">Back to board</a></p>
      <div class="detail-grid">
        <section class="panel">
          <div class="row"><span class="tag">${job.kind === "commission" ? "Commission" : "Long-term job"}</span><span class="tag">${esc(job.status)}</span><span class="tag">${esc(categoryLabel(job.category))}</span>${job.commission_type && job.commission_type !== "general" ? `<span class="tag">${esc(job.commission_type)}</span>` : ""}</div>
          <div class="person-line" style="margin:10px 0">${categoryIcon(job.category)}<div><h1 style="margin:0">${esc(job.title)}</h1><p class="meta" style="margin:4px 0 0">Posted by ${ownerChip(job.poster)}</p></div></div>
          <p>${esc(job.description || "No description.")}</p>
          <div class="row">
            <button type="button" id="save-job">${job.saved ? "Saved" : "Save"}</button>
            ${job.poster && !job.mine ? `<a class="small" href="${pageHref("messages", { to: job.poster.id, job: job.id })}">Message employer</a>` : ""}
            ${job.poster?.discord_id ? `<a class="small" href="https://discord.com/users/${esc(job.poster.discord_id)}" target="_blank" rel="noopener noreferrer">Discord</a>` : ""}
            ${job.mine && job.status === "open" ? `<button type="button" id="close-job">Close listing</button>` : ""}
          </div>
        </section>
        <aside class="panel">
          <span class="page-eyebrow">Pay</span>
          <p>${dia(job.pay)}${job.pay_note ? ` <span class="meta">${esc(job.pay_note)}</span>` : ""}</p>
          <div class="fact-list">
            <div><span class="meta">Payment</span><b>${esc(payLabel(job.payment_method))}</b></div>
            <div><span class="meta">Where</span><b>${esc(job.city || "Any city")}</b></div>
            <div><span class="meta">Length</span><b>${esc(durationText(job))}</b></div>
            <div><span class="meta">Applications</span><b>${esc(String(job.application_count || 0))}</b></div>
          </div>
          ${!job.mine && job.status === "open" ? `<form class="stack" id="apply-form" style="margin-top:12px">
            <h2 style="margin-top:8px">Apply</h2>
            <p class="meta">${job.payment_method === "wallet" ? "Wallet diamonds are held when the employer accepts you, and paid when they confirm the work." : "The employer pays you with diamonds in game."}</p>
            <label>Your price in diamonds <input name="price" inputmode="decimal" value="${esc(String(job.pay))}" required></label>
            <label>Optional message <textarea name="message" maxlength="500" placeholder="This is sent through messages and marked as coming from the job."></textarea></label>
            <button class="primary" type="submit">Send application</button>
          </form>` : ""}
        </aside>
      </div>
      <h2>Applications</h2>
      <div class="job-list" id="apps">${(data.applications || []).map(a => applicationHtml(job, a, meId)).join("") || `<p class="meta">No applications to show.</p>`}</div>
      <h2>Comments</h2>
      <div class="panel" id="comments">${comments.map(c => `<div class="comment"><div class="person-line">${c.author ? avatarImg(c.author, 22) : ""}<b>${esc(userName(c.author))}</b></div> <span class="meta">${esc(when(c.created_at))}</span><p>${esc(c.body)}</p></div>`).join("") || `<p class="meta">No comments yet.</p>`}</div>
      <form class="panel stack" id="comment-form" style="margin-top:10px">
        <label>Add a comment <textarea name="body" maxlength="500" required></textarea></label>
        <button class="primary" type="submit">Post comment</button>
      </form>`;
    document.getElementById("save-job").onclick = async () => {
      await civjobs(job.saved ? "unsave" : "save", { target_kind: "job", target_id: job.id });
      bootJob(access);
    };
    const closeBtn = document.getElementById("close-job");
    if (closeBtn) closeBtn.onclick = async () => {
      if (!confirm("Close this listing?")) return;
      await civjobs("close_job", { id: job.id });
      bootJob(access);
    };
    const form = document.getElementById("apply-form");
    if (form) form.onsubmit = async e => {
      e.preventDefault();
      try {
        await civjobs("apply", { job_id: job.id, price: form.price.value.trim(), message: form.message.value.trim() });
        bootJob(access);
      } catch (err) { setMsg(msg, err.message, "err"); }
    };
    document.getElementById("apps").onclick = async e => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "counter") {
        const formEl = document.querySelector(`[data-counter-form="${btn.dataset.id}"]`);
        if (formEl) formEl.hidden = !formEl.hidden;
        return;
      }
      if (act === "review") {
        const formEl = document.querySelector(`[data-review-form="${btn.dataset.id}"]`);
        if (formEl) formEl.hidden = !formEl.hidden;
        return;
      }
      const payload = { application_id: btn.dataset.id, revision: btn.dataset.rev };
      try {
        if (act === "complete") {
          if (!confirm(job.payment_method === "wallet" ? "Confirm the work and release the held diamonds?" : "Confirm the work is done and that you paid in game?")) return;
        } else if (act === "cancel" || act === "request_cancel") {
          if (!confirm("Continue with cancellation?")) return;
        }
        await civjobs(act, payload);
        bootJob(access);
      } catch (err) { setMsg(msg, err.message, "err"); }
    };
    document.getElementById("apps").onsubmit = async e => {
      const formEl = e.target;
      if (!(formEl instanceof HTMLFormElement)) return;
      e.preventDefault();
      try {
        if (formEl.dataset.counterForm) {
          await civjobs("counter", { application_id: formEl.dataset.counterForm, revision: formEl.dataset.rev, price: formEl.price.value.trim(), message: formEl.message.value.trim() });
        } else if (formEl.dataset.reviewForm) {
          await civjobs("review", { application_id: formEl.dataset.reviewForm, rating: formEl.rating.value, body: formEl.body.value.trim() });
        }
        bootJob(access);
      } catch (err) { setMsg(msg, err.message, "err"); }
    };
    document.getElementById("comment-form").onsubmit = async e => {
      e.preventDefault();
      try {
        await civjobs("comment", { job_id: job.id, body: e.target.body.value.trim() });
        bootJob(access);
      } catch (err) { setMsg(msg, err.message, "err"); }
    };
  }

  async function bootPost() {
    app.innerHTML = `<header class="page-hero"><span class="page-eyebrow">CivJobs</span><h1>Post a listing</h1><p class="sub">Choose a long-term job, a commission, or a service other players can hire.</p></header>
      <div class="tabs"><button type="button" data-post="job" class="on">Long-term job</button><button type="button" data-post="commission">Commission</button><button type="button" data-post="service">Service</button></div>
      <form class="panel stack" id="post-form"></form>`;
    const form = document.getElementById("post-form");
    let mode = "job";
    function paint() {
      document.querySelectorAll("[data-post]").forEach(b => b.classList.toggle("on", b.dataset.post === mode));
      if (mode === "service") {
        form.innerHTML = `
          <label>Title <input name="title" maxlength="120" required></label>
          <label>Category <input name="category" required placeholder="Building"></label>
          <label>City <input name="city" placeholder="Any city"></label>
          <label>Lowest price <input name="price_min" inputmode="decimal" required></label>
          <label>Highest price <input name="price_max" inputmode="decimal" required></label>
          <label>Description <textarea name="description" maxlength="2000"></textarea></label>
          <button class="primary" type="submit">Post service</button>`;
      } else {
        form.innerHTML = `
          <label>Title <input name="title" maxlength="120" required></label>
          ${mode === "commission" ? `<label>Commission type <select name="commission_type"><option value="general">General commission</option><option value="schematic">Schematic</option><option value="bounty">Bounty</option></select></label>` : ""}
          <label>Category <input name="category" required placeholder="Building"></label>
          <label>City <input name="city" placeholder="Any city"></label>
          <label>Nation <input name="nation" placeholder="Optional"></label>
          <label>Pay in diamonds <input name="pay" inputmode="decimal" required></label>
          <label>Pay note <input name="pay_note" maxlength="80" placeholder="Optional, such as per week"></label>
          <label>How long <select name="duration"><option value="one_day">One day</option><option value="few_days">A few days</option><option value="one_week">One week</option><option value="ongoing">Ongoing</option><option value="custom">Specific deadline</option></select></label>
          <label>Deadline <input name="deadline" type="date"></label>
          <div class="choice">
            <label><input type="radio" name="payment_method" value="wallet" required><span><b>Wallet</b><span class="meta"> Diamonds are held when you accept a worker, and paid when you confirm the work.</span></span></label>
            <label><input type="radio" name="payment_method" value="physical" required><span><b>Physical diamonds</b><span class="meta"> You pay the worker with diamonds in game.</span></span></label>
          </div>
          <label>Description <textarea name="description" maxlength="2000"></textarea></label>
          <button class="primary" type="submit">Post listing</button>`;
      }
      bindCategoryField(form.category);
      if (window.bindPlaceFields && form.nation && form.city) bindPlaceFields(form.nation, form.city);
      else if (form.city) bindSuggestions(form.city, () => (CIVMC_PLACES && CIVMC_PLACES.cities) || []);
    }
    document.querySelector(".tabs").onclick = e => {
      const btn = e.target.closest("[data-post]");
      if (!btn) return;
      mode = btn.dataset.post;
      paint();
    };
    form.onsubmit = async e => {
      e.preventDefault();
      try {
        if (mode === "service") {
          const data = await civjobs("create_service", {
            title: form.title.value, category: categoryValue(form.category), city: form.city.value,
            price_min: form.price_min.value, price_max: form.price_max.value, description: form.description.value
          });
          location.href = serviceHref(data.service.id);
        } else {
          const data = await civjobs("create_job", {
            kind: mode, commission_type: form.commission_type ? form.commission_type.value : "",
            title: form.title.value, category: categoryValue(form.category), city: form.city.value,
            nation: form.nation.value, pay: form.pay.value, pay_note: form.pay_note.value,
            duration: form.duration.value, deadline: form.deadline.value,
            payment_method: form.payment_method.value, description: form.description.value
          });
          location.href = jobHref(data.job.id);
        }
      } catch (err) { setMsg(msg, err.message, "err"); }
    };
    paint();
  }

  async function bootService(access) {
    const id = new URLSearchParams(location.search).get("id");
    const data = await civjobs("get_service", { id });
    const s = data.service;
    app.innerHTML = `<p><a class="back" href="${pageHref("home", { tab: "services" })}">Back to services</a></p>
      <div class="detail-grid">
        <section class="panel">
          <div class="row"><span class="tag">Service</span><span class="tag">${esc(categoryLabel(s.category))}</span></div>
          <div class="person-line" style="margin:10px 0">${categoryIcon(s.category)}<div><h1 style="margin:0">${esc(s.title)}</h1><p class="meta" style="margin:4px 0 0">${ownerChip(s.worker)} · ${esc(s.city || "Any city")}</p></div></div>
          <p>${esc(s.description || "No description.")}</p>
          <div class="row">
            <button type="button" id="save-service">${s.saved ? "Saved" : "Save"}</button>
            ${s.worker && !s.mine ? `<a class="primary" href="${pageHref("messages", { to: s.worker.id })}">Message</a>` : ""}
            ${s.worker?.discord_id ? `<a class="small" href="https://discord.com/users/${esc(s.worker.discord_id)}" target="_blank" rel="noopener noreferrer">Discord</a>` : ""}
            ${s.mine && s.status === "open" ? `<button type="button" id="close-service">Close service</button>` : ""}
          </div>
        </section>
        <aside class="panel">
          <span class="page-eyebrow">Price</span>
          <p>${dia(s.price_min)} – ${dia(s.price_max)}</p>
          <div class="fact-list">
            <div><span class="meta">Worker</span><b>${esc(userName(s.worker))}</b></div>
            <div><span class="meta">Where</span><b>${esc(s.city || "Any city")}</b></div>
          </div>
        </aside>
      </div>`;
    document.getElementById("save-service").onclick = async () => {
      await civjobs(s.saved ? "unsave" : "save", { target_kind: "service", target_id: s.id });
      bootService(access);
    };
    const closeBtn = document.getElementById("close-service");
    if (closeBtn) closeBtn.onclick = async () => {
      await civjobs("close_service", { id: s.id });
      location.href = pageHref("applications");
    };
  }

  function paintProfileTabs(available, active) {
    const bar = document.getElementById("domain-tabs");
    ["shops", "courier", "work"].forEach(tab => {
      const btn = document.getElementById("tab-" + tab);
      if (!btn) return;
      btn.hidden = !available.includes(tab);
      btn.classList.toggle("on", tab === active);
      btn.setAttribute("aria-selected", tab === active ? "true" : "false");
    });
    bar.hidden = available.length < 2;
    ["shops", "courier", "work"].forEach(tab => {
      const panel = document.getElementById("panel-" + tab);
      if (panel) panel.hidden = tab !== active;
    });
  }

  async function bootProfile(access) {
    document.body.classList.add("profile-page");
    const q = new URLSearchParams(location.search);
    const data = await civjobs("get_profile", { user_id: q.get("id") || "", username: q.get("u") || "" });
    const personId = data.person?.id;
    const mine = personId === access.session.user.id;
    const profile = personId ? await getProfile(personId) : null;
    const shown = Object.assign({}, profile || {}, data.person || {});
    const { data: shopsFull } = personId
      ? await sb.from("shops").select("id, owner_id, name, icon_item, icon_path, city, nation, timed_out, archived, is_open, listings(id)").eq("owner_id", personId).order("name")
      : { data: [] };
    const shops = (shopsFull || []).filter(s => {
      if ((s.archived || s.is_open === false) && !mine) return false;
      return !s.timed_out || mine;
    });
    let courierJobs = 0;
    if (personId && !shown.is_business && !shown.is_nation) {
      const jobsRes = await sb.rpc("courier_completed_jobs", { p_id: personId });
      if (!jobsRes.error && jobsRes.data != null) courierJobs = Number(jobsRes.data) || 0;
    }
    const showShops = mine || shops.length > 0 || shown.is_business || shown.is_nation;
    const showCourier = !shown.is_business && !shown.is_nation && (!!shown.is_courier || courierJobs > 0);
    const showWork = true;
    const available = [];
    if (showShops) available.push("shops");
    if (showCourier) available.push("courier");
    if (showWork) available.push("work");
    let active = (q.get("tab") || "").toLowerCase();
    if (!available.includes(active)) active = available.includes("work") ? "work" : available[0];
    const courierRating = shown.courier_rating == null ? 5 : Number(shown.courier_rating);

    app.innerHTML = `
      <div class="profile-hero" id="hero">
        <div class="profile-hero-avcol">
          <span id="avatar">${avatarImg(shown, 128)}</span>
        </div>
        <div class="profile-hero-identity">
          <p class="profile-kicker">${esc(data.headline || "CivJobs profile")}</p>
          <h1>${esc(userName(shown))}</h1>
          <div class="row">${(data.specialties || []).map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
          <dl class="facts">
            <dt>Username</dt><dd>${esc(shown.username || "")}</dd>
            <dt>Minecraft</dt><dd>${esc(shown.mc_username || "Not linked")}</dd>
            <dt>Discord</dt><dd>${shown.discord_id ? `<a href="https://discord.com/users/${esc(shown.discord_id)}" target="_blank" rel="noopener noreferrer">${esc(shown.discord_username || "Discord")}</a>` : "Not linked"}</dd>
            <dt>Where</dt><dd>${esc(data.city || "Any city")}${data.nation ? " · " + esc(data.nation) : ""}</dd>
          </dl>
        </div>
        <div class="profile-hero-side">
          <p class="bio">${esc(shown.bio || data.bio || "No bio yet.")}</p>
          <dl class="facts profile-meta-facts">
            <dt>Job rating</dt><dd>${data.rating_count ? esc(String(data.rating_avg)) + " from " + data.rating_count : "No reviews yet"}</dd>
            <dt>Completed jobs</dt><dd>${esc(String(data.completed_count || 0))}</dd>
          </dl>
        </div>
        <div class="inline-actions" id="actions">
          ${!mine && personId ? `<a class="primary" href="${pageHref("messages", { to: personId })}">Message</a>` : ""}
          ${mine ? `<button type="button" id="toggledit">Edit profile</button>` : ""}
        </div>
      </div>
      <div id="edit-wrap" hidden>
        <form class="edit-panel stack" id="profile-form">
          <h2 style="margin-top:0">Edit job profile</h2>
          <label>Headline <input name="headline" maxlength="120" value="${esc(data.headline || "")}"></label>
          <label>Bio <textarea name="bio" maxlength="2000">${esc(data.bio || "")}</textarea></label>
          <label>Experience <textarea name="experience" maxlength="2000">${esc(data.experience || "")}</textarea></label>
          <label>Specialties <input name="specialties" value="${esc((data.specialties || []).join(", "))}" placeholder="Building, redstone"></label>
          <label>City <input name="city" value="${esc(data.city || "")}"></label>
          <label>Nation <input name="nation" value="${esc(data.nation || "")}"></label>
          <button class="primary" type="submit">Save profile</button>
          <p class="meta">Account picture, Minecraft name, and Discord are shared with CivShops. Change the password in <a href="${pageHref("settings")}">Settings</a>.</p>
        </form>
      </div>
      <div class="profile-tabs" id="domain-tabs" role="tablist">
        <button type="button" class="profile-tab" data-tab="shops" id="tab-shops">Shops</button>
        <button type="button" class="profile-tab" data-tab="courier" id="tab-courier">Courier</button>
        <button type="button" class="profile-tab" data-tab="work" id="tab-work">Work</button>
      </div>
      <section class="profile-tab-panel" id="panel-shops" hidden>
        <div class="stats">
          <div class="stat"><div class="big">${shops.length}</div><div class="lbl">Shops</div></div>
          <div class="stat"><div class="big">${shops.reduce((n, s) => n + (s.listings || []).length, 0)}</div><div class="lbl">Listings</div></div>
        </div>
        <div class="profile-section-head"><h2>Shops</h2></div>
        <div class="shop-grid">${shops.length ? shops.map(shopCard).join("") : `<p class="meta">${mine ? "You don't have a shop yet." : "This player hasn't opened a shop yet."}</p>`}</div>
      </section>
      <section class="profile-tab-panel" id="panel-courier" hidden>
        <div class="stats">
          <div class="stat"><div class="big">${Number.isFinite(courierRating) ? courierRating.toFixed(1) : "5.0"}</div><div class="lbl">Courier rating</div></div>
          <div class="stat"><div class="big">${courierJobs}</div><div class="lbl">Jobs completed</div></div>
        </div>
        <div class="profile-section-head"><h2>Courier</h2></div>
        <p class="meta">Courier rating and completed jobs are public. Job details stay on CivShops deliveries.</p>
      </section>
      <section class="profile-tab-panel" id="panel-work" hidden>
        <div class="stats">
          <div class="stat"><div class="big">${data.rating_count ? esc(String(data.rating_avg)) : "-"}</div><div class="lbl">Work rating</div></div>
          <div class="stat"><div class="big">${esc(String(data.completed_count || 0))}</div><div class="lbl">Jobs completed</div></div>
          <div class="stat"><div class="big">${(data.services || []).length}</div><div class="lbl">Open services</div></div>
        </div>
        <div class="profile-section-head"><h2>Services</h2></div>
        <div class="job-list find-cards">${(data.services || []).map(serviceCard).join("") || `<p class="meta">No open services.</p>`}</div>
        <div class="profile-section-head" style="margin-top:18px"><h2>Experience</h2></div>
        <p>${esc(data.experience || "No experience listed.")}</p>
        <div class="profile-section-head"><h2>Reviews</h2></div>
        <div class="profile-reviews">${(data.reviews || []).map(r => `<article class="comment"><div class="person-line">${r.reviewer ? avatarImg(r.reviewer, 22) : ""}<b>${esc(userName(r.reviewer))}</b></div><div class="stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div><p>${esc(r.body || "")}</p><p class="meta">${esc(when(r.created_at))}</p></article>`).join("") || `<p class="meta">No reviews yet.</p>`}</div>
      </section>`;
    paintProfileTabs(available, active);
    document.getElementById("domain-tabs").onclick = e => {
      const btn = e.target.closest("[data-tab]");
      if (!btn || btn.hidden) return;
      active = btn.dataset.tab;
      paintProfileTabs(available, active);
      const url = new URL(location.href);
      url.searchParams.set("tab", active);
      history.replaceState(null, "", url.pathname + url.search);
    };
    const editBtn = document.getElementById("toggledit");
    if (editBtn) editBtn.onclick = () => {
      const wrap = document.getElementById("edit-wrap");
      wrap.hidden = !wrap.hidden;
    };
    const form = document.getElementById("profile-form");
    if (form) {
      if (window.bindPlaceFields) bindPlaceFields(form.nation, form.city);
      form.onsubmit = async e => {
        e.preventDefault();
        try {
          await civjobs("save_profile", {
            headline: form.headline.value, bio: form.bio.value, experience: form.experience.value,
            specialties: form.specialties.value.split(",").map(s => s.trim()).filter(Boolean),
            city: form.city.value, nation: form.nation.value
          });
          bootProfile(access);
        } catch (err) { setMsg(msg, err.message, "err"); }
      };
    }
  }

  async function bootSaved() {
    const data = await civjobs("saved");
    app.innerHTML = `<header class="page-hero"><span class="page-eyebrow">CivJobs</span><h1>Saved</h1><p class="sub">Jobs and services you saved for later.</p></header>
      <h2>Jobs</h2><div class="job-list find-cards">${data.jobs.map(jobCard).join("") || `<p class="meta">No saved jobs.</p>`}</div>
      <h2>Services</h2><div class="job-list find-cards">${data.services.map(serviceCard).join("") || `<p class="meta">No saved services.</p>`}</div>`;
  }

  async function bootMine() {
    const data = await civjobs("mine");
    app.innerHTML = `<header class="page-hero"><span class="page-eyebrow">CivJobs</span><h1>My jobs</h1><p class="sub">Listings you posted, applications you sent, and services you offer.</p></header>
      <div class="profile-tabs" id="mine-tabs">
        <button type="button" class="profile-tab on" data-mine="posted">Posted</button>
        <button type="button" class="profile-tab" data-mine="applications">Applications</button>
        <button type="button" class="profile-tab" data-mine="services">Services</button>
      </div>
      <div id="mine-posted" class="job-list find-cards">${data.posted.map(jobCard).join("") || `<p class="meta">You have not posted a listing.</p>`}</div>
      <div id="mine-applications" class="job-list find-cards" hidden>${data.applications.map(a => `<a class="card job-card shop-card" href="${esc(jobHref(a.job_id))}"><div class="cardrow">${categoryIcon(a.job?.category)}<div class="grow"><div class="title">${esc(a.job?.title || "Job")}</div><div class="meta meta-line">${esc(a.status)}</div><div>${dia(a.price)}</div></div></div></a>`).join("") || `<p class="meta">You have not applied to a listing.</p>`}</div>
      <div id="mine-services" class="job-list find-cards" hidden>${data.services.map(serviceCard).join("") || `<p class="meta">You have not posted a service.</p>`}</div>`;
    document.getElementById("mine-tabs").onclick = e => {
      const btn = e.target.closest("[data-mine]");
      if (!btn) return;
      document.querySelectorAll("[data-mine]").forEach(b => b.classList.toggle("on", b === btn));
      ["posted", "applications", "services"].forEach(name => {
        document.getElementById("mine-" + name).hidden = name !== btn.dataset.mine;
      });
    };
  }

  async function boot() {
    const access = await guardCivJobs();
    if (!access) return;
    try {
      if (page === "home") await bootHome();
      else if (page === "job") await bootJob(access);
      else if (page === "post") await bootPost();
      else if (page === "service") await bootService(access);
      else if (page === "profile") await bootProfile(access);
      else if (page === "saved") await bootSaved();
      else if (page === "applications") await bootMine();
    } catch (e) { setMsg(msg, e.message, "err"); }
  }
  boot();
})();
