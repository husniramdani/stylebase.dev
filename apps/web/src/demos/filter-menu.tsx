import type { ComponentType } from "react"

import {
  FilterMenu as Clean,
  type FilterGroup,
} from "../../registry/stylebase/ui/filter-menu"

// The preview: deal filters with a stage, a deal size and a region picked, the first group open.

const css = `
.filter-menu-demo { display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; width: 100%; }
.doc-card__preview .filter-menu-demo {
  position: absolute; inset: 0; align-items: start; padding-top: 40px; overflow: hidden;
  mask-image: linear-gradient(rgb(0, 0, 0) 70%, rgba(0, 0, 0, 0));
}
.doc-card__preview .filter-menu-demo .ui-fm { zoom: 0.6; }
.doc-card__preview .filter-menu-demo .ui-fmc { zoom: 0.7; }
.stage .filter-menu-demo .ui-fmc { zoom: 1.1; width: 400px; max-width: 100%; }
/* Opening more groups makes the card taller than the stage, so the stage grows with it (phones already do) */
@media (width > 640px) { .stage:has(.filter-menu-demo) { height: auto; min-height: 520px; } }
`

const groups: FilterGroup[] = [
  {
    id: "stage",
    label: "Stage",
    options: [
      { id: "new", label: "New lead" },
      { id: "qualified", label: "Qualified" },
      { id: "proposal", label: "Proposal sent" },
      { id: "negotiation", label: "Negotiation" },
    ],
  },
  {
    id: "size",
    label: "Deal size",
    chipPrefix: "Deal: ",
    options: [
      { id: "s", label: "Under $5k" },
      { id: "m", label: "$5k–20k" },
      { id: "l", label: "$20k–50k" },
      { id: "xl", label: "Over $50k" },
    ],
  },
  {
    id: "region",
    label: "Region",
    options: [
      { id: "dach", label: "DACH" },
      { id: "nordics", label: "Nordics" },
      { id: "uki", label: "UK & Ireland" },
      { id: "na", label: "North America" },
      { id: "apac", label: "APAC" },
    ],
  },
]

const picked = { stage: ["qualified"], size: ["m"], region: ["dach"] }

function demo(FilterMenu: typeof Clean): ComponentType {
  return function FilterMenuDemo() {
    return (
      <div className="filter-menu-demo">
        <style href="demo-filter-menu" precedence="default">
          {css}
        </style>
        <FilterMenu groups={groups} defaultValue={picked} />
      </div>
    )
  }
}

export default { clean: demo(Clean) }
