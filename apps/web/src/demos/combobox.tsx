import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "../../registry/stylebase/ui/combobox"

// The overview card preview: a single and a multiple combobox.

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]

function List() {
  return (
    <ComboboxContent>
      <ComboboxList>
        {(item: string) => (
          <ComboboxItem key={item} value={item}>
            {item}
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
  )
}

function ComboboxDemo() {
  const anchor = useComboboxAnchor()
  return (
    <div className="flex [zoom:0.75] flex-col gap-4">
      <Combobox items={frameworks} defaultValue="Astro">
        <ComboboxInput aria-label="Framework" className="w-64" />
        <List />
      </Combobox>
      <Combobox items={frameworks} multiple defaultValue={["Vite", "Remix"]}>
        <ComboboxChips ref={anchor} className="w-64">
          <ComboboxValue>
            {(values: string[]) =>
              values.map((value) => (
                <ComboboxChip key={value} value={value}>
                  {value}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput placeholder="Add" aria-label="Frameworks" />
        </ComboboxChips>
        <List />
      </Combobox>
    </div>
  )
}

export default {
  clean: ComboboxDemo,
}
