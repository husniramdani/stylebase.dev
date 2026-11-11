import { Field, FieldLabel } from "../../registry/spindyzel/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../registry/spindyzel/ui/select"
import { Example, Page } from "@/components/docs"

const roles = [
  { label: "Viewer", value: "viewer" },
  { label: "Editor", value: "editor" },
  { label: "Admin", value: "admin" },
]

function RoleSelect({ size }: { size?: "sm" | "default" | "lg" }) {
  return (
    <Select items={roles} defaultValue="editor">
      <SelectTrigger size={size} className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role.value} value={role.value}>
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default function SelectPage() {
  return (
    <Page item="select">
      <Example title="Default" className="block">
        <Field>
          <FieldLabel>Role</FieldLabel>
          <RoleSelect />
        </Field>
      </Example>
      <Example title="Sizes">
        <RoleSelect size="sm" />
        <RoleSelect />
        <RoleSelect size="lg" />
      </Example>
    </Page>
  )
}
