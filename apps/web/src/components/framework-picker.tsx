import {
  labelOf,
  ports,
  setFramework,
  switchable,
  useFramework,
  type Framework,
} from "@/frameworks"
import { platform, platformUrl } from "@/platform"

// React · Vue · Svelte pills. A framework without a version of this item stays visible but can't be picked;
// when the reader's choice is one of those, a note says the page shows React instead. The iOS and Android sites have
// one framework each, so they show no picker.
export function FrameworkPicker({
  has,
  item,
}: {
  /** Whether this page has a version for the framework */
  has: (framework: Framework) => boolean
  /** On an item page, links to the iOS and Android sites when they have the item */
  item?: string
}) {
  const framework = useFramework()
  if (!switchable.length) return null
  const native = (
    [
      ["ios", "iOS", "swiftui"],
      ["android", "Android", "compose"],
    ] as const
  ).filter(([, , id]) => item && ports[id]?.items.includes(item))
  const shown = has(framework) ? framework : "react"
  return (
    <div className="doc-framework">
      <div className="doc-pm" role="tablist" aria-label="Framework">
        {switchable.map(({ id, label }) => (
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
      {platform === "web" && native.length > 0 && (
        <p className="doc-framework__note">
          Also on{" "}
          {native.map(([target, label], index) => (
            <span key={target}>
              {index > 0 && " · "}
              <a
                className="doc-framework__link"
                href={platformUrl(target, window.location.pathname)}
              >
                {label}
              </a>
            </span>
          ))}
        </p>
      )}
      {!has(framework) && (
        <p className="doc-framework__note">
          {labelOf(framework)} version coming – showing React
        </p>
      )}
    </div>
  )
}
