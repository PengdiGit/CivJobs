const THEME_KEY = "civmc_theme";
function getTheme() {
  try { return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark"; }
  catch (e) { return "dark"; }
}
function applyTheme(theme) {
  const t = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  return t;
}
applyTheme(getTheme());

const SITE_PUBLIC = "https://civjobs.pengworld.net";
const CIVSHOPS_PUBLIC = "https://civshops.pengworld.net";
const PFA_PUBLIC = "https://pfa.pengworld.net";
const FAKE_DOMAIN = "@civmc.local";
const PAGE_SLUGS = new Set(["home","job","post","service","profile","saved","messages","wallet","login","signup","forgot","notifications","applications","settings","verify","welcome","guides"]);
const HEAD_URL = "https://minotar.net/avatar/";
const DISCORD_CREDS_KEY = "civjobs_discord_creds";
const DISCORD_NEXT_KEY = "civjobs_discord_next";

function pageHref(slug, search) {
  const s = String(slug || "home").replace(/^\/+|\/+$/g, "").toLowerCase();
  let q = "";
  if (search != null && search !== "") {
    const ps = search instanceof URLSearchParams ? search : new URLSearchParams(search);
    const str = ps.toString();
    q = str ? "?" + str : "";
  }
  return "/" + s + "/" + q;
}
function currentPageSlug() {
  const parts = (location.pathname || "/").split("/").filter(Boolean);
  let slug = (parts[0] || "home").toLowerCase();
  if (slug === "index.html") return "home";
  return PAGE_SLUGS.has(slug) ? slug : "home";
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function setMsg(el, text, kind) {
  if (!el) return;
  el.textContent = text || "";
  el.className = "msg" + (kind ? " " + kind : "");
}
function stillTimedOut(row) {
  if (!row || !row.timed_out) return false;
  if (!row.timed_out_until) return true;
  const t = new Date(row.timed_out_until).getTime();
  return Number.isFinite(t) && t > Date.now();
}
function userName(p) {
  if (!p) return "?";
  return p.username || p.mc_username || "?";
}
function publicUrl(path) {
  return sb.storage.from("uploads").getPublicUrl(path).data.publicUrl;
}
function avatarUrl(p, size) {
  if (!p) return "";
  if (p.avatar_path) return publicUrl(p.avatar_path);
  const px = size || 64;
  return HEAD_URL + encodeURIComponent(p.mc_username || p.username || "steve") + "/" + px;
}
function avatarImg(p, size) {
  const px = size || 24;
  return `<img class="avatar" width="${px}" height="${px}" src="${esc(avatarUrl(p, px))}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
}
function isLinked(p) {
  return !!(p && p.discord_id && p.mc_uuid);
}
function needsVerification(p) {
  return !!(p && !isLinked(p) && !p.verified_at && !p.is_admin && !p.is_mod && !p.is_head && !p.is_business && !p.is_nation);
}
function loginHref(next) {
  return pageHref("login", next ? { next } : undefined);
}
function safeAuthReturn(raw) {
  if (!raw || typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.startsWith("//") || /[\\]/.test(s)) return null;
  try {
    const u = new URL(s, location.href);
    if (u.origin !== location.origin) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    const slug = (parts[0] || "home").toLowerCase();
    if (!PAGE_SLUGS.has(slug) || slug === "login" || slug === "signup" || slug === "welcome") return null;
    return pageHref(slug, u.search ? u.search.slice(1) : undefined);
  } catch (e) {
    return null;
  }
}
function dia(amount) {
  const n = Number(amount);
  const s = Number.isFinite(n) ? String(Math.round(n * 100) / 100) : String(amount ?? "");
  return `<span class="pay"><img src="/img/diamond.png" alt="">${esc(s)}</span>`;
}
function when(t) {
  if (!t) return "";
  return new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function pengworldAuthStorage() {
  const host = location.hostname || "";
  const shared = host === "pengworld.net" || host.endsWith(".pengworld.net");
  const CHUNK = 1400;
  const prefix = "pwauth.";
  const outName = "pwauth.out";
  function cookieGet(name) {
    const raw = "; " + (document.cookie || "");
    const parts = raw.split("; " + name + "=");
    if (parts.length < 2) return null;
    try { return decodeURIComponent(parts.pop().split(";").shift()); } catch (e) { return null; }
  }
  function cookieSet(name, value, maxAge) {
    let s = name + "=" + encodeURIComponent(value) + "; Path=/; SameSite=Lax";
    if (shared) s += "; Domain=.pengworld.net";
    if (location.protocol === "https:") s += "; Secure";
    if (maxAge != null) s += "; Max-Age=" + maxAge;
    document.cookie = s;
  }
  function cookieClear(name) {
    cookieSet(name, "", 0);
    if (shared) document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax";
  }
  function clearChunks(key) {
    const n = Number(cookieGet(prefix + key + ".n") || "0");
    for (let i = 0; i < Math.max(n, 12); i++) cookieClear(prefix + key + "." + i);
    cookieClear(prefix + key + ".n");
  }
  function readChunks(key) {
    const n = Number(cookieGet(prefix + key + ".n") || "0");
    if (!n) return null;
    let out = "";
    for (let i = 0; i < n; i++) {
      const part = cookieGet(prefix + key + "." + i);
      if (part == null) return null;
      out += part;
    }
    return out;
  }
  function writeChunks(key, value) {
    clearChunks(key);
    const n = Math.max(1, Math.ceil(String(value).length / CHUNK));
    const ttl = 60 * 60 * 24 * 400;
    for (let i = 0; i < n; i++) cookieSet(prefix + key + "." + i, String(value).slice(i * CHUNK, (i + 1) * CHUNK), ttl);
    cookieSet(prefix + key + ".n", String(n), ttl);
  }
  return {
    getItem(key) {
      try {
        if (shared && cookieGet(outName) === "1") {
          try { localStorage.removeItem(key); } catch (e) {}
          return null;
        }
        if (shared) {
          const fromCookie = readChunks(key);
          if (fromCookie != null) {
            try { localStorage.setItem(key, fromCookie); } catch (e) {}
            return fromCookie;
          }
        }
        let local = null;
        try { local = localStorage.getItem(key); } catch (e) {}
        if (shared && local) {
          try { writeChunks(key, local); cookieClear(outName); } catch (e) {}
        }
        return local;
      } catch (e) {
        try { return localStorage.getItem(key); } catch (err) { return null; }
      }
    },
    setItem(key, value) {
      try { localStorage.setItem(key, value); } catch (e) {}
      if (!shared) return;
      try { writeChunks(key, value); cookieClear(outName); } catch (e) {}
    },
    removeItem(key) {
      try { localStorage.removeItem(key); } catch (e) {}
      if (!shared) return;
      try { clearChunks(key); cookieSet(outName, "1", 60 * 60 * 24 * 400); } catch (e) {}
    }
  };
}

let sb;
try {
  sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { storage: pengworldAuthStorage(), persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
} catch (e) { console.error(e); }

async function getLocalSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}
async function getSession() {
  const { data: userData, error } = await sb.auth.getUser();
  if (error || !userData?.user) return null;
  return getLocalSession();
}
async function getProfile(uid) {
  const { data } = await sb.from("profiles").select("*").eq("id", uid).maybeSingle();
  return data;
}
async function callFn(name, body) {
  const session = await getSession();
  const opts = { body };
  if (session?.access_token) opts.headers = { Authorization: "Bearer " + session.access_token };
  const { data, error } = await sb.functions.invoke(name, opts);
  if (!error && !(data && data.error)) return { ok: true, data };
  let m = data && data.error;
  if (!m && error && error.context && error.context.json) {
    try { m = (await error.context.json()).error; } catch (e) {}
  }
  return { ok: false, message: m || (error && error.message) || "Something went wrong." };
}
async function civjobs(action, data) {
  const r = await sb.rpc("civjobs", { p_action: action, p_data: data || {} });
  if (r.error) throw new Error(r.error.message || "Something went wrong.");
  return r.data;
}
const CIVJOBS_TESTER_IDS = [
  "c1b50103-210b-4ddf-88ad-51c1f0ba2377",
  "0356cb03-b7c0-4b8d-8a55-ae415124c0f2"
];
async function civjobsAllowed() {
  const session = await getSession();
  if (!session) return { session: null, profile: null, allowed: false, setupMissing: false };
  const profile = await getProfile(session.user.id);
  const previewAccount = !!(profile && (profile.is_head || CIVJOBS_TESTER_IDS.includes(profile.id)));
  const r = await sb.rpc("feature_access", { p_feature: "civjobs" });
  const allowed = (!r.error && !!r.data?.allowed) || previewAccount;
  let setupMissing = false;
  if (allowed) {
    const probe = await sb.rpc("civjobs", { p_action: "board", p_data: {} });
    setupMissing = !!(probe.error && /could not find the function|schema cache|PGRST202/i.test(probe.error.message || probe.error.code || ""));
  }
  return { session, profile, allowed, setupMissing };
}

const CATEGORIES = ["building","redstone","farming","mining","transport","schematics","combat","other"];
const CATEGORY_LABEL = {
  building: "Building", redstone: "Redstone", farming: "Farming", mining: "Mining",
  transport: "Transport", schematics: "Schematics", combat: "Combat", other: "Other"
};
const DURATION_LABEL = {
  one_day: "One day", few_days: "A few days", one_week: "One week", ongoing: "Ongoing", custom: "Deadline"
};
function categoryLabel(c) { return CATEGORY_LABEL[c] || c || ""; }
function payLabel(method) { return method === "wallet" ? "Wallet payment" : "Physical diamonds"; }

const UI_ICONS = {
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15v-5"/><path d="M18 12h4v4h-4a2 2 0 0 1 0-4z"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 7v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7"/><path d="M10 12h4"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  logIn: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2"/><path d="M12 19v2"/><path d="m5 5 1.5 1.5"/><path d="m17.5 17.5 1.5 1.5"/><path d="M3 12h2"/><path d="M19 12h2"/><path d="m5 19 1.5-1.5"/><path d="m17.5 6.5 1.5-1.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
};
function uiIcon(name, size) {
  const body = UI_ICONS[name];
  if (!body) return "";
  const px = size || 16;
  return `<svg class="ui-ico" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
function navDrawerLinkRow(icon, labelHtml) {
  return `<span class="nav-drawer-link-row">${uiIcon(icon)}<span class="nav-drawer-link-label">${labelHtml}</span></span>`;
}
function navDrawerLink(href, label, icon, extraCls, labelHtml) {
  const cls = ["nav-drawer-link", extraCls].filter(Boolean).join(" ");
  const lab = labelHtml != null ? labelHtml : esc(label);
  return `<a class="${cls}" href="${href}">${navDrawerLinkRow(icon, lab)}</a>`;
}
function navDrawerBtn(label, icon, extraCls, id) {
  const cls = ["nav-drawer-link", extraCls].filter(Boolean).join(" ");
  const idAttr = id ? ` id="${id}"` : "";
  return `<button type="button" class="${cls}"${idAttr}>${navDrawerLinkRow(icon, esc(label))}</button>`;
}
function navDrawerSep() {
  return '<div class="nav-drawer-sep" role="separator"></div>';
}
function navDrawerSection(title) {
  return `<div class="nav-drawer-section">${esc(title)}</div>`;
}
function navDrawerUserCard(profile, displayNameHtml, signedIn, href) {
  const avInner = profile
    ? avatarImg(profile, 32).replace('class="avatar"', 'class="avatar nav-drawer-avatar-img"')
    : '<span class="nav-drawer-avatar-fallback" aria-hidden="true">?</span>';
  const status = signedIn ? "Signed in" : "Guest";
  const inner = `<span class="slot md nav-drawer-avatar" aria-hidden="true">${avInner}</span>
    <div class="nav-drawer-card-meta">
      <span class="nav-drawer-card-label">${status}</span>
      <strong class="nav-drawer-card-name">${displayNameHtml}</strong>
    </div>`;
  if (href) return `<a class="nav-drawer-card nav-drawer-card-link" href="${href}" title="View your profile">${inner}</a>`;
  return `<div class="nav-drawer-card">${inner}</div>`;
}
function pfaBannerHtml() {
  return `<a class="nav-pfa-banner" href="${PFA_PUBLIC}/" title="PFA"><img src="/pfa-banner.png" alt="PFA" width="200" height="400"></a>`;
}
function navDiscordHtml() {
  return `<a class="nav-discord-btn" href="https://discord.com/invite/cNHvQb567c" target="_blank" rel="noopener noreferrer" aria-label="Join Discord"><svg class="nav-discord-icon" viewBox="0 0 127.14 96.36" aria-hidden="true"><path fill="currentColor" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.62,77.62,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg><span class="nav-discord-label">Discord</span></a>`;
}
function navBellHtml(unread) {
  const n = Number(unread) || 0;
  const badge = n > 0 ? `<span class="nav-note-badge" aria-hidden="true">${n > 9 ? "9+" : n}</span>` : "";
  const label = n > 0 ? `Notifications (${n} unread)` : "Notifications";
  return `<a class="nav-bell" href="${pageHref("notifications")}" title="${label}" aria-label="${label}">${uiIcon("bell", 20)}${badge}</a>`;
}
function navMessagesHtml(unread) {
  const n = Number(unread) || 0;
  const label = n ? `Messages (${n} unread)` : "Messages";
  return `<a class="nav-bell nav-messages" href="${pageHref("messages")}" title="${label}" aria-label="${label}">${uiIcon("messages", 20)}<span class="nav-note-badge" aria-hidden="true"${n ? "" : " hidden"}>${n > 9 ? "9+" : n}</span></a>`;
}
async function countUnreadNotifications(uid) {
  const { data, error } = await sb.from("notifications").select("id").eq("user_id", uid).is("read_at", null);
  if (error) return 0;
  return (data || []).length;
}
async function countUnreadMessages() {
  try {
    const access = await sb.rpc("feature_access", { p_feature: "messages" });
    if (access.error || !access.data?.allowed) return null;
    const r = await sb.rpc("chat", { p_action: "unread", p_data: {} });
    if (r.error) return 0;
    return Number(r.data?.unread || 0);
  } catch (_) { return null; }
}
function boardTab() {
  const tab = new URLSearchParams(location.search).get("tab") || "board";
  if (tab === "jobs" || tab === "commissions" || tab === "board") return "board";
  return ["services", "profiles"].includes(tab) ? tab : "board";
}

function ensureChrome() {
  if (!document.getElementById("nav-backdrop")) {
    const backdrop = document.createElement("div");
    backdrop.id = "nav-backdrop";
    backdrop.className = "nav-backdrop";
    backdrop.hidden = true;
    document.body.appendChild(backdrop);
  }
  if (!document.getElementById("nav-drawer")) {
    const drawer = document.createElement("aside");
    drawer.id = "nav-drawer";
    drawer.className = "nav-drawer";
    drawer.setAttribute("aria-hidden", "true");
    drawer.innerHTML =
      '<div class="nav-drawer-head">' +
        '<span class="nav-drawer-title">Menu</span>' +
        '<button type="button" class="nav-drawer-close" id="nav-drawer-close" aria-label="Close menu">&times;</button>' +
      '</div>' +
      '<div class="nav-drawer-body" id="nav-drawer-body"></div>';
    document.body.appendChild(drawer);
  }
}
function setNavMenuOpen(open) {
  document.body.classList.toggle("nav-menu-open", open);
  const drawer = document.getElementById("nav-drawer");
  const backdrop = document.getElementById("nav-backdrop");
  drawer?.classList.toggle("open", open);
  drawer?.setAttribute("aria-hidden", open ? "false" : "true");
  if (backdrop) {
    backdrop.hidden = !open;
    backdrop.classList.toggle("open", open);
  }
  const btn = document.getElementById("nav-menu-btn");
  if (btn) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    btn.classList.toggle("open", open);
  }
}
async function renderNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  ensureChrome();
  const access = await civjobsAllowed();
  const slug = currentPageSlug();
  const tab = boardTab();
  const tabLink = (key, label) => {
    const on = slug === "home" && tab === key;
    return `<a href="${pageHref("home", { tab: key })}"${on ? ' class="nav-active" aria-current="page"' : ""}>${label}</a>`;
  };
  let drawer = "";
  let rightExtra = "";
  if (access.session) {
    const profile = access.profile;
    const name = profile ? esc(userName(profile)) : "Account";
    drawer += navDrawerUserCard(profile, name, true, pageHref("profile"));
    const unreadNotes = access.allowed ? await countUnreadNotifications(access.session.user.id) : 0;
    const unreadMessages = access.allowed ? await countUnreadMessages() : null;
    if (unreadMessages != null) {
      drawer += navDrawerLink(pageHref("messages"), "Messages", "messages", "nav-messages-drawer",
        `<span>Messages${unreadMessages ? " (" + Number(unreadMessages) + ")" : ""}</span>`);
    }
    drawer += navDrawerLink(pageHref("applications"), "My jobs", "briefcase");
    drawer += navDrawerLink(pageHref("saved"), "Saved", "star");
    drawer += navDrawerLink(pageHref("settings"), "Settings", "settings");
    drawer += navDrawerLink(pageHref("wallet"), "Wallet", "wallet");
    if (needsVerification(profile)) {
      drawer += navDrawerLink(pageHref("verify"), "Verify account", "link", "nav-drawer-primary");
    }
    drawer += navDrawerSep();
    drawer += navDrawerSection("Work");
    drawer += navDrawerLink(pageHref("post"), "Post a listing", "plus");
    rightExtra += `<a class="nav-bell" href="${pageHref("wallet")}" title="Wallet" aria-label="Wallet">${uiIcon("wallet", 20)}</a>`;
    rightExtra += `<a class="nav-bell" href="${pageHref("saved")}" title="Saved" aria-label="Saved">${uiIcon("star", 20)}</a>`;
    if (unreadMessages != null) rightExtra += navMessagesHtml(unreadMessages);
    rightExtra += navBellHtml(unreadNotes);
    drawer += navDrawerSep();
    drawer += navDrawerSection("Other sites");
    drawer += navDrawerLink(PFA_PUBLIC + "/", "PFA", "store");
    drawer += navDrawerLink(CIVSHOPS_PUBLIC + "/home/", "CivShops", "store");
    drawer += navDrawerSep();
    drawer += navDrawerSection("Help");
    drawer += navDrawerLink(pageHref("guides"), "Guides", "book");
    drawer += navDrawerSep();
    drawer += navDrawerBtn("Log out", "logout", "nav-drawer-danger", "logout");
  } else {
    drawer += navDrawerLink(pageHref("login"), "Log in", "logIn");
    drawer += navDrawerLink(pageHref("signup"), "Sign up", "userPlus", "nav-drawer-primary");
    drawer += navDrawerSep();
    drawer += navDrawerSection("Other sites");
    drawer += navDrawerLink(PFA_PUBLIC + "/", "PFA", "store");
    drawer += navDrawerLink(CIVSHOPS_PUBLIC + "/home/", "CivShops", "store");
    drawer += navDrawerSep();
    drawer += navDrawerSection("Help");
    drawer += navDrawerLink(pageHref("guides"), "Guides", "book");
  }
  nav.classList.toggle("nav-logged", !!access.session);
  nav.innerHTML =
    `<a class="brand" href="${pageHref("home")}"><span class="brand-mark" aria-hidden="true"></span><span class="brand-text">CivJobs</span></a>` +
    `<span class="nav-left">` +
      tabLink("board", "Board") +
      tabLink("services", "Services") +
      tabLink("profiles", "People") +
    `</span>` +
    pfaBannerHtml() +
    `<span class="nav-right">` +
      rightExtra +
      navDiscordHtml() +
      `<button type="button" class="nav-menu-btn" id="nav-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nav-drawer"><span class="nav-burger" aria-hidden="true"><span></span><span></span><span></span></span></button>` +
    `</span>`;
  document.getElementById("nav-drawer-body").innerHTML = drawer;
  document.getElementById("nav-menu-btn").onclick = () => setNavMenuOpen(!document.body.classList.contains("nav-menu-open"));
  document.getElementById("nav-backdrop").onclick = () => setNavMenuOpen(false);
  document.getElementById("nav-drawer-close").onclick = () => setNavMenuOpen(false);
  const logout = document.getElementById("logout");
  if (logout) logout.onclick = async () => {
    await sb.auth.signOut();
    location.href = pageHref("login");
  };
  syncNavHeight();
  if (!nav.dataset.heightWired) {
    nav.dataset.heightWired = "1";
    window.addEventListener("resize", syncNavHeight);
  }
  if (!document.documentElement.dataset.navEscWired) {
    document.documentElement.dataset.navEscWired = "1";
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && document.body.classList.contains("nav-menu-open")) {
        e.preventDefault();
        setNavMenuOpen(false);
        const menuBtn = document.getElementById("nav-menu-btn");
        if (menuBtn) menuBtn.focus();
      }
    });
  }
}
function syncNavHeight() {
  const nav = document.getElementById("nav");
  if (nav) document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px");
}
function oauthVerifyRedirectUri() {
  return location.origin + pageHref("verify");
}
async function startOAuthLink(provider) {
  return callFn("link-oauth", { action: "start", provider, redirect_uri: oauthVerifyRedirectUri() });
}
async function finishOAuthLink(code, state) {
  return callFn("link-oauth", { action: "finish", code, state, redirect_uri: oauthVerifyRedirectUri() });
}
function rememberDiscordNext() {
  const q = new URLSearchParams(location.search);
  const safe = safeAuthReturn(q.get("next") || q.get("return") || q.get("redirect"));
  try {
    if (safe) sessionStorage.setItem(DISCORD_NEXT_KEY, safe);
    else sessionStorage.removeItem(DISCORD_NEXT_KEY);
  } catch (e) {}
}
function takeDiscordNext() {
  try {
    const n = sessionStorage.getItem(DISCORD_NEXT_KEY);
    sessionStorage.removeItem(DISCORD_NEXT_KEY);
    return safeAuthReturn(n);
  } catch (e) {
    return null;
  }
}
function saveDiscordCreds(username, password) {
  try {
    sessionStorage.setItem(DISCORD_CREDS_KEY, JSON.stringify({ username: username || "", password: password || "" }));
  } catch (e) {}
}
function loadDiscordCreds() {
  try {
    const raw = sessionStorage.getItem(DISCORD_CREDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return { username: String(parsed.username || ""), password: String(parsed.password || "") };
  } catch (e) {
    return null;
  }
}
function clearDiscordCreds() {
  try { sessionStorage.removeItem(DISCORD_CREDS_KEY); } catch (e) {}
}
async function startDiscordAuth() {
  rememberDiscordNext();
  return callFn("link-oauth", { action: "login_start", redirect_uri: oauthVerifyRedirectUri() });
}
async function finishDiscordAuth(code, state) {
  const r = await callFn("link-oauth", {
    action: "login_finish",
    code,
    state,
    redirect_uri: oauthVerifyRedirectUri()
  });
  if (!r.ok) return r;
  const { error } = await sb.auth.verifyOtp({ token_hash: r.data.token_hash, type: "email" });
  if (error) return { ok: false, message: error.message || "Discord login failed." };
  if (r.data.created && r.data.username && r.data.password) saveDiscordCreds(r.data.username, r.data.password);
  return r;
}
function goAfterDiscordAuth(data) {
  if (data && (data.created || data.credentials_pending)) {
    location.href = pageHref("welcome");
    return;
  }
  const next = takeDiscordNext();
  location.href = next || pageHref("home");
}
async function redirectIfDiscordCredsPending(session) {
  if (!session) return false;
  const profile = await getProfile(session.user.id);
  if (profile && profile.discord_credentials_pending) {
    location.href = pageHref("welcome");
    return true;
  }
  return false;
}
function goPostAuth() {
  const q = new URLSearchParams(location.search);
  const next = safeAuthReturn(q.get("next") || q.get("return") || q.get("redirect"));
  location.href = next || pageHref("home");
}

function showPreviewLock(access) {
  const main = document.querySelector("main");
  if (!main) return;
  const login = pageHref("login", { next: location.pathname + location.search });
  if (access.setupMissing) {
    main.innerHTML = `<section class="panel preview-lock">
      <span class="page-eyebrow">Private preview</span>
      <h1>CivJobs is not set up yet</h1>
      <p class="sub">This account can open the preview, but the CivJobs database setup has not been applied yet.</p>
    </section>`;
    return;
  }
  main.innerHTML = `<section class="panel preview-lock">
    <span class="page-eyebrow">Private preview</span>
    <h1>CivJobs is not open yet</h1>
    <p class="sub">${access.session
      ? "This preview is only for the head admin and the test accounts."
      : "Log in with the head admin account or a test account to open CivJobs."}</p>
    <p class="row">
      ${access.session ? "" : `<a class="primary" href="${login}">Log in</a>`}
      <a class="btn" href="${CIVSHOPS_PUBLIC}/home/">CivShops</a>
      <a class="btn" href="${PFA_PUBLIC}/">PFA</a>
    </p>
  </section>`;
}

async function guardCivJobs(opts) {
  const o = opts || {};
  await renderNav();
  if (o.publicPage) return civjobsAllowed();
  const access = await civjobsAllowed();
  if (!access.allowed || access.setupMissing) {
    showPreviewLock(access);
    return null;
  }
  return access;
}

function mobileSuggestionLayout() {
  return window.innerWidth <= 720 || window.matchMedia("(pointer: coarse)").matches;
}
function suggestionViewport(input) {
  const vv = window.visualViewport;
  const left = vv ? vv.offsetLeft : 0;
  const top = vv ? vv.offsetTop : 0;
  const width = vv ? vv.width : window.innerWidth;
  const height = vv ? vv.height : window.innerHeight;
  let visibleTop = top + 8;
  const nav = document.getElementById("nav");
  if (nav) {
    const r = nav.getBoundingClientRect();
    if (r.bottom > visibleTop) visibleTop = r.bottom + 6;
  }
  return { left, top, width, height, visibleTop, visibleBottom: top + height - 8 };
}
const suggestionPopovers = new WeakSet();
function showSuggestionLayer(box) {
  if (typeof box.showPopover !== "function" || !box.isConnected) return;
  try {
    if (!suggestionPopovers.has(box)) {
      box.setAttribute("popover", "manual");
      suggestionPopovers.add(box);
      new MutationObserver(() => {
        if (box.hidden && box.matches(":popover-open")) box.hidePopover();
      }).observe(box, { attributes: true, attributeFilter: ["hidden"] });
    }
    if (box.hasAttribute("popover") && !box.matches(":popover-open")) box.showPopover();
  } catch (_) { box.removeAttribute("popover"); }
}
function positionSuggestionDropdown(input, box) {
  if (!input || !box || box.hidden) return;
  showSuggestionLayer(box);
  const v = suggestionViewport(input);
  const r = input.getBoundingClientRect();
  const mobile = mobileSuggestionLayout();
  const margin = mobile ? 10 : 8;
  const width = mobile ? Math.max(0, v.width - margin * 2) : Math.min(Math.max(r.width, 200), v.width - margin * 2);
  const left = mobile ? v.left + margin : Math.max(v.left + margin, Math.min(r.left, v.left + v.width - width - margin));
  const set = (key, value) => box.style.setProperty(key, value, "important");
  set("position", "fixed");
  set("right", "auto");
  set("bottom", "auto");
  set("margin", "0");
  set("z-index", "10000");
  set("background", "var(--panel)");
  set("left", left + "px");
  set("width", width + "px");
  const below = Math.max(0, v.visibleBottom - r.bottom - 4);
  const above = Math.max(0, r.top - v.visibleTop - 4);
  const limit = mobile ? 220 : 280;
  const desired = Math.min(limit, Math.max(box.scrollHeight + 2, 44));
  const openAbove = below < desired && above > below;
  const available = openAbove ? above : below;
  set("max-height", Math.floor(Math.min(limit, available)) + "px");
  const h = box.getBoundingClientRect().height;
  let top = openAbove ? r.top - h - 4 : r.bottom + 4;
  top = Math.max(v.visibleTop, Math.min(top, v.visibleBottom - h));
  set("top", top + "px");
  const actual = box.getBoundingClientRect();
  if (Math.abs(actual.left - left) > .5) set("left", (left - (actual.left - left)) + "px");
  if (Math.abs(actual.top - top) > .5) set("top", (top - (actual.top - top)) + "px");
  const offscreen = r.bottom <= v.visibleTop || r.top >= v.visibleBottom || available < 44;
  set("visibility", offscreen ? "hidden" : "visible");
  box.classList.toggle("suggestion-mobile", mobile);
}
(function () {
  const style = document.createElement("style");
  style.textContent = `.ac-box.suggestion-mobile .ac-item{min-height:44px;padding:10px 12px;font-size:16px}`;
  document.head.appendChild(style);
  function activeDropdown() {
    const input = document.activeElement;
    if (!input) return null;
    const wrap = input.closest(".place-combo");
    if (wrap) {
      const box = wrap.querySelector(".place-combo-list");
      if (box && !box.hidden) return { input, box };
    }
    const shared = document.getElementById("shared-suggestions");
    if (shared && !shared.hidden && input.getAttribute("aria-controls") === shared.id) return { input, box: shared };
    return null;
  }
  function update() {
    const d = activeDropdown();
    if (d) positionSuggestionDropdown(d.input, d.box);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", update);
    window.visualViewport.addEventListener("scroll", update);
  }
  window.addEventListener("resize", update);
  window.addEventListener("scroll", e => {
    if (!(e.target instanceof Element && e.target.classList.contains("ac-box"))) update();
  }, true);
})();

function rankSuggestions(list, query) {
  const q = String(query || "").trim().toLowerCase();
  const starts = [], contains = [];
  for (const item of list || []) {
    const n = String(item).toLowerCase();
    if (!q || n.startsWith(q)) starts.push(item);
    else if (n.includes(q)) contains.push(item);
  }
  return starts.concat(contains).slice(0, 8);
}
function bindSuggestions(input, getList) {
  if (!input || input.dataset.suggestBound) return;
  input.dataset.suggestBound = "1";
  input.setAttribute("autocomplete", "off");
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-controls", "shared-suggestions");
  let box = document.getElementById("shared-suggestions");
  if (!box) {
    box = document.createElement("div");
    box.id = "shared-suggestions";
    box.className = "ac-box";
    box.hidden = true;
    document.body.appendChild(box);
  }
  const close = () => { box.hidden = true; input.setAttribute("aria-expanded", "false"); };
  const open = () => {
    const items = rankSuggestions(typeof getList === "function" ? getList() : getList, input.value);
    if (!items.length) { close(); return; }
    box.innerHTML = items.map(item => `<button type="button" class="ac-item">${esc(item)}</button>`).join("");
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
    positionSuggestionDropdown(input, box);
    box.querySelectorAll(".ac-item").forEach(btn => {
      btn.onmousedown = e => e.preventDefault();
      btn.onclick = () => {
        input.value = btn.textContent;
        close();
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      };
    });
  };
  input.addEventListener("focus", open);
  input.addEventListener("input", open);
  input.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== input) close(); }, 250));
}
function categoryNames() { return CATEGORIES.map(categoryLabel); }
function bindCategoryField(input) {
  bindSuggestions(input, categoryNames);
  input.addEventListener("change", () => {
    const hit = CATEGORIES.find(c => categoryLabel(c).toLowerCase() === input.value.trim().toLowerCase() || c === input.value.trim().toLowerCase());
    if (hit) input.dataset.category = hit;
  });
}
function categoryValue(input) {
  const raw = input.value.trim().toLowerCase();
  return CATEGORIES.find(c => c === raw || categoryLabel(c).toLowerCase() === raw) || input.dataset.category || "";
}

function pfaBannerCropTarget() {
  const y = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const range = maxScroll > 0 ? Math.min(420, maxScroll) : 420;
  const t = Math.max(0, Math.min(1, y / range));
  return t * t * (3 - 2 * t);
}
let pfaCropShown = 0;
let pfaCropFrame = 0;
let pfaCropPrev = 0;
const pfaCropReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
function writePfaBannerCrop(p) {
  document.documentElement.style.setProperty("--pfa-crop", p.toFixed(4));
}
function snapPfaBannerCrop() {
  pfaCropShown = pfaBannerCropTarget();
  writePfaBannerCrop(pfaCropShown);
  document.documentElement.classList.remove("pfa-cropping");
  syncNavHeight();
}
function tickPfaBannerCrop(now) {
  pfaCropFrame = 0;
  const target = pfaBannerCropTarget();
  if (pfaCropReduce.matches) {
    pfaCropShown = target;
    writePfaBannerCrop(pfaCropShown);
    document.documentElement.classList.remove("pfa-cropping");
    pfaCropPrev = 0;
    syncNavHeight();
    return;
  }
  const dt = pfaCropPrev ? Math.min(34, now - pfaCropPrev) : 16;
  pfaCropPrev = now;
  pfaCropShown += (target - pfaCropShown) * (1 - Math.exp(-dt / 80));
  if (Math.abs(target - pfaCropShown) < 0.0015) pfaCropShown = target;
  writePfaBannerCrop(pfaCropShown);
  const moving = pfaCropShown !== target;
  document.documentElement.classList.toggle("pfa-cropping", moving);
  syncNavHeight();
  if (moving) pfaCropFrame = requestAnimationFrame(tickPfaBannerCrop);
  else pfaCropPrev = 0;
}
function queuePfaBannerCrop() {
  if (pfaCropFrame) return;
  pfaCropFrame = requestAnimationFrame(tickPfaBannerCrop);
}
window.addEventListener("scroll", queuePfaBannerCrop, { passive: true });
window.addEventListener("resize", () => {
  syncNavHeight();
  snapPfaBannerCrop();
});
snapPfaBannerCrop();

renderNav().catch(() => {});
