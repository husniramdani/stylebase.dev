import source from "../../registry/stylebase/ui/otp-field.tsx?raw"
import { Field } from "../../registry/stylebase/ui/field"
import {
  OTPField,
  OTPFieldInput,
  OTPFieldSeparator,
} from "../../registry/stylebase/ui/otp-field"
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
} from "@/components/component-doc"

const previewCode = `import {
  OTPField,
  OTPFieldInput,
  OTPFieldSeparator,
} from "@/components/ui/otp-field"

export function OTPFieldDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <OTPField length={6} aria-label="Verification code" />
      <OTPField length={6} aria-label="Verification code">
        <OTPFieldInput />
        <OTPFieldInput />
        <OTPFieldInput />
        <OTPFieldSeparator />
        <OTPFieldInput />
        <OTPFieldInput />
        <OTPFieldInput />
      </OTPField>
      <OTPField length={4} mask defaultValue="2580" aria-label="PIN" />
    </div>
  )
}
`

const usageCode = `import { OTPField } from "@/components/ui/otp-field"

export function VerifyEmail() {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="email-code" className="text-sm font-medium">
        Code from your email
      </label>
      <OTPField
        id="email-code"
        length={6}
        onValueComplete={(code) => verify(code)}
      />
    </div>
  )
}
`

const fieldCode = `import * as React from "react"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { OTPField } from "@/components/ui/otp-field"

export function SignInCode() {
  const [wrong, setWrong] = React.useState(false)

  return (
    <Field invalid={wrong}>
      <FieldLabel>Sign-in code</FieldLabel>
      <OTPField
        length={6}
        onValueChange={() => setWrong(false)}
        onValueComplete={async (code) => setWrong(!(await checkCode(code)))}
      />
      <FieldError match={wrong}>That code is wrong. Try again.</FieldError>
    </Field>
  )
}
`

const alphanumericCode = `<OTPField
  length={6}
  validationType="alphanumeric"
  normalizeValue={(value) => value.toUpperCase()}
  aria-label="Recovery code"
>
  <OTPFieldInput />
  <OTPFieldInput />
  <OTPFieldInput />
  <OTPFieldSeparator />
  <OTPFieldInput />
  <OTPFieldInput />
  <OTPFieldInput />
</OTPField>
`

const submitCode = `<form action="/verify" method="post">
  <label htmlFor="sms-code">Code from the text message</label>
  <OTPField id="sms-code" name="code" length={6} required autoSubmit />
</form>
`

export default function OTPFieldPage() {
  return (
    <article>
      <ComponentHeader item="otp-field" />

      <Preview code={previewCode}>
        <PreviewGroup label="Six digits">
          <OTPField length={6} aria-label="Verification code" />
        </PreviewGroup>
        <PreviewGroup label="With a separator">
          <OTPField length={6} aria-label="Verification code">
            <OTPFieldInput />
            <OTPFieldInput />
            <OTPFieldInput />
            <OTPFieldSeparator />
            <OTPFieldInput />
            <OTPFieldInput />
            <OTPFieldInput />
          </OTPField>
        </PreviewGroup>
        <PreviewGroup label="Masked, invalid and disabled">
          <OTPField length={4} mask defaultValue="2580" aria-label="PIN" />
          <Field invalid>
            <OTPField length={4} defaultValue="1234" aria-label="Wrong PIN" />
          </Field>
          <OTPField length={4} disabled aria-label="Disabled PIN" />
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To enter a short code with a fixed length, such as a sign-in code from an email or a text message.",
            "For a short PIN. Add mask to hide the characters as they are typed.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For passwords, or for codes with no fixed length. Use an Input.",
            "For long keys, such as a 25-character license key. One box per character gets too wide. Use an Input.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add OTP Field with the shadcn CLI, after the setup steps in
          Installation.
        </DocText>
        <Install
          item="otp-field"
          source={source}
          dependencies={["@base-ui/react", "cn"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <DocText>
          Set length and OTP Field draws one box per character. Pass
          OTPFieldInput children when you want to place the boxes yourself.
        </DocText>
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>With a label and an error</DocH3>
        <CodeFile code={fieldCode} />
        <div className="pt-3" />
        <DocH3>Letters and digits</DocH3>
        <CodeFile code={alphanumericCode} />
        <div className="pt-3" />
        <DocH3>Submit when complete</DocH3>
        <CodeFile code={submitCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>OTPField</DocH3>
        <PropsTable
          rows={[
            [
              "length",
              ["number"],
              null,
              "Required. The number of characters. Without children, it also sets the number of boxes.",
            ],
            [
              "value",
              ["string"],
              null,
              "The code, when you control it. Use with onValueChange.",
            ],
            [
              "defaultValue",
              ["string"],
              null,
              "The starting code, when the field keeps its own state.",
            ],
            [
              "onValueChange",
              ["(value, details) => void"],
              null,
              "Runs on every change: typing, deleting, pasting or autofill.",
            ],
            [
              "onValueComplete",
              ["(value, details) => void"],
              null,
              "Runs when every box is filled. A good place to check the code.",
            ],
            [
              "validationType",
              ['"numeric"', '"alpha"', '"alphanumeric"', '"none"'],
              '"numeric"',
              "Which characters are allowed. Characters that don't match are dropped. It also picks the phone keyboard.",
            ],
            [
              "normalizeValue",
              ["(value) => string"],
              null,
              "Changes the code before it is stored, for example to uppercase.",
            ],
            [
              "mask",
              ["boolean"],
              "false",
              "Hides the characters, like a password field.",
            ],
            [
              "autoSubmit",
              ["boolean"],
              "false",
              "Submits the parent form when every box is filled.",
            ],
            [
              "name",
              ["string"],
              null,
              "The form field name. The full code is sent as one value.",
            ],
            [
              "autoComplete",
              ["string"],
              '"one-time-code"',
              "Lets the phone or browser offer a code it received by text message.",
            ],
            [
              "id",
              ["string"],
              null,
              "The id of the first box. Point a <label> at it to name the field.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks input and fades the field to 55% opacity.",
            ],
            [
              "readOnly",
              ["boolean"],
              "false",
              "Shows the code but blocks changes.",
            ],
            [
              "required",
              ["boolean"],
              "false",
              "The parent form can't submit while the field is empty.",
            ],
            [
              "children",
              ["ReactNode"],
              null,
              "Your own OTPFieldInput and OTPFieldSeparator parts. Leave it out to get length boxes.",
            ],
          ]}
        />
        <div className="pt-6" />
        <DocH3>OTPFieldInput</DocH3>
        <DocText>
          One box. Add one for each character, in order. Use OTPFieldSeparator
          between boxes to split the code into groups; it takes the props of a
          div.
        </DocText>
        <PropsTable
          rows={[
            [
              "aria-label",
              ["string"],
              null,
              'Names the box for screen readers, such as "Digit 2". It is ignored on the first box, which takes the field\'s label.',
            ],
            [
              "render",
              ["ReactElement", "function"],
              null,
              "Renders another element in place of the <input>.",
            ],
            [
              "...props",
              ["input attributes"],
              null,
              "Anything a native input accepts, such as className, onFocus or type.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [
              ["Tab"],
              "Moves focus into the field, on the first empty box. Press again to leave the field.",
            ],
            [["←", "→"], "Moves to the previous or next box"],
            [["Home", "↑"], "Moves to the first box"],
            [["End", "↓"], "Moves to the first empty box, or the last box"],
            [
              ["Ctrl + ←", "⌘ + ←"],
              "Moves to the first box. With → it moves to the end",
            ],
            [
              ["Backspace"],
              "Deletes the character in this box, or in the box before it when this one is empty, and moves back one box",
            ],
            [
              ["Delete"],
              "Deletes the character in this box. Later characters move left",
            ],
            [["Ctrl + Backspace", "⌘ + Backspace"], "Clears the whole code"],
            [
              ["Ctrl + V", "⌘ + V"],
              "Pastes a code, filling the boxes from the focused one",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "The field is a group of native inputs. Only one box is in the tab order, so Tab enters and leaves the field in one step.",
            "Name the field with a <label> that points at its id, or with FieldLabel inside a Field. The first box takes that label.",
            "Inside a Field with invalid set, every box gets aria-invalid and a soft red fill. Show the reason with FieldError.",
            "The focused box shows a 1px ring in --sui-focus with a soft halo, for both keyboard and pointer focus.",
            'autoComplete="one-time-code" is on by default, so phones can fill a code from a text message.',
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The focus ring, hover edge and red error fill fade in over 200ms.",
            "Focus jumps to the next box as you type. Nothing slides or bounces.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "Each box is 40px wide and 44px tall, with 8px gaps. Six boxes take 280px, so they fit on a small phone.",
            "The boxes never wrap to a second line. Keep codes short, and use a separator to split six or more characters.",
            "The numeric default opens the number pad on phones. Letter codes open the full keyboard.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["field", "input"]} />
      </DocSection>
    </article>
  )
}
