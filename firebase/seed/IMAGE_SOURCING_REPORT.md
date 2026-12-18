# AquaPure Demo Product Image Sourcing Report

**Summary:**
- **Ready in `firebase/seed/images/`:** **15 of 52** products (3 Wikimedia Commons verified photos + 12 AI-generated studio product photos)
- **Remaining / Missing:** **37 of 52** products (paused due to `image-generator` quota limit `HTTP 429 RESOURCE_EXHAUSTED`, resets in ~4h 58m)
- **Firebase Status:** Nothing uploaded to Firebase Storage or written to Firestore yet.

---

## 1. Ready Images in `firebase/seed/images/` (15 SKUs)

| Product ID | Product Name | Local File | Source | License / Attribution |
|---|---|---|---|---|
| `aqp-ro-01` | AquaPure PureFlow RO 8L | `firebase/seed/images/aqp-ro-01.jpg` | [Wikimedia Commons: File:RO SYSTEM.jpg](https://commons.wikimedia.org/wiki/File:RO_SYSTEM.jpg) | `CC BY-SA 4.0` |
| `aqp-ro-02` | AquaPure MineralPlus RO 10L | `firebase/seed/images/aqp-ro-02.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-03` | AquaPure CopperShield RO 9L | `firebase/seed/images/aqp-ro-03.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-04` | AquaPure CompactRO Under-Sink | `firebase/seed/images/aqp-ro-04.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-05` | AquaPure AlkalineMax RO 10L | `firebase/seed/images/aqp-ro-05.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-06` | PureFlow Demo EcoRO 7L | `firebase/seed/images/aqp-ro-06.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-07` | HydroShield Demo SteelTank RO | `firebase/seed/images/aqp-ro-07.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-08` | ClearSpring Demo SmartRO 12L | `firebase/seed/images/aqp-ro-08.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-09` | AquaPure ZeroWaste RO 8L | `firebase/seed/images/aqp-ro-09.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-ro-10` | PureFlow Demo StudioRO 5L | `firebase/seed/images/aqp-ro-10.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-uv-01` | AquaPure CrystalUV 7L | `firebase/seed/images/aqp-uv-01.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-uv-02` | AquaPure InlineUV Tap-Mount | `firebase/seed/images/aqp-uv-02.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-uv-03` | PureFlow Demo UV+Carbon 8L | `firebase/seed/images/aqp-uv-03.jpg` | AI-generated studio render (Nano Banana) | Synthetic demonstration asset |
| `aqp-disp-03` | PureFlow Demo Bottom-Load Dispenser | `firebase/seed/images/aqp-disp-03.jpg` | [Wikimedia Commons: File:Bottom load water dispenser.jpg](https://commons.wikimedia.org/wiki/File:Bottom_load_water_dispenser.jpg) | `CC BY-SA 4.0` |
| `aqp-acc-04` | PureFlow Demo Digital TDS Meter | `firebase/seed/images/aqp-acc-04.jpg` | [Wikimedia Commons: File:TDS meter 2.jpg](https://commons.wikimedia.org/wiki/File:TDS_meter_2.jpg) | `CC0` (Public Domain) |

---

## 2. Missing SKUs Pending Quota Reset (37 SKUs)

- **UV Purifiers (5):** `aqp-uv-04`, `aqp-uv-05`, `aqp-uv-06`, `aqp-uv-07`, `aqp-uv-08`
- **UF Purifiers (8):** `aqp-uf-01`, `aqp-uf-02`, `aqp-uf-03`, `aqp-uf-04`, `aqp-uf-05`, `aqp-uf-06`, `aqp-uf-07`, `aqp-uf-08`
- **RO + UV Purifiers (10):** `aqp-rouv-01`, `aqp-rouv-02`, `aqp-rouv-03`, `aqp-rouv-04`, `aqp-rouv-05`, `aqp-rouv-06`, `aqp-rouv-07`, `aqp-rouv-08`, `aqp-rouv-09`, `aqp-rouv-10`
- **Water Dispensers (7):** `aqp-disp-01`, `aqp-disp-02`, `aqp-disp-04`, `aqp-disp-05`, `aqp-disp-06`, `aqp-disp-07`, `aqp-disp-08`
- **Accessories (7):** `aqp-acc-01`, `aqp-acc-02`, `aqp-acc-03`, `aqp-acc-05`, `aqp-acc-06`, `aqp-acc-07`, `aqp-acc-08`

---

## 3. Manual Review Notes

- All 12 AI-generated images were saved as `.jpg` (the generator's native output format; `uploadProductImages.mjs` supports `.jpg`, `.png`, `.jpeg`, `.webp`).
- Spot-checked `aqp-ro-03.jpg`, `aqp-ro-07.jpg`, and `aqp-uv-02.jpg`: clean 1:1 white studio backgrounds, accurate product representations, zero text/watermarks.
- Recommend visually reviewing the remaining 9 generated `.jpg` files in `firebase/seed/images/` before uploading.
