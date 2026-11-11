import { ArrowRight, Plus, Trash2 } from "lucide-react"

import { Button } from "../../registry/spindyzel/ui/button"
import { Example, Page } from "@/components/docs"

const variants = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const

export default function ButtonPage() {
  return (
    <Page item="button">
      <Example title="Variants">
        {variants.map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
      </Example>
      <Example title="Sizes">
        <Button size="xs" variant="outline">
          xs
        </Button>
        <Button size="sm" variant="outline">
          sm
        </Button>
        <Button variant="outline">default</Button>
        <Button size="lg" variant="outline">
          lg
        </Button>
      </Example>
      <Example title="With icons">
        <Button variant="outline">
          <Plus data-icon="inline-start" />
          New
        </Button>
        <Button>
          Continue
          <ArrowRight data-icon="inline-end" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Delete">
          <Trash2 />
        </Button>
      </Example>
      <Example title="Disabled">
        <Button disabled>Disabled</Button>
        <Button variant="outline" disabled>
          Disabled
        </Button>
      </Example>
    </Page>
  )
}
