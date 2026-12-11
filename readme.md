# Μήνη Athens · Ιστοσελίδα (πρότυπο)

Live: https://zacharatoss.github.io/mene-athens/

Στατική ιστοσελίδα (HTML/CSS/JS). Δεν χρειάζεται εγκατάσταση. Ανοίγεις το `index.html` στον browser.

## Σελίδες
| Αρχείο | Περιεχόμενο |
|---|---|
| `index.html` | Αρχική: hero, πρωί/μεσημέρι/βράδυ, κριτικές, κράτηση, delivery |
| `menu.html` | Μενού. **Αυτή τη διεύθυνση βάζεις στο QR code.** |
| `about.html` | Για εμάς (προσωρινό κείμενο) |
| `contact.html` | Τηλέφωνο, διεύθυνση, ωράριο, χάρτης (φορτώνει μόνο με κλικ) |
| `privacy.html` | Πολιτική απορρήτου |

## Πώς αλλάζω…
- **Το μενού και τις τιμές** → `js/menu-data.js` (οδηγίες μέσα στο αρχείο)
- **Τηλέφωνο, email, ωράριο, Instagram, κριτικές, delivery link** → `js/config.js`
- **Λογότυπο** → `images/logo.png` (ρύθμιση `logo` στο `js/config.js`)
- **Ωράριο** → `hours`, `openTime`, `closeTime` στο `js/config.js` **και** `openingHoursSpecification` στο `index.html` (αυτό διαβάζει η Google)
- **Χρώματα** → στην αρχή του `css/style.css` (μεταβλητές `--paper` για το λαδί και `--moon` για το χρυσό)
- **Φωτογραφίες** → είναι προσωρινές από το Unsplash. Βάλε τις δικές σου στο `images/` και άλλαξε τα `src="…"` στα `.html`

## Πριν βγει online
- [ ] Πραγματικές κριτικές στο `js/config.js` (οι τωρινές είναι δείγματα) και `reviewsAreSamples: false`
- [ ] `googleReviewsUrl` στο `js/config.js`
- [ ] Link για efood όταν υπάρχει
- [ ] Πραγματικές φωτογραφίες και κείμενο «Για εμάς»
- [ ] Συμπλήρωση επωνυμίας και ΑΦΜ στο `privacy.html` (κίτρινα σημεία)
- [ ] Όταν μπουν δικές σας φωτογραφίες, σβήστε την ενότητα «Φωτογραφίες» (Unsplash) από το `privacy.html`

## Όταν μπει δικό σας domain
Η διεύθυνση `https://zacharatoss.github.io/mene-athens/` είναι γραμμένη στα παρακάτω αρχεία (canonical, κοινοποίηση σε social, Google). Κάντε αναζήτηση & αντικατάσταση με τη νέα, π.χ. `https://www.meneathens.gr/`:
`index.html`, `menu.html`, `about.html`, `contact.html`, `privacy.html`, `404.html`, `sitemap.xml`, `robots.txt`, `readme.md`.
Μετά: υποβολή του `sitemap.xml` στο Google Search Console και έλεγχος με το [Rich Results Test](https://search.google.com/test/rich-results).

## Εικονίδια & κοινοποίηση
- `favicon.ico`, `images/favicon-32.png`, `images/apple-touch-icon.png`, `images/icon-192.png`, `images/icon-512.png`: φτιαγμένα από το λογότυπο.
- `images/og-image.jpg` (1200×630): η εικόνα που φαίνεται όταν στέλνεται το link σε Viber/Facebook/Instagram. Όταν υπάρχουν δικές σας φωτογραφίες, μπορεί να αντικατασταθεί με φωτογραφία του χώρου, ίδιο μέγεθος.

## Ασφάλεια & απόρρητο
- Οι γραμματοσειρές είναι στον φάκελο `fonts/` (όχι από Google Fonts).
- Κάθε σελίδα έχει Content Security Policy στο `<head>`. Αν προσθέσετε νέα εξωτερική υπηρεσία (π.χ. analytics), πρέπει να μπει και εκεί, και να ενημερωθεί το `privacy.html`.
