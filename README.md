# Janaushadhi List

A fast, static search web app for the PMBJP Janaushadhi product list. Search 2,453 generic medicines, supplements, vaccines, surgical consumables, and medical devices by drug code, active salt, symptom, condition, or category.

Live site: [https://janaushadhi.toolslash.com/](https://janaushadhi.toolslash.com/)

This is an independent search tool built on top of the public list from [janaushadhi.gov.in](https://janaushadhi.gov.in/product-portfolio/product-view-list).

## Features

- Weighted client-side search with word-boundary matching, prefix matching, typo tolerance, and partial-match fallback (`search.js`, no external search service or dependencies).
- Filters for product type, category (62 groups), route, dosage form, MRP price range, and saved items.
- Sorting by match relevance, name, MRP (unlisted prices kept at the end when sorting low to high), and drug code.
- Card and table views with tooltips, copyable drug codes, and shareable URL query links.
- Product detail dialog (bottom sheet on mobile) with active salts, uses, symptoms, tags, specs, and same-salt products.
- Saved list stored in `localStorage` with estimated listed MRP total and one-click plain-text copy for store visits.
- System-aware light and dark theme with a manual toggle.
- Mobile-friendly layout with safe-area padding and keyboard shortcut (`/` or `Cmd/Ctrl+K`) to focus search.
- Static SEO setup with canonical URL, Open Graph and Twitter metadata, `og-image.svg`, `sitemap.xml`, `robots.txt`, and JSON-LD (`WebSite`, `Dataset`, `FAQPage`).

## Dataset

The source CSV (`products.csv`) contains 2,453 rows across 68 raw group names. It was normalized into 62 canonical groups and enriched with active salts, strengths, dosage forms, routes, therapeutic classes, descriptions, conditions, symptoms, and search keywords.

| Field | Count |
| :--- | ---: |
| Total items | 2,453 |
| Medicines | 1,953 |
| Consumables | 230 |
| Supplements | 134 |
| Devices | 87 |
| Topical care | 38 |
| Ayurvedic | 8 |
| Vaccines | 3 |
| Unique salts/ingredients | 1,014 |
| Canonical groups | 62 |

- `products.json` is the pretty-printed dataset (5.1 MB) for inspection or reuse in other apps.
- `data/products.min.json` is the minified copy (4.2 MB raw, about 604 KB gzipped) loaded by the web app.

### Sample record

```json
{
  "srNo": 28,
  "drugCode": "1",
  "genericName": "Aceclofenac 100mg and Paracetamol 325mg Tablets",
  "unitSize": "10's",
  "mrp": 10.32,
  "group": "Analgesic/Antipyretic/Anti-Inflammatory",
  "groupRaw": "Analgesic/Antipyretic/Anti-Inflammatory",
  "productType": "medicine",
  "salts": ["Aceclofenac", "Paracetamol"],
  "strength": "100 mg / 325 mg",
  "dosageForm": "Tablet",
  "route": "Oral",
  "therapeuticClass": "NSAID + Analgesic/Antipyretic Combination",
  "description": "Dual-action painkiller combining aceclofenac for anti-inflammatory relief with paracetamol to reduce pain and fever. Widely used for arthritis, toothache, back pain, muscle sprains, and post-operative soreness.",
  "conditions": ["osteoarthritis", "rheumatoid arthritis", "dental pain", "back pain", "musculoskeletal pain", "post-operative pain"],
  "symptoms": ["joint pain", "body ache", "toothache", "fever", "swelling", "headache"],
  "keywords": ["aceclofenac", "paracetamol", "acetaminophen", "pcm", "nsaid", "painkiller", "antipyretic", "fever"],
  "searchText": "..."
}
```

### Data notes

- Original `srNo`, `drugCode`, `genericName`, `unitSize`, `mrp`, and `groupRaw` values from `products.csv` are preserved.
- A total of 353 rows have `mrp: 0` in the source CSV. The app shows these as `Unlisted` rather than free.
- Alternate spellings (for example `amoxycillin` and `amoxicillin`, `fluorouracil` and `5-flurouracil`, `sulphate` and `sulfate`) are indexed in `keywords` and `searchText`.
- Items misplaced under the wrong source group were given accurate descriptions, routes, therapeutic classes, and keywords while keeping `groupRaw`.
- Source label anomalies kept faithful to the CSV pending official verification: drug codes `2337`, `2435`, `2456`, `8021`, and `8052` (details are in `metadata.dataQualityNotes` inside `products.json`).

## Project structure

```text
.
├── index.html             App shell, metadata, JSON-LD, dialogs, footer FAQ
├── styles.css             Light/dark theme, blue/orange palette, Inter, responsive layout
├── app.js                 UI state, filters, dialogs, tooltips, saved list, URL sync
├── search.js              Weighted inverted, prefix, and typo-tolerant search engine
├── data/
│   └── products.min.json  Minified catalog loaded by the web app
├── products.json          Pretty-printed enriched catalog
├── products.csv           Original downloaded source CSV (excluded on Vercel)
├── products.pdf           Original downloaded source PDF (excluded on Vercel)
├── favicon.svg            App icon
├── og-image.svg           Open Graph preview image (1200x630 SVG)
├── manifest.webmanifest   Web app manifest
├── robots.txt             Crawler rules and sitemap link
├── sitemap.xml            Sitemap for janaushadhi.toolslash.com
├── vercel.json            Caching and security headers for Vercel
├── .vercelignore          Files excluded from Vercel deployments
└── README.md
```

## Run locally

No build step or package install is required. Serve the folder over HTTP:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`.

Opening `index.html` directly via `file://` blocks `fetch()`. If that happens, the app displays a file picker so you can load `products.json` manually.

## Deploy on Vercel

1. Push this folder to a Git repository and import it in Vercel, or run `vercel` from the project directory.
2. Settings:
   - Framework Preset: `Other`
   - Build Command: empty
   - Output Directory: `.`
3. Attach the domain `janaushadhi.toolslash.com`.
4. Submit `https://janaushadhi.toolslash.com/sitemap.xml` in Google Search Console.

`vercel.json` configures cache headers for `data/products.min.json` and static assets, along with `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`. `.vercelignore` excludes `products.csv`, `products.pdf`, and `README.md`.

## Notes

- **Social previews:** `og-image.svg` works in browsers, but WhatsApp, X, Facebook, LinkedIn, and Slack generally require PNG or JPG for link previews. Export a `1200x630` PNG copy and update the `og:image` and `twitter:image` tags in `index.html` if needed.
- **Purchasing medicines:** Use Google Maps and search for "janaushadhi near me" to find a local Janaushadhi Kendra store. Janaushadhi medicines are not sold online, and stock depends on local availability.

## Disclaimer

Descriptions, conditions, symptoms, and keywords are provided for informational search and reference only. They are not medical advice, diagnosis, prescribing guidance, or regulatory classification. Always confirm exact packaging, strength, pricing, and treatment suitability with a qualified doctor or pharmacist.

Source: [PMBJP Janaushadhi Product Portfolio](https://janaushadhi.gov.in/product-portfolio/product-view-list)
