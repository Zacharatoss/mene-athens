/* Events: αντίστροφη μέτρηση, λίστα, νικητές quiz, ημερολόγιο, κοινοποίηση, banner αρχικής.
   Τα δεδομένα έρχονται από js/events-data.js. Εδώ δεν χρειάζεται να αλλάξεις κάτι κάθε εβδομάδα. */

/* =========================================================
   ΛΟΓΙΚΗ (χωρίς σελίδα, ελέγχεται με tests/events-core.test.js)
   ========================================================= */
const EventsCore = (function () {
  const TZ = "Europe/Athens";
  const HOUR = 3600e3;
  const DEFAULT_HOURS = 3;

  /* Ημερομηνία & ώρα Ελλάδας -> στιγμή, ανεξάρτητα από τη ζώνη ώρας του επισκέπτη.
     Επιστρέφει null αν η μορφή δεν είναι ΕΕΕΕ-ΜΜ-ΗΗ και ΩΩ:ΛΛ ή η ημερομηνία δεν υπάρχει. */
  function athensDate(date, time) {
    const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date ?? "").trim());
    const tm = /^(\d{1,2}):(\d{2})$/.exec(String(time ?? "").trim());
    if (!dm || !tm) return null;
    const [y, mo, d, h, mi] = [dm[1], dm[2], dm[3], tm[1], tm[2]].map(Number);
    if (h > 23 || mi > 59) return null;
    const wanted = Date.UTC(y, mo - 1, d, h, mi);
    const check = new Date(wanted);
    if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null; // π.χ. 30 Φεβρουαρίου
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    let t = wanted;
    for (let i = 0; i < 2; i++) {
      const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, Number(x.value)]));
      t += wanted - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    }
    return new Date(t);
  }

  /* Ελέγχει τα events, προσθέτει start/end, πετάει τα λάθος και τα διπλά, ταξινομεί κατά ώρα. */
  function prepare(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((raw, i) => {
      const label = raw && raw.id ? `«${raw.id}»` : `#${i + 1}`;
      if (!raw || typeof raw !== "object") return;
      const id = String(raw.id ?? "").trim();
      if (!id) return console.warn(`events-data.js: το event ${label} δεν έχει id, παραλείπεται.`);
      if (seen.has(id)) return console.warn(`events-data.js: το id «${id}» υπάρχει δύο φορές, κρατάμε μόνο το πρώτο.`);
      const start = athensDate(raw.date, raw.time);
      if (!start) return console.warn(`events-data.js: το event ${label} έχει λάθος date/time (γράψε π.χ. date: "2027-01-15", time: "21:00"), παραλείπεται.`);
      const hours = Number(raw.durationHours) > 0 ? Number(raw.durationHours) : DEFAULT_HOURS;
      seen.add(id);
      out.push({ ...raw, id, start, end: new Date(start.getTime() + hours * HOUR) });
    });
    return out.sort((a, b) => a.start - b.start);
  }

  function status(ev, now) {
    return now < ev.start ? "upcoming" : now < ev.end ? "live" : "ended";
  }

  const teamKey = (s) => String(s).trim().replace(/\s+/g, " ").toLocaleLowerCase("el");

  function split(evs, now) {
    const upcoming = evs.filter((e) => status(e, now) !== "ended");
    const winners = evs
      .filter((e) => e.type === "quiz" && !e.cancelled && status(e, now) === "ended" && String(e.winner ?? "").trim())
      .reverse();
    const map = new Map(); // winners είναι ήδη από το πιο πρόσφατο: το πρώτο όνομα που βρίσκουμε κρατιέται
    winners.forEach((e) => {
      const k = teamKey(e.winner);
      if (!map.has(k)) map.set(k, { team: String(e.winner).trim().replace(/\s+/g, " "), count: 0 });
      map.get(k).count++;
    });
    const wins = [...map.values()].sort((a, b) => b.count - a.count || a.team.localeCompare(b.team, "el"));
    return { upcoming, winners, wins };
  }

  return { TZ, athensDate, prepare, status, split };
})();

if (typeof module !== "undefined" && module.exports) module.exports = EventsCore;

/* =========================================================
   ΣΕΛΙΔΑ
   ========================================================= */
(function () {
  if (typeof document === "undefined") return;
  // Αν το events-data.js έχει συντακτικό λάθος (π.χ. λείπει κόμμα), δεν φορτώνεται καθόλου:
  // τότε δείχνουμε «Σύντομα νέα events» αντί για κενή σελίδα.
  if (typeof EVENTS === "undefined") {
    console.error("events-data.js: το αρχείο δεν φορτώθηκε, μάλλον λείπει κόμμα, αγκύλη ή εισαγωγικό. Δες το πρώτο κόκκινο μήνυμα στην κονσόλα για τη γραμμή.");
  }
  const C = EventsCore;
  const TZ = C.TZ;
  const evs = C.prepare(typeof EVENTS === "undefined" ? [] : EVENTS);

  const TYPE_LABEL = { quiz: "Quiz Night", party: "Πάρτι" };
  const typeLabel = (e) => TYPE_LABEL[e.type] || "Event";
  const name = (e) => {
    const base = String(e.title ?? "").trim() || typeLabel(e);
    return e.type === "quiz" && e.quizNumber ? `${base} #${e.quizNumber}` : base;
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const longDate = (d) => cap(new Intl.DateTimeFormat("el-GR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(d));
  const shortDate = (d) => new Intl.DateTimeFormat("el-GR", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(d);
  const when = (e) => `${longDate(e.start)}, ${e.time}`;
  const pageUrl = (e) => new URL(`events.html${e ? `#${encodeURIComponent(e.id)}` : ""}`, location.href).href;
  const igLink = `<a href="https://www.instagram.com/${esc(SITE.instagram)}/" target="_blank" rel="noopener">Instagram</a>`;
  const phones = [[SITE.phone, SITE.phoneDisplay], [SITE.mobile, SITE.mobileDisplay]].filter(([t]) => t);
  const posterImg = (e, cls = "") => e.poster
    ? `<img${cls ? ` class="${cls}"` : ""} src="${esc(e.poster)}" alt="Αφίσα: ${esc(name(e))}. ${esc(when(e))}, ${esc(SITE.address)}." width="900" height="1600" loading="lazy">`
    : `<div class="event-ph${cls ? ` ${cls}` : ""}" aria-hidden="true">${esc(typeLabel(e))}</div>`;

  /* ---------- Αντίστροφη μέτρηση ---------- */
  function countdownHtml(e, now) {
    if (e.cancelled) return [`<p class="cd-msg"><span class="badge-cancelled">Ακυρώθηκε</span></p>`, "Το event ακυρώθηκε"];
    const s = C.status(e, now);
    if (s === "live") return [`<p class="cd-msg"><span class="live-dot" aria-hidden="true"></span>Γίνεται τώρα!</p>`, "Γίνεται τώρα"];
    const diff = e.start - now;
    const d = Math.floor(diff / 864e5);
    const h = Math.floor((diff % 864e5) / 36e5);
    const m = Math.floor((diff % 36e5) / 6e4);
    const sec = Math.floor((diff % 6e4) / 1e3);
    const cells = [[d, d === 1 ? "μέρα" : "μέρες"], [h, h === 1 ? "ώρα" : "ώρες"], [m, "λεπτά"], [sec, "δευτ."]];
    return [
      cells.map(([n, l], i) => `<div class="cd-cell${i === 3 ? " cd-sec" : ""}"><strong>${String(n).padStart(2, "0")}</strong><span>${l}</span></div>`).join(""),
      `Απομένουν ${d} μέρες, ${h} ώρες και ${m} λεπτά`,
    ];
  }

  const byId = new Map(evs.map((e) => [e.id, e]));
  let lastKey = "";
  const upcomingKey = (now) => C.split(evs, now).upcoming.map((e) => `${e.id}:${C.status(e, now)}`).join("|");

  function tick() {
    const now = Date.now();
    if (upcomingKey(now) !== lastKey) { render(now); return; } // κάποιο event ξεκίνησε ή τελείωσε
    document.querySelectorAll("[data-countdown]").forEach((box) => {
      const e = byId.get(box.dataset.countdown);
      if (!e) return;
      const [html, label] = countdownHtml(e, now);
      box.innerHTML = html;
      box.setAttribute("aria-label", label);
    });
  }

  /* ---------- Ημερολόγιο ---------- */
  const utc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const calTitle = (e) => `${name(e)} · ${SITE.name}`;
  const calDetails = (e) => [e.info, `Κρατήσεις: ${phones.map((p) => p[1]).join(", ")}`, pageUrl(e)].filter(Boolean).join("\n");
  const googleCal = (e) => "https://calendar.google.com/calendar/render?action=TEMPLATE"
    + `&text=${encodeURIComponent(calTitle(e))}&dates=${utc(e.start)}/${utc(e.end)}`
    + `&details=${encodeURIComponent(calDetails(e))}&location=${encodeURIComponent(SITE.mapsQuery)}`;

  let icsUrl = null;
  function icsHref(e) {
    const icsText = (s) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
    const enc = new TextEncoder(); // γραμμές .ics έως 75 bytes (τα ελληνικά πιάνουν 2 bytes)
    const fold = (line) => {
      let out = "", cur = "", bytes = 0;
      for (const ch of line) {
        const b = enc.encode(ch).length;
        if (bytes + b > 73) { out += cur + "\r\n "; cur = ""; bytes = 1; }
        cur += ch; bytes += b;
      }
      return out + cur;
    };
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mene Athens//Events//EL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${e.id}@mene-athens`,
      `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(e.start)}`, `DTEND:${utc(e.end)}`,
      `SUMMARY:${icsText(calTitle(e))}`, `DESCRIPTION:${icsText(calDetails(e))}`,
      `LOCATION:${icsText(SITE.mapsQuery)}`, `URL:${pageUrl(e)}`,
      "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${icsText(`${name(e)} σε 2 ώρες!`)}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].map(fold).join("\r\n");
    if (icsUrl) URL.revokeObjectURL(icsUrl);
    icsUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    return icsUrl;
  }

  /* ---------- Κομμάτια σελίδας ---------- */
  function featuredHtml(e, now) {
    const open = !e.cancelled;
    const upcoming = open && C.status(e, now) === "upcoming";
    return `
      <article class="quiz-hero-grid featured${e.cancelled ? " is-cancelled" : ""}" id="${esc(e.id)}">
        ${e.poster ? `<a class="quiz-poster" href="${esc(e.poster)}" target="_blank" rel="noopener" title="Άνοιγμα της αφίσας σε πλήρες μέγεθος">${posterImg(e)}</a>` : `<div class="quiz-poster">${posterImg(e)}</div>`}
        <div class="quiz-info">
          <span class="quiz-kicker">Επόμενο event · ${esc(typeLabel(e))}</span>
          <h1 class="quiz-title"><span class="gold">${esc(name(e))}</span></h1>
          ${e.info ? `<p class="quiz-theme">${esc(e.info)}</p>` : ""}
          <div class="quiz-when"><strong>${esc(longDate(e.start))}</strong><span>${esc(e.time)}</span></div>
          <div class="countdown" data-countdown="${esc(e.id)}" role="timer"></div>
          ${open ? `
          <div class="quiz-boxes">
            <div class="quiz-box">
              <span class="quiz-box-label">Κρατήσεις</span>
              ${phones.map(([t, d]) => `<a href="tel:${esc(t)}">${esc(d)}</a>`).join("")}
            </div>
            <div class="quiz-box">
              <span class="quiz-box-label">Διεύθυνση</span>
              <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.mapsQuery)}" target="_blank" rel="noopener">${esc(SITE.address)}</a>
            </div>
          </div>
          <div class="btn-row"><a class="btn btn-moon" href="tel:${esc(SITE.phone)}">Κλείσε τραπέζι</a></div>` : `
          <p class="muted">Το event αυτό ακυρώθηκε. Για ό,τι χρειαστείς, πάρε μας τηλέφωνο στο <a href="tel:${esc(SITE.phone)}">${esc(SITE.phoneDisplay)}</a>.</p>`}
          ${upcoming ? `
          <div class="cal-row">
            <span>Βάλ' το στο ημερολόγιο:</span>
            <a class="share-btn" href="${esc(googleCal(e))}" target="_blank" rel="noopener">Google Calendar</a>
            <a class="share-btn" href="${icsHref(e)}" download="${esc(e.id)}.ics">iPhone / Outlook</a>
          </div>` : ""}
          ${open ? `
          <div class="cal-row" data-share>
            <span>Πες το στην παρέα:</span>
            <button type="button" class="share-btn" data-share-native hidden>Κοινοποίηση</button>
            <a class="share-btn" data-share-wa href="#" target="_blank" rel="noopener">WhatsApp</a>
            <a class="share-btn" data-share-viber href="#">Viber</a>
            <button type="button" class="share-btn" data-share-copy>Αντιγραφή</button>
          </div>` : ""}
        </div>
      </article>`;
  }

  function cardHtml(e) {
    return `
      <article class="event-card${e.cancelled ? " is-cancelled" : ""}" id="${esc(e.id)}">
        ${e.poster ? `<a class="event-card-poster" href="${esc(e.poster)}" target="_blank" rel="noopener">${posterImg(e)}</a>` : `<div class="event-card-poster">${posterImg(e)}</div>`}
        <div class="event-card-body">
          <span class="quiz-kicker">${esc(typeLabel(e))}</span>
          <h3>${esc(name(e))}</h3>
          <p class="event-card-when">${esc(when(e))}</p>
          ${e.info ? `<p class="event-card-info">${esc(e.info)}</p>` : ""}
          <div class="countdown countdown--mini" data-countdown="${esc(e.id)}" role="timer"></div>
          ${e.cancelled ? "" : `<a class="btn btn-moon btn-small" href="tel:${esc(SITE.phone)}">Κλείσε τραπέζι</a>`}
        </div>
      </article>`;
  }

  function bindShare(e) {
    const box = document.querySelector("[data-share]");
    if (!box) return;
    const text = `Πάμε ${name(e)} στη Μήνη; ${when(e)}, ${SITE.address}.`;
    const full = `${text}\n${pageUrl(e)}`;
    box.querySelector("[data-share-wa]").href = `https://wa.me/?text=${encodeURIComponent(full)}`;
    box.querySelector("[data-share-viber]").href = `viber://forward?text=${encodeURIComponent(full)}`;
    const native = box.querySelector("[data-share-native]");
    if (navigator.share) {
      native.hidden = false;
      native.addEventListener("click", () => navigator.share({ title: `${name(e)} · ${SITE.name}`, text, url: pageUrl(e) }).catch(() => {}));
    }
    const copy = box.querySelector("[data-share-copy]");
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(full); copy.textContent = "Αντιγράφηκε ✓"; }
      catch { copy.textContent = "Δεν αντιγράφηκε"; }
      setTimeout(() => { copy.textContent = "Αντιγραφή"; }, 2200);
    });
  }

  /* Δεδομένα για την αναζήτηση Google (Schema.org Event) */
  function structuredData(list) {
    document.querySelectorAll("script[data-events-ld]").forEach((s) => s.remove());
    if (!list.length) return;
    const [street, locality] = SITE.address.split(",").map((s) => s.trim());
    const zip = (SITE.mapsQuery.match(/\d{3}\s?\d{2}/) || [""])[0];
    const ld = list.map((e) => ({
      "@context": "https://schema.org",
      "@type": "Event",
      name: name(e),
      description: e.info || `${typeLabel(e)} στη ${SITE.name}.`,
      startDate: e.start.toISOString(),
      endDate: e.end.toISOString(),
      eventStatus: e.cancelled ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place", name: SITE.name,
        address: { "@type": "PostalAddress", streetAddress: street, addressLocality: locality, postalCode: zip, addressCountry: "GR" },
      },
      ...(e.poster ? { image: [new URL(e.poster, location.href).href] } : {}),
      organizer: { "@type": "Organization", name: SITE.name, url: new URL("./", location.href).href },
      url: pageUrl(e),
    }));
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.dataset.eventsLd = "";
    tag.textContent = JSON.stringify(ld);
    document.head.appendChild(tag);
  }

  /* ---------- Σχεδίαση ---------- */
  let scrolledToHash = false;
  function render(now) {
    lastKey = upcomingKey(now);
    const { upcoming, winners, wins } = C.split(evs, now);

    // Σελίδα events
    const featured = document.getElementById("featured");
    if (featured) {
      const [first, ...rest] = upcoming;
      featured.innerHTML = first
        ? featuredHtml(first, now)
        : `<div class="events-empty">
             <span class="moon moon--full" aria-hidden="true"></span>
             <h1>Σύντομα <em>νέα events</em></h1>
             <p>Ετοιμάζουμε τις επόμενες βραδιές. Ακολούθησέ μας στο ${igLink} για να μαθαίνεις πρώτος.</p>
           </div>`;
      if (first && !first.cancelled) bindShare(first);

      const upSection = document.getElementById("upcoming-section");
      document.getElementById("upcoming").innerHTML = rest.map(cardHtml).join("");
      upSection.hidden = !rest.length;

      const winSection = document.getElementById("winners-section");
      winSection.hidden = !winners.length;
      document.getElementById("winners").innerHTML = winners.map((e) => `
        <li>
          <span class="winners-meta">${esc(name(e))} · ${esc(shortDate(e.start))}</span>
          <strong class="winners-team"><span class="trophy" aria-hidden="true">★</span>${esc(String(e.winner).trim())}</strong>
        </li>`).join("");
      document.getElementById("wins").innerHTML = wins.map((w) => `
        <li><span>${esc(w.team)}</span><strong>${w.count} ${w.count === 1 ? "νίκη" : "νίκες"}</strong></li>`).join("");

      structuredData(upcoming);

      if (!scrolledToHash && location.hash) {
        scrolledToHash = true;
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) target.scrollIntoView({ behavior: "instant" }); // το περιεχόμενο φτιάχνεται με JS, οπότε ο browser δεν βρίσκει μόνος του το #id
      }
    }

    // Banner στην αρχική: το επόμενο event που δεν έχει ακυρωθεί
    document.querySelectorAll("[data-next-event]").forEach((box) => {
      const e = upcoming.find((x) => !x.cancelled);
      box.hidden = !e;
      if (!e) { box.innerHTML = ""; return; }
      box.innerHTML = `
        <div class="container quiz-teaser-inner">
          ${posterImg(e, "quiz-teaser-poster")}
          <div class="quiz-teaser-text">
            <span class="quiz-kicker">Επόμενο event · ${esc(typeLabel(e))}</span>
            <strong class="quiz-teaser-theme">${esc(name(e))}</strong>
            <span class="quiz-teaser-when">${esc(when(e))}</span>
          </div>
          <div class="countdown countdown--mini" data-countdown="${esc(e.id)}" role="timer"></div>
          <a class="btn btn-moon" href="events.html#${encodeURIComponent(e.id)}">Δες τα events →</a>
        </div>`;
    });

    tick();
  }

  render(Date.now());
  setInterval(tick, 1000);
})();
