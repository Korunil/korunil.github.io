# AK Lab

Source for [korunil.github.io](https://korunil.github.io), the personal research site of Anil Kumar Korupoju, applied AI researcher and Senior Surveyor (R&D) at the Indian Register of Shipping.

I build AI for safety-critical systems and test whether it deserves trust.

## Work

- **[NAVISIGHT](https://korunil.github.io/projects/navisight/)**: self-supervised anomaly detection on 192 million AIS reports. *Ocean Engineering* 373, 129570. [Paper](https://doi.org/10.1016/j.oceaneng.2026.129570), [code](https://github.com/Korunil/navisight)
- **[FIDES](https://korunil.github.io/projects/fides/)**: ship identification with a multimodal language model that gives checkable reasons. [Code](https://github.com/Korunil/fides-vessel-llm)
- **[MARIVISION](https://korunil.github.io/projects/marivision/)**: small object detection in maritime video, with the record of every test. [Code](https://github.com/Korunil/marivision)
- **[SCRE](https://korunil.github.io/projects/scre/)**: ship collision risk from AIS and weather, with three co-authors. *Ocean Engineering* 318, 120116. [Code](https://github.com/internirs/SCRE)
- **[StackFix](https://korunil.github.io/projects/stackfix/)**: a debugging assistant with confidence-based routing. [Code](https://github.com/Korunil/stackfix)
- **[ChatPDF](https://korunil.github.io/projects/chatpdf/)**: document answers with page citations. [Code](https://github.com/Korunil/chatpdf-rag)

## Editing the site

Plain HTML, CSS and JavaScript, with no build step. Push to `main` and GitHub Pages publishes it.

| Path | What it holds |
| --- | --- |
| `index.html` | Home page, including the list of recent news |
| `research/`, `assurance/`, `about/` | Section pages |
| `architecture/` | Redirect to the home page, for old links |
| `projects/` | One folder per project |
| `css/style.css` | All styling; colours are the variables at the top |
| `js/band.js` | The animated scene at the top of each inner page |
| `js/theme.js` | The light and dark button |
| `js/traffic.js` | The interactive ship traffic on the home page |
| `docs/` | CV, résumé and reviewer certificates |

To preview locally, run `python -m http.server` in this folder and open `http://localhost:8000`.

The Schibsted Grotesk typeface is included under the SIL Open Font License (`assets/fonts/OFL.txt`).
