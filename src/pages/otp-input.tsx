import clean from "../../registry/stylebase/ui/otp-input.tsx?raw"
import classic from "../../registry/stylebase/ui/otp-input-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function OTPInputPage() {
  return <ComponentPage name="otp-input" sources={{ clean, classic }} />
}
