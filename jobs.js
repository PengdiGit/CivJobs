(function () {
  const page = document.body.dataset.page;
  const app = document.getElementById("app");
  const msg = document.getElementById("msg");

  function jobHref(id) { return pageHref("job", { id }); }
  function serviceHref(id) { return pageHref("service", { id }); }
  function profileHref(person) {
    return pageHref("profile", person?.username ? { u: person.username } : { id: person?.id || "" });
  }
  function durationText(job) {
    if (job.duration === "custom" && job.deadline) return "Due " + job.deadline;
    return DURATION_LABEL[job.duration] || job.duration;
  }
  function jobCard(job) {
    return `<a class="card job-card" href="${esc(jobHref(job.id))}">
      <div class="row"><span class="tag">${job.kind === "commission" ? "Commission" : "Long-term job"}</span>
      <span class="tag">${esc(categoryLabel(job.category))}</span>
      ${job.commission_type && job.commission_type !== "general" ? `<span class="tag">${esc(job.commission_type)}</span>` : ""}</div>
      <strong>${esc(job.title)}</strong>
      <div class="meta">${esc(job.city || "Any city")} · ${esc(durationText(job))} · ${esc(payLabel(job.payment_method))}</div>
      <div>${dia(job.pay)}${job.pay_note ? ` <span class="meta">${esc(job.pay_note)}</span>` : ""}</div>
    </a>`;
  }
  function serviceCard(service) {
    return `<a class="card job-card" href="${esc(serviceHref(service.id))}">
      <div class="row"><span class="tag">Service</span><span class="tag">${esc(categoryLabel(service.category))}</span></div>
      <strong>${esc(service.title)}</strong>
      <div class="meta">${esc(userName(service.worker))} · ${esc(service.city || "Any city")}</div>
      <div>${dia(service.price_min)} – ${dia(service.price_max)}</div>
    </a>`;
  }
  function filtersHtml(id, board) {
    return `<div class="filters">
      <input id="${id}-q" placeholder="Search">
      <input id="${id}-category" placeholder="Category" data-category>
      <input id="${id}-city" placeholder="City">
      ${board ? `<select id="${id}-kind" aria-label="Listing type"><option value="">Jobs and commissions</option><option value="job">Long-term jobs</option><option value="commission">Commissions</option></select>
      <select id="${id}-payment" aria-label="Payment"><option value="">Any payment</option><option value="wallet">Wallet</option><option value="physical">Physical</option></select>
      <input id="${id}-min" inputmode="decimal" placeholder="Min pay">` : ""}
    </div>`;
  }
  function bindFilters(id, reload) {
    const cat = document.getElementById(id + "-category");
    const city = document.getElementById(id + "-city");
    bindCategoryField(cat);
    bindSuggestions(city, () => (window.CIVMC_PLACES && CIVMC_PLACES.cities) || []);
    ["q","category","city","min"].forEach(key => {
      const el = document.getElementById(id + "-" + key);
      if (el) el.addEventListener("input", () => reload());
    });
    ["kind","payment"].forEach(key => {
      const el = document.getElementById(id + "-" + key);
      if (el) el.addEventListener("change", () => reload());
    });
  }
  function filterValues(id) {
    const kind = document.getElementById(id + "-kind");
    const payment = document.getElementById(id + "-payment");
    const min = document.getElementById(id + "-min");
    return {
      q: document.getElementById(id + "-q").value.trim(),
      category: categoryValue(document.getElementById(id + "-category")),
      city: document.getElementById(id + "-city").value.trim(),
      kind: kind ? kind.value : "",
      payment: payment ? payment.value : "",
      min_pay: min ? min.value.trim() : ""
    };
  }
  function homeActions() {
    const tile = (href, icon, label) => `<a class="home-action" href="${href}">${uiIcon(icon, 22)}<span>${label}</span></a>`;
    return `<div class="home-actions">
      ${tile(pageHref("post"), "plus", "Post")}
      ${tile(pageHref("applications"), "briefcase", "My jobs")}
      ${tile(pageHref("saved"), "star", "Saved")}
      ${tile(pageHref("messages"), "messages", "Messages")}
      ${tile(pageHref("notifications"), "bell", "Notifications")}
      ${tile(pageHref("wallet"), "wallet", "Wallet")}
    </div>`;
  }

  async function bootHome() {
    const params = new URLSearchParams(location.search);
    let tab = params.get("tab") || "board";
    if (tab === "jobs" || tab === "commissions") tab = "board";
    app.innerHTML = `
      <header class="page-hero">
        <span class="page-eyebrow">CivJobs</span>
        <h1>Find work and hire help</h1>
        <p class="sub">Browse jobs, commissions, services, and people. Pay with the shared wallet or with diamonds in game.</p>
      </header>
      ${homeActions()}
      <div class="stickybar">
        ${filtersHtml("board", tab === "board")}
      </div>
      <div class="job-list" id="list"><p class="meta">Loading…</p></div>`;
    async function reload() {
      const f = filterValues("board");
      const list = document.getElementById("list");
      try {
        if (tab === "services") {
          const data = await civjobs("services", f);
          list.innerHTML = data.services.length ? data.services.map(serviceCard).join("") : `<p class="meta">No services match.</p>`;
        } else if (tab === "profiles") {
          const data = await civjobs("profiles", { q: f.q });
          list.innerHTML = data.profiles.length ? data.profiles.map(p => `<a class="card job-card" href="${esc(profileHref(p.person))}">
            <strong>${esc(userName(p.person))}</strong>
            <div>${esc(p.headline || "Job profile")}</div>
            <div class="meta">${esc(p.city || "Any city")} · ${p.rating_count ? esc(String(p.rating_avg)) + " from " + p.rating_count + " reviews" : "No reviews yet"}</div>
          </a>`).join("") : `<p class="meta">No job profiles yet.</p>`;
        } else {
          const data = await civjobs("board", f);
          list.innerHTML = data.jobs.length ? data.jobs.map(jobCard).join("") : `<p class="meta">No listings match.</p>`;
        }
      } catch (e) { setMsg(msg, e.message, "err"); }
    }
    bindFilters("board", reload);
    await reload();
  }

  function applicationHtml(job, appn, meId) {
    const mineTurn = appn.status === "pending" && appn.proposed_by !== meId;
    const employer = job.mine;
    let actions = "";
    if (appn.status === "pending") {
      if (appn.worker?.id === meId) actions += `<button type="button" class="small" data-act="withdraw" data-id="${appn.id}">Withdraw</button>`;
      if (mineTurn) {
        actions += `<button type="button" class="small primary" data-act="accept" data-id="${appn.id}" data-rev="${appn.revision}">Accept ${esc(String(appn.price))}</button>`;
        actions += `<button type="button" class="small" data-act="decline" data-id="${appn.id}" data-rev="${appn.revision}">Decline</button>`;
        actions += `<button type="button" class="small" data-act="counter" data-id="${appn.id}" data-rev="${appn.revision}">Counteroffer</button>`;
      }
    }
    if (appn.status === "accepted") {
      if (appn.worker?.id === meId) actions += `<button type="button" class="small primary" data-act="mark_done" data-id="${appn.id}">Mark work done</button>`;
      if (employer) actions += `<button type="button" class="small primary" data-act="complete" data-id="${appn.id}">Confirm and pay</button>`;
      actions += `<button type="button" class="small" data-act="request_cancel" data-id="${appn.id}">Request cancel</button>`;
      if (appn.worker?.id === meId || (employer && appn.cancel_requested_by && appn.cancel_requested_by !== meId)) {
        actions += `<button type="button" class="small" data-act="cancel" data-id="${appn.id}">Cancel job</button>`;
      }
    }
    if (appn.status === "completed") {
      const reviewed = (appn.reviews || []).some(r => r.reviewer_id === meId);
      if (!reviewed && (employer || appn.worker?.id === meId)) {
        actions += `<button type="button" class="small primary" data-act="review" data-id="${appn.id}">Leave a review</button>`;
      }
    }
    const other = employer ? appn.worker : job.poster;
    const waiting = appn.status === "pending" && appn.proposed_by === meId;
    return `<article class="card" data-app="${appn.id}">
      <div class="row"><strong><a href="${esc(profileHref(appn.worker))}">${esc(userName(appn.worker))}</a></strong><span class="tag">${esc(appn.status)}</span>${dia(appn.price)}</div>
      ${waiting ? `<p class="meta">Waiting for the other person to respond.</p>` : ""}
      ${appn.message ? `<p>${esc(appn.message)}</p>` : ""}
      ${appn.message_in_chat ? `<p class="meta">The application message was sent through Messages.</p>` : ""}
      ${appn.done_at ? `<p class="meta">Worker marked this done ${esc(when(appn.done_at))}.</p>` : ""}
      ${appn.payment_method === "wallet" && appn.status === "accepted" ? `<p class="meta">${esc(String(appn.price))} diamonds are held until the employer confirms the work.</p>` : ""}
      <div class="row">${actions}
        ${other ? `<a class="small" href="${pageHref("messages", { to: other.id, job: job.id })}">Message</a>` : ""}
        ${other?.discord_id ? `<a class="small" href="https://discord.com/users/${esc(other.discord_id)}" target="_blank" rel="noopener noreferrer">Discord</a>` : ""}
      </div>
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
          <h1>${esc(job.title)}</h1>
          <p class="meta">Posted by <a href="${esc(profileHref(job.poster))}">${esc(userName(job.poster))}</a></p>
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
        </aside>
      </div>
      ${!job.mine && job.status === "open" ? `<form class="panel stack" id="apply-form" style="margin-top:16px">
        <h2>Apply</h2>
        <label>Your price in diamonds <input name="price" inputmode="decimal" value="${esc(String(job.pay))}" required></label>
        <label>Optional message <textarea name="message" maxlength="500" placeholder="This is sent through messages and marked as coming from the job."></textarea></label>
        <button class="primary" type="submit">Send application</button>
      </form>` : ""}
      <h2>Applications</h2>
      <div class="job-list" id="apps">${(data.applications || []).map(a => applicationHtml(job, a, meId)).join("") || `<p class="meta">No applications to show.</p>`}</div>
      <h2>Comments</h2>
      <div class="panel" id="comments">${comments.map(c => `<div class="comment"><b>${esc(userName(c.author))}</b> <span class="meta">${esc(when(c.created_at))}</span><p>${esc(c.body)}</p></div>`).join("") || `<p class="meta">No comments yet.</p>`}</div>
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
        const form = document.querySelector(`[data-counter-form="${btn.dataset.id}"]`);
        if (form) form.hidden = !form.hidden;
        return;
      }
      if (act === "review") {
        const form = document.querySelector(`[data-review-form="${btn.dataset.id}"]`);
        if (form) form.hidden = !form.hidden;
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
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      e.preventDefault();
      try {
        if (form.dataset.counterForm) {
          await civjobs("counter", { application_id: form.dataset.counterForm, revision: form.dataset.rev, price: form.price.value.trim(), message: form.message.value.trim() });
        } else if (form.dataset.reviewForm) {
          await civjobs("review", { application_id: form.dataset.reviewForm, rating: form.rating.value, body: form.body.value.trim() });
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
    app.innerHTML = `<p><a href="${pageHref("home", { tab: "services" })}">Back to services</a></p>
      <div class="row"><span class="tag">Service</span><span class="tag">${esc(categoryLabel(s.category))}</span></div>
      <h1>${esc(s.title)}</h1>
      <p class="meta"><a href="${esc(profileHref(s.worker))}">${esc(userName(s.worker))}</a> · ${esc(s.city || "Any city")}</p>
      <p>${dia(s.price_min)} – ${dia(s.price_max)}</p>
      <p>${esc(s.description || "No description.")}</p>
      <div class="row">
        <button type="button" id="save-service">${s.saved ? "Saved" : "Save"}</button>
        ${s.worker ? `<a class="primary" href="${pageHref("messages", { to: s.worker.id })}">Message</a>` : ""}
        ${s.worker?.discord_id ? `<a class="small" href="https://discord.com/users/${esc(s.worker.discord_id)}" target="_blank" rel="noopener noreferrer">Discord</a>` : ""}
        ${s.mine && s.status === "open" ? `<button type="button" id="close-service">Close service</button>` : ""}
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

  async function bootProfile(access) {
    const q = new URLSearchParams(location.search);
    const data = await civjobs("get_profile", { user_id: q.get("id") || "", username: q.get("u") || "" });
    const mine = data.person?.id === access.session.user.id;
    app.innerHTML = `<header class="page-hero">
        <span class="page-eyebrow">Job profile</span>
        <h1>${esc(userName(data.person))}</h1>
        <p class="sub">${esc(data.headline || "No headline yet.")}</p>
        <div class="row">
          ${!mine && data.person ? `<a class="primary" href="${pageHref("messages", { to: data.person.id })}">Message</a>` : ""}
          ${data.person?.discord_id ? `<a class="btn" href="https://discord.com/users/${esc(data.person.discord_id)}" target="_blank" rel="noopener noreferrer">Discord</a>` : ""}
          <a class="btn" href="${CIVSHOPS_PUBLIC}/profile/?user=${encodeURIComponent(data.person?.username || "")}">CivShops profile</a>
        </div>
      </header>
      <section class="panel">
        <div class="fact-list">
          <div><span class="meta">Where</span><b>${esc(data.city || "Any city")}${data.nation ? " · " + esc(data.nation) : ""}</b></div>
          <div><span class="meta">Completed jobs</span><b>${esc(String(data.completed_count || 0))}</b></div>
          <div><span class="meta">Rating</span><b>${data.rating_count ? esc(String(data.rating_avg)) + " from " + data.rating_count : "No reviews yet"}</b></div>
        </div>
        <p>${esc(data.bio || "No bio yet.")}</p>
        <h2>Experience</h2><p>${esc(data.experience || "No experience listed.")}</p>
        <p>${(data.specialties || []).map(s => `<span class="tag">${esc(s)}</span>`).join(" ")}</p>
      </section>
      <h2>Services</h2>
      <div class="job-list">${(data.services || []).map(serviceCard).join("") || `<p class="meta">No open services.</p>`}</div>
      <h2>Reviews</h2>
      ${(data.reviews || []).map(r => `<article class="card"><div class="stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div><p>${esc(r.body || "")}</p><p class="meta">${esc(userName(r.reviewer))} · ${esc(when(r.created_at))}</p></article>`).join("") || `<p class="meta">No reviews yet.</p>`}
      ${mine ? `<form class="panel stack" id="profile-form" style="margin-top:16px">
        <h2>Edit job profile</h2>
        <label>Headline <input name="headline" maxlength="120" value="${esc(data.headline || "")}"></label>
        <label>Bio <textarea name="bio" maxlength="2000">${esc(data.bio || "")}</textarea></label>
        <label>Experience <textarea name="experience" maxlength="2000">${esc(data.experience || "")}</textarea></label>
        <label>Specialties <input name="specialties" value="${esc((data.specialties || []).join(", "))}" placeholder="Building, redstone"></label>
        <label>City <input name="city" value="${esc(data.city || "")}"></label>
        <label>Nation <input name="nation" value="${esc(data.nation || "")}"></label>
        <button class="primary" type="submit">Save profile</button>
      </form>` : ""}`;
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
      <h2>Jobs</h2><div class="job-list">${data.jobs.map(jobCard).join("") || `<p class="meta">No saved jobs.</p>`}</div>
      <h2>Services</h2><div class="job-list">${data.services.map(serviceCard).join("") || `<p class="meta">No saved services.</p>`}</div>`;
  }

  async function bootMine() {
    const data = await civjobs("mine");
    app.innerHTML = `<header class="page-hero"><span class="page-eyebrow">CivJobs</span><h1>My jobs</h1><p class="sub">Listings you posted, applications you sent, and services you offer.</p></header>
      <h2>Posted</h2><div class="job-list">${data.posted.map(jobCard).join("") || `<p class="meta">You have not posted a listing.</p>`}</div>
      <h2>Applications</h2><div class="job-list">${data.applications.map(a => `<a class="card job-card" href="${esc(jobHref(a.job_id))}"><strong>${esc(a.job?.title || "Job")}</strong><div class="meta">${esc(a.status)}</div><div>${dia(a.price)}</div></a>`).join("") || `<p class="meta">You have not applied to a listing.</p>`}</div>
      <h2>Services</h2><div class="job-list">${data.services.map(serviceCard).join("") || `<p class="meta">You have not posted a service.</p>`}</div>`;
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
