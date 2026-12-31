# SAHYOG – Donation Receipt Management System

A frontend-only demo that records donations, issues numbered receipts and produces A4 PDFs. Built as a contest demonstration.

> **Demo only.** All data is invented. There is no backend, no real sign-in and no verified 80G registration. Receipts made here are not valid donation or tax documents. Do not enter real donor details.

## Run it

You need [Node.js](https://nodejs.org) 20.19 or newer (22 LTS recommended).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with live reload |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally at http://localhost:4173 |

Opening `dist/index.html` by double-clicking does not work, because browsers block JavaScript modules on `file://`. Use `npm run preview` or a host.

## Deploy it

A ready-made `dist` folder is included in this package, so you can deploy without building. The build is plain static files. Links use the `#/` style and asset paths are relative, so it runs from any domain or sub-folder with no redirect rules.

| Host | Steps |
| --- | --- |
| **Netlify Drop** (quickest) | Open https://app.netlify.com/drop and drag the `dist` folder in |
| **Netlify / Vercel / Cloudflare Pages from Git** | Build command `npm run build`, output folder `dist` |
| **GitHub Pages** | `npm run build`, then publish the contents of `dist` to your Pages branch |
| **Apache / Nginx / cPanel** | Upload the contents of `dist` to the web folder |

## Two-minute demo script

1. **Login:** switch the bank and category. The prefix changes, the serial stays at 0005.
2. **Enter demo**, then **New donation**. Type `Meera` and pick the past donor to fill in the details.
3. Enter an amount and a reference, watch the receipt fill in, then press **Generate receipt**.
4. **Receipt studio:** try the five designs and download the PDF. Print it twice: the second print is stamped as a duplicate.
5. **Receipts:** void one. The next donation still takes a new serial. Export the list to Excel.
6. **Organisation settings:** upload a logo. Use **Add 20 sample donations** for a fuller dashboard, and **Reset demo** to return to the four starting receipts.

## Receipt numbers

`AB-DN-0001` = payment code, category code, global serial.

| Payment | Code | | Category | Code |
| --- | --- | --- | --- | --- |
| Axis Bank | AB | | General donation | DN |
| IDFC Bank | IB | | Corpus donation | CP |
| Cash | CH | | | |

- There is **one** serial for every bank and category. It never resets.
- The demo starts with `AB-DN-0001`, `IB-DN-0002`, `CH-CP-0003` and `AB-CP-0004`, so the next is `0005`.
- A number is taken only when a donation is saved. Previews do not use one up.
- Receipts are never deleted. Voiding keeps the record, leaves it out of totals and retires its serial.

### Not production concurrency protection

The counter is in this browser's `localStorage`. Two people on two computers would both get `0005`, and clearing browser data removes everything. For real use, a server must allocate the serial inside a database transaction (a locked counter row or a sequence), with a `UNIQUE` constraint on it.

## Good to know

- **Same drawing everywhere.** Each design is one list of shapes in millimetres (`src/receipts/templates.ts`). The preview, the print-out and the PDF all draw that list, so they match. PDF text is real, selectable text with embedded fonts.
- **Reprints.** The first print is the original; later ones are stamped "Duplicate copy, reprint N". The browser does not say whether a print dialog was cancelled, so opening it counts as a print.
- **English letters only.** The bundled receipt fonts cover Latin letters and ₹. The form rejects other scripts instead of printing blank boxes.
- **80G wording.** For donations dated from 1 April 2026, receipts mention that Section 80G of the 1961 Act corresponds to section 133 of the Income-tax Act, 2025. Have a tax adviser confirm the wording before any real use.
- **PAN** is checked for format only.
- **Settings apply to every receipt**, including ones already issued. A production system should keep a copy of the organisation details with each receipt.
- **`npm audit`** reports two advisories for `xlsx` (SheetJS). Both concern opening untrusted spreadsheets. This app only writes them.

## Code map

```
src/
  lib/          types, store (localStorage), numbering, validation, seed data, Excel export
  receipts/     drawing engine, five designs, SVG preview, PDF output
  components/   layout, charts, print, void dialog, shared controls
  pages/        Login, Dashboard, NewDonation, Studio, Receipts, Donors, Settings
  assets/fonts/ Anek, Public Sans, Source Serif 4 (SIL Open Font License, see OFL.txt)
```

Stack: React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React, jsPDF, SheetJS.
