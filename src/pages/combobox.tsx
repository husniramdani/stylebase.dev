import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "../../registry/spindyzel/ui/combobox"
import { Example, Page } from "@/components/docs"

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]

function FrameworkList() {
  return (
    <>
      <ComboboxEmpty>No framework found.</ComboboxEmpty>
      <ComboboxList>
        {(item: string) => (
          <ComboboxItem key={item} value={item}>
            {item}
          </ComboboxItem>
        )}
      </ComboboxList>
    </>
  )
}

function MultipleCombobox() {
  const anchor = useComboboxAnchor()
  return (
    <Combobox items={frameworks} multiple defaultValue={["Vite"]}>
      <ComboboxChips ref={anchor} className="max-w-sm">
        <ComboboxValue>
          {(values: string[]) =>
            values.map((value) => (
              <ComboboxChip key={value}>{value}</ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput placeholder="Add framework" />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <FrameworkList />
      </ComboboxContent>
    </Combobox>
  )
}

export default function ComboboxPage() {
  return (
    <Page item="combobox">
      <Example title="Single" className="block">
        <Combobox items={frameworks}>
          <ComboboxInput
            placeholder="Search frameworks"
            showClear
            className="max-w-sm"
          />
          <ComboboxContent>
            <FrameworkList />
          </ComboboxContent>
        </Combobox>
      </Example>
      <Example title="Multiple" className="block">
        <MultipleCombobox />
      </Example>
    </Page>
  )
}
