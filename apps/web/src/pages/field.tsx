import type { ComponentProps } from "react"

import source from "../../registry/stylebase/ui/field.tsx?raw"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../registry/stylebase/ui/field"
import { Input } from "../../registry/stylebase/ui/input"
import {
  CodeFile,
  ComponentHeader,
  DocH3,
  DocList,
  DocSection,
  DocText,
  Install,
  KeyTable,
  Preview,
  PreviewGroup,
  PropsTable,
  Related,
  exampleFile,
  useItemFramework,
} from "@/components/component-doc"
import type { WebFramework } from "@/frameworks"

function checkEmail(value: unknown) {
  return String(value).includes("@") ? null : "Enter a full email address."
}

const previewCode = `import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function FieldDemo() {
  return (
    <div className="flex flex-col gap-6">
      <Field className="w-72">
        <FieldLabel>Name</FieldLabel>
        <Input placeholder="Ada Lovelace" />
        <FieldDescription>Shown on your profile.</FieldDescription>
      </Field>
      <Field invalid className="w-72">
        <FieldLabel>Email</FieldLabel>
        <Input defaultValue="ada@" />
        <FieldError match>This email is already in use.</FieldError>
      </Field>
      <Field
        validationMode="onBlur"
        validate={(value) =>
          String(value).includes("@") ? null : "Enter a full email address."
        }
        className="w-72"
      >
        <FieldLabel>Work email</FieldLabel>
        <Input placeholder="ada@example.com" />
        <FieldError />
      </Field>
    </div>
  )
}
`

const usageCode = `import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function NameField() {
  return (
    <Field name="name">
      <FieldLabel>Name</FieldLabel>
      <Input required placeholder="Ada Lovelace" />
      <FieldDescription>Shown on your profile.</FieldDescription>
      <FieldError />
    </Field>
  )
}
`

const validateCode = `<Field
  name="username"
  validationMode="onChange"
  validationDebounceTime={300}
  validate={(value) =>
    String(value).length < 3 ? "Use at least 3 characters." : null
  }
>
  <FieldLabel>Username</FieldLabel>
  <Input />
  <FieldError />
</Field>
`

const nativeCode = `<Field name="email">
  <FieldLabel>Email</FieldLabel>
  <Input type="email" required />
  <FieldError match="valueMissing">Enter your email.</FieldError>
  <FieldError match="typeMismatch">Enter a full email address.</FieldError>
</Field>
`

const externalCode = `// The error comes from your server or form library.
<Field name="email" invalid={Boolean(serverError)}>
  <FieldLabel>Email</FieldLabel>
  <Input type="email" />
  <FieldError match={Boolean(serverError)}>{serverError}</FieldError>
</Field>
`

const sveltePreviewCode = `<script lang="ts">
  import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
  } from "$lib/components/ui/field/index.js";
  import { Input } from "$lib/components/ui/input/index.js";

  const checkEmail = (value: unknown) =>
    String(value).includes("@") ? null : "Enter a full email address.";
</script>

<div class="flex flex-col gap-6">
  <Field class="w-72">
    <FieldLabel>Name</FieldLabel>
    <Input placeholder="Ada Lovelace" />
    <FieldDescription>Shown on your profile.</FieldDescription>
  </Field>
  <Field invalid class="w-72">
    <FieldLabel>Email</FieldLabel>
    <Input defaultValue="ada@" />
    <FieldError match>This email is already in use.</FieldError>
  </Field>
  <Field validationMode="onBlur" validate={checkEmail} class="w-72">
    <FieldLabel>Work email</FieldLabel>
    <Input placeholder="ada@example.com" />
    <FieldError />
  </Field>
</div>
`

const svelteUsageCode = `<script lang="ts">
  import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
  } from "$lib/components/ui/field/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
</script>

<Field name="name">
  <FieldLabel>Name</FieldLabel>
  <Input required placeholder="Ada Lovelace" />
  <FieldDescription>Shown on your profile.</FieldDescription>
  <FieldError />
</Field>
`

const svelteValidateCode = `<Field
  name="username"
  validationMode="onChange"
  validationDebounceTime={300}
  validate={(value) =>
    String(value).length < 3 ? "Use at least 3 characters." : null}
>
  <FieldLabel>Username</FieldLabel>
  <Input />
  <FieldError />
</Field>
`

const svelteExternalCode = `<!-- The error comes from your server or form library. -->
<Field name="email" invalid={Boolean(serverError)}>
  <FieldLabel>Email</FieldLabel>
  <Input type="email" />
  <FieldError match={Boolean(serverError)}>{serverError}</FieldError>
</Field>
`

const vuePreviewCode = `<script setup lang="ts">
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const checkEmail = (value: unknown) =>
  String(value).includes("@") ? null : "Enter a full email address."
</script>

<template>
  <div class="flex flex-col gap-6">
    <Field class="w-72">
      <FieldLabel>Name</FieldLabel>
      <Input placeholder="Ada Lovelace" />
      <FieldDescription>Shown on your profile.</FieldDescription>
    </Field>
    <Field invalid class="w-72">
      <FieldLabel>Email</FieldLabel>
      <Input default-value="ada@" />
      <FieldError match>This email is already in use.</FieldError>
    </Field>
    <Field validation-mode="onBlur" :validate="checkEmail" class="w-72">
      <FieldLabel>Work email</FieldLabel>
      <Input placeholder="ada@example.com" />
      <FieldError />
    </Field>
  </div>
</template>
`

const vueUsageCode = `<script setup lang="ts">
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
</script>

<template>
  <Field name="name">
    <FieldLabel>Name</FieldLabel>
    <Input required placeholder="Ada Lovelace" />
    <FieldDescription>Shown on your profile.</FieldDescription>
    <FieldError />
  </Field>
</template>
`

const vueValidateCode = `<Field
  name="username"
  validation-mode="onChange"
  :validation-debounce-time="300"
  :validate="(value) => (String(value).length < 3 ? 'Use at least 3 characters.' : null)"
>
  <FieldLabel>Username</FieldLabel>
  <Input />
  <FieldError />
</Field>
`

const vueNativeCode = `<Field name="email">
  <FieldLabel>Email</FieldLabel>
  <Input type="email" required />
  <FieldError match="valueMissing">Enter your email.</FieldError>
  <FieldError match="typeMismatch">Enter a full email address.</FieldError>
</Field>
`

const vueExternalCode = `<!-- The error comes from your server or form library. -->
<Field name="email" :invalid="Boolean(serverError)">
  <FieldLabel>Email</FieldLabel>
  <Input type="email" />
  <FieldError :match="Boolean(serverError)">{{ serverError }}</FieldError>
</Field>
`

type Rows = ComponentProps<typeof PropsTable>["rows"]

// What differs between frameworks: code samples, the install line, and the framework-specific props. Every framework
// needs an entry, so tsc fails when a port's docs are missing
const docs: Record<
  WebFramework,
  {
    preview: string
    usage: string
    validate: string
    native: string
    external: string
    install: string
    /** The validationMode row's text, when it differs from React's */
    validationMode?: string
    fieldRows: Rows
    labelRows: Rows
    description: string
    errorRows: Rows
  }
> = {
  react: {
    preview: previewCode,
    usage: usageCode,
    validate: validateCode,
    native: nativeCode,
    external: externalCode,
    install:
      "Add Field with the shadcn CLI, after the setup steps in Installation.",
    fieldRows: [
      [
        "actionsRef",
        ["RefObject<{ validate: () => void }>"],
        null,
        "Gives you a validate() function to run the check from code.",
      ],
      [
        "render",
        ["ReactElement", "function"],
        null,
        "Renders another element in place of the <div>.",
      ],
      [
        "...props",
        ["div attributes"],
        null,
        "Anything a div accepts, such as className and id.",
      ],
    ],
    labelRows: [
      [
        "nativeLabel",
        ["boolean"],
        "true",
        "Set to false when render replaces the <label> with an element that is not a label.",
      ],
      [
        "render",
        ["ReactElement", "function"],
        null,
        "Renders another element in place of the <label>.",
      ],
      [
        "...props",
        ["label attributes"],
        null,
        "Anything a label accepts, such as className.",
      ],
    ],
    description:
      "Renders a <p>. It takes the same attributes as a paragraph, plus render.",
    errorRows: [
      [
        "children",
        ["ReactNode"],
        null,
        "The message. Leave it empty to show the browser's message or the one from validate.",
      ],
      [
        "...props",
        ["div attributes"],
        null,
        "Anything a div accepts, plus render.",
      ],
    ],
  },
  vue: {
    preview: vuePreviewCode,
    usage: vueUsageCode,
    validate: vueValidateCode,
    native: vueNativeCode,
    external: vueExternalCode,
    install:
      "Add Field with the shadcn-vue CLI, after the setup steps in Installation.",
    validationMode:
      "When the check runs. With onSubmit, it runs when Enter is pressed and when you call validate().",
    fieldRows: [
      [
        "validate()",
        ["exposed"],
        null,
        "Runs the check from code, through a template ref.",
      ],
      [
        "as",
        ["string"],
        '"div"',
        "Renders another element in place of the <div>.",
      ],
      [
        "...attrs",
        ["div attributes"],
        null,
        "Anything a div accepts, such as class and id.",
      ],
    ],
    labelRows: [
      [
        "id",
        ["string"],
        null,
        "The label's id; the control names the label with it in aria-labelledby.",
      ],
      [
        "...attrs",
        ["label attributes"],
        null,
        "Anything a label accepts, such as class.",
      ],
    ],
    description: "Renders a <p>. It takes the same attributes as a paragraph.",
    errorRows: [
      [
        "default slot",
        ["text"],
        null,
        "The message. Leave it empty to show the browser's message or the one from validate.",
      ],
      ["...attrs", ["div attributes"], null, "Anything a div accepts."],
    ],
  },
  svelte: {
    preview: sveltePreviewCode,
    usage: svelteUsageCode,
    validate: svelteValidateCode,
    native: nativeCode,
    external: svelteExternalCode,
    install:
      "Add Field with the shadcn-svelte CLI, after the setup steps in Installation.",
    fieldRows: [
      [
        "bind:this",
        ["{ validate: () => void }"],
        null,
        "Gives you a validate() function to run the check from code.",
      ],
      [
        "bind:ref",
        ["HTMLDivElement | null"],
        null,
        "The <div> element, for focus or measuring.",
      ],
      [
        "...props",
        ["div attributes"],
        null,
        "Anything a div accepts, such as class and id.",
      ],
    ],
    labelRows: [
      [
        "bind:ref",
        ["HTMLLabelElement | null"],
        null,
        "The <label> element, for focus or measuring.",
      ],
      [
        "...props",
        ["label attributes"],
        null,
        "Anything a label accepts, such as class.",
      ],
    ],
    description:
      "Renders a <p>. It takes the same attributes as a paragraph, plus bind:ref.",
    errorRows: [
      [
        "children",
        ["Snippet"],
        null,
        "The message. Leave it empty to show the browser's message or the one from validate.",
      ],
      [
        "bind:ref",
        ["HTMLDivElement | null"],
        null,
        "The <div> element, for focus or measuring.",
      ],
      ["...props", ["div attributes"], null, "Anything a div accepts."],
    ],
  },
}

export default function FieldPage() {
  // No native port has this item, so the page shows a web framework
  const framework = useItemFramework("field") as WebFramework
  const doc = docs[framework]
  const file = exampleFile(framework)
  return (
    <article>
      <ComponentHeader item="field" />

      <Preview item="field" code={doc.preview}>
        <PreviewGroup label="Label and description">
          <Field className="w-72">
            <FieldLabel>Name</FieldLabel>
            <Input placeholder="Ada Lovelace" />
            <FieldDescription>Shown on your profile.</FieldDescription>
          </Field>
        </PreviewGroup>
        <PreviewGroup label="Error">
          <Field invalid className="w-72">
            <FieldLabel>Email</FieldLabel>
            <Input defaultValue="ada@" />
            <FieldError match>This email is already in use.</FieldError>
          </Field>
        </PreviewGroup>
        <PreviewGroup label="Checked on blur">
          <Field validationMode="onBlur" validate={checkEmail} className="w-72">
            <FieldLabel>Work email</FieldLabel>
            <Input placeholder="ada@example.com" />
            <FieldError />
          </Field>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To give a form control a visible label, a hint, and an error message.",
            "To check a value with native rules or your own function, and show the result under the control.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For a control that has no visible label, such as a search box in a toolbar. Give the control an aria-label instead.",
            "To group several checkboxes or radios under one heading. Use a fieldset with a legend for the group.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>{doc.install}</DocText>
        <Install
          item="field"
          source={source}
          dependencies={["@ui-sdk/react", "@ui-sdk/core", "cn"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={doc.usage} file={file} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Custom validation</DocH3>
        <CodeFile code={doc.validate} file={file} />
        <div className="pt-3" />
        <DocH3>Native rules</DocH3>
        <CodeFile code={doc.native} file={file} />
        <div className="pt-3" />
        <DocH3>Errors from outside</DocH3>
        <CodeFile code={doc.external} file={file} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Field</DocH3>
        <PropsTable
          rows={[
            [
              "invalid",
              ["boolean"],
              null,
              "Marks the field as invalid. Use it when a server or form library owns the errors.",
            ],
            [
              "name",
              ["string"],
              null,
              "The name sent with the form. It wins over a name on the control.",
            ],
            [
              "validate",
              ["(value, formValues) => string | string[] | null | Promise"],
              null,
              "Your own check. Return an error message to fail, or nothing to pass.",
            ],
            [
              "validationMode",
              ['"onSubmit"', '"onBlur"', '"onChange"'],
              '"onSubmit"',
              doc.validationMode ??
                "When the message shows. With onSubmit, it shows once a submit finds the field invalid, and updates on each change after that.",
            ],
            [
              "validationDebounceTime",
              ["number"],
              "0",
              "Milliseconds to wait between checks when validationMode is onChange.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Disables the control and fades the whole field.",
            ],
            [
              "dirty",
              ["boolean"],
              null,
              "Sets the changed state yourself, for example from a form library.",
            ],
            [
              "touched",
              ["boolean"],
              null,
              "Sets the touched state yourself, for example from a form library.",
            ],
            ...doc.fieldRows,
          ]}
        />
        <div className="pt-3" />
        <DocH3>FieldLabel</DocH3>
        <PropsTable rows={doc.labelRows} />
        <div className="pt-3" />
        <DocH3>FieldDescription</DocH3>
        <DocText>{doc.description}</DocText>
        <DocH3>FieldError</DocH3>
        <PropsTable
          rows={[
            [
              "match",
              ["boolean", "keyof ValidityState"],
              null,
              "When to show the message. true always shows it. A key such as valueMissing shows it only for that failed rule. Without it, the message shows whenever the field is invalid.",
            ],
            ...doc.errorRows,
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [["Tab"], "Moves focus to the control inside the field"],
            [["Shift+Tab"], "Moves focus back to the previous control"],
          ]}
        />
        <DocText>
          The label and messages never take focus. Clicking the label focuses
          the control.
        </DocText>
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "FieldLabel renders a native <label> and links it to the control, so screen readers read the label with the control.",
            "FieldDescription and a shown FieldError are added to the control's aria-describedby.",
            "When the field is invalid, the control gets aria-invalid, and Input shows a red edge.",
            "Don't rely on color alone. Always show an error message with an invalid field.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "Field has no animation. The error shows and hides at once.",
            "FieldError sets data-starting-style and data-ending-style, so you can add a fade with your own classes.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "Label, control and messages stack in one column at every width.",
            "Field has min-w-0, so it can shrink inside grid and flex rows. Put two fields in a grid for a two-column form.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["input", "textarea"]} />
      </DocSection>
    </article>
  )
}
