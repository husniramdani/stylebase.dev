import {
  frameworks,
  labelOf,
  ports,
  setFramework,
  useFramework,
  type Framework,
} from "@/frameworks"

// React · Vue · Svelte pills. A framework without a version of this item stays visible but can't be picked;
// when the reader's choice is one of those, a note says the page shows React instead.
export function FrameworkPicker({
  has,
}: {
  /** Whether this page has a version for the framework */
  has: (framework: Framework) => boolean
}) {
  const framework = useFramework()
  const shown = has(framework) ? framework : "react"
  return (
    <div className="doc-framework">
      <div className="doc-pm" role="tablist" aria-label="Framework">
        {frameworks.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={id === shown}
            disabled={!has(id)}
            title={has(id) ? undefined : `${label} version coming`}
            onClick={() => setFramework(id)}
            // Start the port's chunk on approach so it is loading, or loaded, by the click
            onPointerEnter={() => void ports[id]?.load()}
            onFocus={() => void ports[id]?.load()}
          >
            {label}
          </button>
        ))}
      </div>
      {!has(framework) && (
        <p className="doc-framework__note">
          {labelOf(framework)} version coming – showing React
        </p>
      )}
    </div>
  )
}
