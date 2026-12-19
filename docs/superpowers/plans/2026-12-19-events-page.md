# Σελίδα Events: πλάνο υλοποίησης

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Η σελίδα Quiz Night γίνεται σελίδα για όλα τα events (quiz και πάρτι), και ενημερώνεται από ένα μόνο αρχείο δεδομένων.

**Architecture:** Στατικό site (GitHub Pages, vanilla JS, χωρίς build). Το `js/events-data.js` ορίζει `const EVENTS = [...]`. Το `js/events.js` έχει δύο μέρη. Το πρώτο είναι λογική χωρίς DOM (`EventsCore`), που τη φορτώνει και η Node για τα tests. Το δεύτερο σχεδιάζει την `events.html` και το banner στο `index.html`.

**Tech Stack:** HTML, CSS, vanilla JS, Node 24 (μόνο για τα tests της λογικής, `node --test`).

**Spec:** `docs/superpowers/specs/2026-12-18-events-page-design.md`

## Global Constraints
- Ημερομηνία `ΕΕΕΕ-ΜΜ-ΗΗ`, ώρα `ΩΩ:ΛΛ`, ζώνη ώρας `Europe/Athens` για όλους τους υπολογισμούς.
- Προεπιλεγμένη διάρκεια event: 3 ώρες (αλλάζει με το `durationHours`).
- Τηλέφωνα μόνο από το `SITE` (`js/config.js`). Το «Κλείσε τραπέζι» καλεί το `SITE.phone`.
- Όταν δεν υπάρχει event: «Σύντομα νέα events, ακολούθησέ μας στο Instagram», με link στο `SITE.instagram`.
- CSP χωρίς inline script: όλα τα scripts σε αρχεία, και κάθε κείμενο από τα δεδομένα περνάει από `esc()`.
- Χωρίς φόρμα, χωρίς βαθμολογία, χωρίς τραπέζια ή «Γεμίσαμε».

## Review Focus
- Λάθος ημερομηνία ή ώρα στο αρχείο (π.χ. `15/01/2027`): το event παραλείπεται με `console.warn` και η υπόλοιπη σελίδα δουλεύει (test `skips invalid`).
- Αλλαγή σε θερινή ώρα: event στις 28/3/2027 21:00 δίνει σωστή ώρα UTC 18:00 (test `dst`).
- Δύο events με το ίδιο `id`: κρατιέται το πρώτο και γράφεται `console.warn` (test `duplicate id`).
- Ακυρωμένο event είναι το πιο κοντινό: εμφανίζεται ως κύριο με «Ακυρώθηκε», χωρίς αντίστροφη μέτρηση (test `cancelled stays until end`).
- Το ίδιο όνομα ομάδας με διαφορετικά κενά ή κεφαλαία μετράει ως μία ομάδα στις νίκες (test `win counts normalise`).

---

### Task 1: Λογική events (`EventsCore`) και αρχείο δεδομένων

**Files:**
- Create: `js/events-data.js` (`const EVENTS = [...]`, ελληνικές οδηγίες, quiz #2 με ημερομηνία 2026-12-11 και `winner: ""`)
- Create: `js/events.js` (το μέρος `EventsCore`, στην κορυφή του αρχείου)
- Test: `tests/events-core.test.js`

**Interfaces:**
- Produces `EventsCore` (global στον browser, `module.exports` στη Node):
  - `athensDate(date: string, time: string) -> Date | null` (null σε λάθος μορφή)
  - `prepare(list: object[]) -> Ev[]`, όπου `Ev = {...raw, start: Date, end: Date}`, ταξινομημένα κατά `start`, χωρίς τα λάθος και τα διπλά
  - `status(ev: Ev, now: number) -> "upcoming" | "live" | "ended"`
  - `split(evs: Ev[], now: number) -> { upcoming: Ev[], winners: Ev[], wins: {team: string, count: number}[] }`
    - `upcoming`: όσα δεν έχουν λήξει (τα ακυρωμένα περιλαμβάνονται), με τη σειρά της ώρας έναρξης
    - `winners`: quiz που έχουν λήξει και έχουν μη κενό `winner`, το πιο πρόσφατο πρώτο
    - `wins`: πλήθος νικών ανά ομάδα, από τις περισσότερες στις λιγότερες και μετά αλφαβητικά, με το όνομα όπως γράφτηκε την πιο πρόσφατη φορά

- [ ] Γράψε τα tests: `athensDate("2026-12-11","21:30").toISOString() === "2026-12-11T19:30:00.000Z"`, `dst` (`2027-03-28 21:00` → `18:00Z`), `skips invalid`, `duplicate id`, `status` στα όρια (έναρξη = live, έναρξη + 3 ώρες = ended), `cancelled stays until end`, `winners order`, `win counts normalise` (`"Οι Σοφοί"` και `" οι σοφοί "` → μία ομάδα με count 2).
- [ ] `node --test tests/` → FAIL
- [ ] Υλοποίηση
- [ ] `node --test tests/` → PASS

### Task 2: Σελίδα `events.html` και σχεδίαση από το `events.js`
**Files:** Create `events.html` (από το `quiz.html`), το μέρος DOM του `js/events.js`. Delete `quiz.html`, `js/quiz.js`, `js/quiz-data.js`. Move `images/quiz/quiz-2.jpg` → `images/events/quiz-2.jpg`.
- Ενότητες: `#featured` (κύριο event), `#upcoming` (κάρτες), `#winners` (λίστα + νίκες ανά ομάδα), μήνυμα όταν δεν υπάρχουν events.
- Κάθε event έχει `id` πάνω του για να δουλεύει το `#quiz-3`. Το ημερολόγιο (Google + .ics, UID `${id}@mene-athens`), η κοινοποίηση και το Schema.org αφορούν το κύριο event (για τα ακυρωμένα: `EventCancelled`, χωρίς ημερολόγιο).
- Η αντίστροφη μέτρηση ανανεώνεται κάθε 1 δευτερόλεπτο για όλα τα events. Όταν κάποιο λήξει, η σελίδα σχεδιάζεται ξανά.
- `og:image` → `images/og-image.jpg`.
- Έλεγχος: άνοιγμα στον browser με (α) τα πραγματικά δεδομένα (κανένα επερχόμενο, quiz #2 χωρίς νικητή) και (β) προσωρινά δοκιμαστικά δεδομένα: 1 quiz, 1 πάρτι, 1 ακυρωμένο, 1 live, 2 παλιά quiz με νικητή. Κανένα σφάλμα στην κονσόλα, σε πλάτος 1280 και 390.

### Task 3: CSS
**Files:** Modify `css/style.css` (ενότητα QUIZ NIGHT). Σβήνονται οι κανόνες για φόρμα, chips, check, result, standings και quiz-tables. Προστίθενται `.event-card`, `.badge-cancelled`, `.winners-list`, `.wins-board`, `.events-empty`. Τα χρώματα της αφίσας μένουν ίδια.

### Task 4: Αρχική, μενού, sitemap, privacy, readme
- `index.html`: banner για το επόμενο event (`data-next-event`), κρυμμένο όταν δεν υπάρχει event, φορτώνει `events-data.js` και `events.js`.
- `js/site.js`: NAV `{ href: "events.html", label: "Events" }`.
- `sitemap.xml`: `quiz.html` → `events.html`.
- `privacy.html`: σβήνεται η ενότητα της φόρμας, ξαναμπαίνει «δεν έχει φόρμες… κρατήσεις μόνο τηλεφωνικά». Τα κουμπιά WhatsApp και Viber μένουν στην αναφορά των συνδέσμων.
- `readme.md`: η ενότητα «Quiz Night» γίνεται «Events» με τα νέα βήματα.
- Έλεγχος: καμία αναφορά σε `quiz.html`, `quiz-data`, `QUIZ` (`grep`).
