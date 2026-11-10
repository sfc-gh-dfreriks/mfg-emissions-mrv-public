# Emissions MRV & Methane Intelligence — public demo

A static, no-login build of the **Emissions MRV & Methane Intelligence** app (Oil, Gas & Energy use case 14 in
[`mfg-use-cases`](https://github.com/sfc-gh-dfreriks/mfg-use-cases)), deployed to GitHub Pages:

**https://sfc-gh-dfreriks.github.io/mfg-emissions-mrv-public/**

The app answers one question for a fictional upstream and midstream operator, Lonestar Energy: what did we emit by facility
and source, how does measured methane compare with what we report, and what will regulation cost us? It reads two SAP
instances (upstream production and gas processing & midstream), each as SAP ECC, S/4HANA, BW/4HANA or SAP BDC, for PM
functional locations, equipment, maintenance orders and EHS emission tables, together with CEMS readings and satellite plume
detections (GHGSat / Kayrros style). The data flows through dbt staging adapters, a canonical silver layer and gold marts on
Snowflake, then to a semantic view, a Cortex Agent and this React app. All data is synthetic.

**Pages:** Ask Cortex · Executive Dashboard · Emissions Inventory · Measured vs Reported · Methane Intensity · Leak Repair ·
Regulatory Cost · Source Coverage · Data Sources · Field Mapping · SAP Metadata · Sources & Lineage (dbt) · Pipeline in 3D

## How the public build works

- **Snapshot:** built with `VITE_STATIC=1`, the client reads pre-baked JSON in `public/data/` instead of a live `/api`.
  There is no Snowflake connection and no credentials are required. Source selection in the snapshot: SAP A = ECC,
  SAP B = S/4HANA, emissions monitoring on; LDAR and process historian are not available yet.
- **Filters:** every plant subset with all facility types is baked, and so are all plants or one plant with each single
  facility type. Other combinations fall back to the nearest baked view.
- **Ask Cortex:** answers are pre-generated for each page's default analysis and every suggested question. Free-text
  questions need the full deployment.
- **Data Sources:** browse each source type and preview its native tables. Apply (which runs dbt in Snowflake) is disabled.

## Known data limitations

- **No flaring plan** is loaded, so flaring is shown without a plan comparison (G100-FLARE Q1 2026 is 625 Mscf vs 618 Mscf in Q1 2025).
- **No production volumes**, so methane intensity per BOE is not computed; the page shows CH4 by basin, facility and type.
- **EPA Waste Emissions Charge is $0**: no facility is above the 25,000 t CO2e threshold. The gross exposure is a what-if.
- **LDAR and historian** source slots are defined but not yet available.
- **SAP EHS emission tables are simulated** (representative EHHSS*/EHENV*-style names).
- **Field-level mapping** (`CONFIG.FIELD_MAPPING`) is not built for this use case yet, so Field Mapping reports not ready.

## Full deployment

For live queries, source switching and free-text Ask Cortex, deploy from the source repo:
```bash
git clone https://github.com/sfc-gh-dfreriks/mfg-use-cases
cd mfg-use-cases/use_cases/14_emissions_mrv
bash tools/build_local.sh
cd app && npm install && npm run dev  # http://localhost:5201
```
See [use_cases/14_emissions_mrv/README.md](https://github.com/sfc-gh-dfreriks/mfg-use-cases/blob/main/use_cases/14_emissions_mrv/README.md) for full setup instructions.
