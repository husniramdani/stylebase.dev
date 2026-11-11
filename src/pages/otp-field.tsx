import {
  OTPField,
  OTPFieldInput,
  OTPFieldSeparator,
} from "../../registry/spindyzel/ui/otp-field"
import { Example, Page } from "@/components/docs"

export default function OTPFieldPage() {
  return (
    <Page item="otp-field">
      <Example title="Six digits">
        <OTPField length={6} />
      </Example>
      <Example title="With a separator">
        <OTPField length={6}>
          <OTPFieldInput />
          <OTPFieldInput />
          <OTPFieldInput />
          <OTPFieldSeparator />
          <OTPFieldInput />
          <OTPFieldInput />
          <OTPFieldInput />
        </OTPField>
      </Example>
    </Page>
  )
}
