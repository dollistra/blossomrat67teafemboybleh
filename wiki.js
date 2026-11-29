(() => {
  const panels = [...document.querySelectorAll(".wiki-panel")];
  const hub = document.querySelector(".wiki-hub");
  const crumbs = document.querySelector(".wiki-crumbs");
  const pager = document.querySelector(".wiki-pager");
  const menu = document.querySelector(".side-menu");
  const links = [...document.querySelectorAll(".side-menu a")];
  if (!panels.length || !hub) return;
  // the side menu is the list of pages, in reading order
  const pages = links.slice(1).map((a) => ({ id: a.getAttribute("href").slice(1), label: a.textContent, group: a.parentElement.querySelector("p").textContent }));
  const byId = new Map(pages.map((p) => [p.id, p]));
  const wide = matchMedia("(min-width: 981px)");
  const syncMenu = () => { menu.open = wide.matches; };
  wide.addEventListener("change", syncMenu);
  syncMenu();

  // ---- big lists are fetched the first time they are looked at
  const loading = new Map();
  const load = (root) => {
    const slot = root && (root.matches(".lazy") ? root : root.querySelector(":scope > .lazy"));
    if (!slot) return Promise.resolve();
    if (!loading.has(slot)) {
      loading.set(slot, fetch(slot.dataset.src + "?v=8").then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((html) => { slot.innerHTML = html; snapSoon(); })
        .catch(() => { loading.delete(slot); const note = slot.querySelector(".lazy-note"); if (note) note.firstChild.textContent = "The list could not load. Refresh the page, or: "; }));
    }
    return loading.get(slot);
  };

  // ---- pages with several parts show them as tabs
  document.querySelectorAll(".sub-card").forEach((card) => {
    const parts = [...card.querySelectorAll(":scope > .merged")];
    if (!parts.length) return;
    const title = card.querySelector(":scope > h3");
    const nav = card.querySelector(":scope > nav.jump");
    const labels = new Map([...(nav ? nav.querySelectorAll("a") : [])].map((a) => [a.getAttribute("href").slice(1), a.textContent]));
    const first = document.createElement("div");
    first.className = "tab-part";
    [...card.children].filter((el) => el !== title && el !== nav && !parts.includes(el)).forEach((el) => first.append(el));
    const all = [first, ...parts];
    const bar = document.createElement("div");
    bar.className = "page-tabs";
    all.forEach((part, i) => {
      part.classList.add("tab-part");
      const tab = document.createElement("a");
      tab.href = "#" + (i ? part.id : card.id);
      tab.textContent = i ? labels.get(part.id) || part.id : "Overview";
      bar.append(tab);
    });
    if (nav) nav.remove();
    title.after(bar, first);
  });
  const showTab = (card, target) => {
    const parts = [...card.querySelectorAll(":scope > .tab-part")];
    if (!parts.length) return load(card);
    const active = parts.find((p) => p === target || p.contains(target)) || parts[0];
    parts.forEach((p) => p.classList.toggle("is-away", p !== active));
    card.querySelectorAll(":scope > .page-tabs a").forEach((a, i) => { if (parts[i] === active) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    return load(active);
  };

  // Which page holds this element: a topic card, the survival basics, or a whole panel.
  const pageFor = (target) => {
    const panel = target && target.closest(".wiki-panel");
    if (!panel) return null;
    const card = target.closest(".sub-card");
    if (card && byId.has(card.id)) return { page: byId.get(card.id), panel, card };
    let id = panel.id;
    if (!byId.has(id)) id = (pages.find((p) => panel.contains(document.getElementById(p.id))) || {}).id;
    return { page: byId.get(id), panel, card: null };
  };

  const show = (found) => {
    hub.hidden = !!found;
    crumbs.hidden = pager.hidden = !found;
    panels.forEach((panel) => {
      const on = !!found && panel === found.panel;
      panel.classList.toggle("is-active", on);
      if (!on) return;
      const body = panel.querySelector(":scope > .board-body");
      // card: only that card. Survival basics and joining: everything that is not a page of its own. Otherwise the whole panel.
      const split = panel.id === "smp" || panel.id === "joining";
      [...body.children].forEach((child) => {
        const ownPage = child.classList.contains("sub-card") && byId.has(child.id);
        child.classList.toggle("is-away", found.card ? child !== found.card : split && (ownPage || child.classList.contains("jump")));
      });
      panel.classList.toggle("is-single", !!found.card);
    });
    const id = found ? found.page.id : "home";
    links.forEach((a) => { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.title = found ? found.page.label + " | Blossom Vale Wiki" : "Wiki | Blossom Vale";
    if (found) {
      crumbs.querySelector(".crumb-group").textContent = found.page.group;
      crumbs.querySelector(".crumb-page").textContent = found.page.label;
      const i = pages.indexOf(found.page);
      [[".pager-prev", pages[i - 1], "← "], [".pager-next", pages[i + 1], ""]].forEach(([sel, p, arrow]) => {
        const a = pager.querySelector(sel);
        a.hidden = !p;
        if (p) { a.href = "#" + p.id; a.textContent = arrow ? arrow + p.label : p.label + " →"; }
      });
    }
    snapBoards();
  };

  // A link can point at a page (#claims, #rules) or at something inside one (#recipes, #punishments).
  const route = (move) => {
    const hash = decodeURIComponent(location.hash.slice(1));
    const target = hash && hash !== "home" ? document.getElementById(hash) : null;
    const found = target ? pageFor(target) : null;
    show(found && found.page ? found : null);
    const ready = found && found.card ? showTab(found.card, target) : Promise.resolve();
    if (target && target.tagName === "DETAILS") target.open = true;
    if (!wide.matches) menu.open = false;
    if (move) requestAnimationFrame(() => {
      const inside = target && found && target !== found.panel && target !== found.card && !target.classList.contains("tab-part");
      if (inside) target.scrollIntoView({ block: "start" });
      else if (hash) document.querySelector(".wiki-content").scrollIntoView({ block: "start" });
    });
    return ready;
  };

  // Make every board end on a plank line so the wood joins the bottom vines without a visible seam.
  const snapBoards = () => {
    document.querySelectorAll(".board").forEach((board) => {
      const body = board.querySelector(".board-body");
      if (!body || board.hasAttribute("data-static") || board.offsetParent === null) return;
      const k = parseFloat(getComputedStyle(board).getPropertyValue("--k")) || 0.62;
      const unit = 87 * k, offset = 63.5 * k;
      body.style.minHeight = "0px";
      const natural = body.getBoundingClientRect().height;
      body.style.minHeight = (offset + Math.ceil((natural - offset) / unit) * unit).toFixed(2) + "px";
    });
  };
  let snapTimer;
  const snapSoon = () => { clearTimeout(snapTimer); snapTimer = setTimeout(snapBoards, 60); };
  window.addEventListener("resize", snapSoon);
  document.addEventListener("toggle", snapSoon, true);
  document.addEventListener("input", snapSoon);
  window.addEventListener("load", snapBoards);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snapBoards);
  document.querySelectorAll(".shot-frame img").forEach((img) => img.addEventListener("load", snapBoards));

  // Back to top
  const toTop = document.querySelector(".to-top");
  if (toTop) {
    const check = () => toTop.classList.toggle("is-visible", window.scrollY > 700);
    window.addEventListener("scroll", check, { passive: true });
    check();
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  }

  // ---- search boxes on the lists: rows or cards that don't match are hidden, and groups with a match open
  const filterList = (box) => {
    const page = document.getElementById(box.dataset.list);
    const q = box.value.trim().toLowerCase();
    page.querySelectorAll(".list-group, .gal-group, .shop-group").forEach((group) => {
      if (group.dataset.open === undefined) group.dataset.open = group.open ? "1" : "";
      let hits = 0;
      group.querySelectorAll("tbody tr, .list-item, .gal-item").forEach((item) => {
        const hit = !q || item.textContent.toLowerCase().includes(q);
        item.hidden = !hit;
        if (hit) hits += 1;
      });
      group.hidden = !!q && !hits;
      group.open = q ? hits > 0 : !!group.dataset.open;
    });
  };
  document.addEventListener("input", (e) => { if (e.target.matches(".list-filter")) filterList(e.target); });

  window.addEventListener("hashchange", () => route(true));
  route(!!location.hash);

  // ---- search on every page: pages, items, furniture, dishes, fish and more
  const search = document.querySelector("#wiki-search");
  const results = document.querySelector("#wiki-results");
  if (search && results) {
    let asked = false;
    const need = (then) => {
      if (window.WIKI_INDEX) { then(); return; }
      if (asked) return;
      asked = true;
      const script = document.createElement("script");
      script.src = "./wiki-search.js?v=5";
      script.onload = then;
      script.onerror = () => { asked = false; };
      document.head.append(script);
    };
    const open = ([name, , page, filter, spot]) => {
      search.value = ""; results.replaceChildren();
      if (location.hash !== "#" + page) history.pushState(null, "", "#" + page);
      route(!spot).then(() => {
        const cmd = page === "commands" && document.querySelector("#cmd-filter");
        if (cmd) { cmd.value = spot ? "" : name; cmd.dispatchEvent(new Event("input", { bubbles: true })); if (!spot) cmd.scrollIntoView({ block: "center" }); }
        const box = filter && document.querySelector('.list-filter[data-list="' + page + '"]');
        if (box) { box.value = filter; filterList(box); box.scrollIntoView({ block: "start" }); }
        if (!spot) return;
        // a match in the page text: open what hides it, bring it into view and light it up for a moment
        for (let d = spot.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
        requestAnimationFrame(() => {
          spot.scrollIntoView({ block: "center" });
          spot.classList.add("search-spot");
          setTimeout(() => spot.classList.remove("search-spot"), 2500);
        });
      });
    };
    // the words on the pages themselves, read once from the page (the big lists are covered by the names in wiki-search.js)
    let texts = null;
    const pageTexts = () => texts || (texts = [...document.querySelectorAll(".wiki-panel :is(p, li, tr, details.faq)")]
      .filter((el) => !el.closest("nav, .lazy, thead") && !el.parentElement.closest("li, tr, details.faq"))
      .map((el) => {
        const found = pageFor(el);
        if (!found || !found.page) return null;
        let heading = el.matches("details") ? el.querySelector("summary").textContent : "";
        // otherwise the nearest heading above it on the same page
        for (let at = el; !heading && at && !at.matches(".wiki-panel"); at = at.parentElement) {
          for (let s = at.previousElementSibling; s && !heading; s = s.previousElementSibling) if (s.matches("h3, h4, h5")) heading = s.textContent;
        }
        const cells = el.matches("tr") ? [...el.cells] : el.matches("details") ? [...el.children].filter((c) => c.tagName !== "SUMMARY") : [el];
        const body = cells.map((c) => c.textContent.trim()).join(" ").replace(/\s+/g, " ");
        heading = heading.trim() || found.page.label;
        return { el, heading, body, label: found.page.label, page: el.parentElement.closest("[id]").id, head: heading.toLowerCase(), all: (found.page.label + " " + heading + " " + body).toLowerCase() };
      }).filter(Boolean));

    // words that carry no meaning in a question such as "how do I claim"
    const FILLER = new Set("a an and are at be can cant do does dont for from get how i if in is isnt it its make making me my not of on or please the there this to what whats when where wheres why whys will with work working works you your".split(" "));
    const plain = (text) => text.toLowerCase().replace(/['\u2019]/g, "");
    const wordsOf = (q) => {
      const all = plain(q).split(/[^a-z0-9/]+/).filter(Boolean);
      const useful = all.filter((w) => !FILLER.has(w));
      return (useful.length ? useful : all).map((w) => w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
    };
    // edits between two words, counting two swapped letters as one
    const distance = (x, y) => {
      const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
      for (let j = 1; j <= y.length; j += 1) d[0][j] = j;
      for (let i = 1; i <= x.length; i += 1) for (let j = 1; j <= y.length; j += 1) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      return d[x.length][y.length];
    };
    // a word found nowhere is swapped for the closest word the wiki does use
    let vocab = null;
    const spell = (word) => {
      if (!vocab) {
        vocab = new Map();
        [...window.WIKI_INDEX.map((e) => e[0] + " " + e[1]), ...pageTexts().map((t) => t.all)]
          .forEach((text) => plain(text).split(/[^a-z]+/).forEach((w) => { if (w.length > 2) vocab.set(w, (vocab.get(w) || 0) + 1); }));
      }
      if (word.length < 4 || /[^a-z]/.test(word) || [...vocab.keys()].some((w) => w.includes(word))) return word;
      let best = word, score = word.length < 7 ? 1.5 : 2.5, seen = 0;
      vocab.forEach((count, w) => {
        if (Math.abs(w.length - word.length) > 2) return;
        const d = distance(word, w);
        if (d < score || (d === score && count > seen)) { best = w; score = d; seen = count; }
      });
      return best;
    };
    const startsWord = (text, term) => { for (let i = text.indexOf(term); i >= 0; i = text.indexOf(term, i + 1)) if (!i || !/[a-z0-9]/.test(text[i - 1])) return true; return false; };

    const note = (text) => { const li = document.createElement("li"); li.className = "none"; li.textContent = text; results.append(li); };
    const add = (entry, title, kind, line) => {
      const li = document.createElement("li"), a = document.createElement("a"), name = document.createElement("span"), small = document.createElement("small");
      a.href = "#" + entry[2]; name.textContent = title; small.textContent = kind;
      a.append(name, small);
      if (line) { const more = document.createElement("em"); more.textContent = line; a.append(more); }
      a.addEventListener("click", (e) => { e.preventDefault(); open(entry); });
      li.append(a); results.append(li);
    };
    const find = (terms, q) => {
      const rank = (e) => { const n = plain(e[0]); return n === q ? 0 : n.startsWith(q) ? 1 : e[1] === "Page" ? 2 : terms.every((t) => n.includes(t)) ? 3 : 4; };
      const names = window.WIKI_INDEX.filter((e) => { const hay = plain(e[0] + " " + e[1]); return terms.every((t) => hay.includes(t)); })
        .sort((x, y) => rank(x) - rank(y) || x[0].localeCompare(y[0]));
      // headings that hold the words come first; one result for each heading
      const seen = new Set();
      const inText = pageTexts().filter((t) => terms.every((w) => startsWord(plain(t.all), w)))
        .map((t) => ({ t, score: terms.filter((w) => startsWord(plain(t.head), w)).length }))
        .sort((x, y) => y.score - x.score)
        .map((x) => x.t)
        .filter((t) => { const key = t.label + "|" + t.heading; if (seen.has(key)) return false; seen.add(key); return true; });
      return { names, inText };
    };
    const run = () => {
      const q = plain(search.value.trim());
      results.replaceChildren();
      if (q.length < 2 || !window.WIKI_INDEX) return;
      let terms = wordsOf(q);
      if (!terms.length) return;
      let hits = find(terms, q);
      if (!hits.names.length && !hits.inText.length) {
        const fixed = terms.map(spell);
        if (fixed.join(" ") !== terms.join(" ")) {
          terms = fixed; hits = find(terms, terms.join(" "));
          if (hits.names.length || hits.inText.length) note("Showing results for \u201c" + terms.join(" ") + "\u201d");
        }
      }
      if (!hits.names.length && !hits.inText.length) { note("Nothing found. Try another word."); return; }
      // pages and exact names, then headings that answer the words, then everything else
      const first = hits.names.filter((e) => e[1] === "Page" || plain(e[0]) === terms.join(" ") || plain(e[0]) === q);
      const named = new Set(hits.names.slice(0, 12).map((e) => plain(e[0])));
      const body = hits.inText.filter((t) => !named.has(plain(t.heading)));
      const headed = body.filter((t) => terms.every((w) => startsWord(plain(t.head), w))).slice(0, 3);
      const names = hits.names.filter((e) => !first.includes(e)).slice(0, hits.inText.length ? 5 : 12);
      const text = body.filter((t) => !headed.includes(t));
      const addName = (e) => add(e, e[0], e[1]);
      const addText = (t) => {
        const at = Math.max(0, plain(t.body).indexOf(terms[0]) - 40);
        const line = (at ? "…" : "") + t.body.slice(at, at + 110).trim() + (at + 110 < t.body.length ? "…" : "");
        add([t.heading, "", t.page, "", t.el], t.heading, t.label, line);
      };
      first.slice(0, 4).forEach(addName);
      headed.forEach(addText);
      names.forEach(addName);
      text.slice(0, Math.max(0, 12 - results.querySelectorAll("a").length)).forEach(addText);
    };
    search.addEventListener("focus", () => need(run));
    search.addEventListener("input", () => need(run));
    search.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { search.value = ""; results.replaceChildren(); }
      const a = results.querySelector("a");
      if (e.key === "Enter" && a) { e.preventDefault(); a.click(); }
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".wiki-search")) results.replaceChildren(); });
  }

  // Copy the Java address
  document.querySelectorAll(".copy-btn").forEach((button) => {
    const label = button.textContent;
    button.addEventListener("click", async () => {
      const text = button.dataset.copy;
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
        else {
          const field = document.createElement("textarea");
          field.value = text; field.setAttribute("readonly", ""); field.style.cssText = "position:fixed;opacity:0";
          document.body.append(field); field.select();
          const ok = document.execCommand("copy"); field.remove();
          if (!ok) throw new Error("copy failed");
        }
        button.textContent = "Copied!";
      } catch {
        button.textContent = "Select and copy";
      }
      setTimeout(() => { button.textContent = label; }, 1800);
    });
  });

  // Pictures open bigger
  const viewer = document.querySelector(".gal-view");
  if (viewer && viewer.showModal) {
    document.addEventListener("click", (e) => {
      const button = e.target.closest(".gal-open");
      if (!button) return;
      const img = viewer.querySelector("img");
      img.src = button.dataset.full; img.alt = button.dataset.caption;
      viewer.querySelector("p").textContent = button.dataset.caption + (button.dataset.text ? ": " + button.dataset.text : "");
      viewer.showModal();
    });
    viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
  }

  // Command filter
  const filter = document.querySelector("#cmd-filter");
  const count = document.querySelector("#cmd-count");
  const groups = [...document.querySelectorAll(".cmd-group:not(.shop-group)")];
  if (filter) {
    const defaults = groups.map((group) => group.open);
    filter.addEventListener("input", () => {
      const query = filter.value.trim().toLowerCase();
      let shown = 0;
      groups.forEach((group, index) => {
        let matches = 0;
        group.querySelectorAll("tbody tr").forEach((row) => {
          const hit = !query || row.textContent.toLowerCase().includes(query);
          row.hidden = !hit;
          if (hit) matches += 1;
        });
        group.hidden = query && !matches;
        group.open = query ? matches > 0 : defaults[index];
        shown += query ? matches : 0;
      });
      count.textContent = query ? (shown ? shown + " found" : "Nothing found. Try another word.") : "";
    });
  }
})();
