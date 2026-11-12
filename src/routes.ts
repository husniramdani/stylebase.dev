import type { ComponentType } from "react"

import ButtonPage from "@/pages/button"
import CheckboxPage from "@/pages/checkbox"
import ColorsPage from "@/pages/colors"
import ComboboxPage from "@/pages/combobox"
import FieldPage from "@/pages/field"
import AccessibilityPage from "@/pages/accessibility"
import AgentSkillsPage from "@/pages/agent-skills"
import HomePage from "@/pages/home"
import InstallationPage from "@/pages/installation"
import RadiusPage from "@/pages/radius"
import ThemingPage from "@/pages/theming"
import UsingWithAIPage from "@/pages/using-with-ai"
import InputPage from "@/pages/input"
import OTPFieldPage from "@/pages/otp-field"
import SegmentedControlPage from "@/pages/segmented-control"
import SelectPage from "@/pages/select"
import ShadowsPage from "@/pages/shadows"
import SwitchPage from "@/pages/switch"
import TagInputPage from "@/pages/tag-input"
import TextareaPage from "@/pages/textarea"
import TypographyPage from "@/pages/typography"

type Route = {
  path: string
  title: string
  group: "Docs" | "Design System" | "Components"
  page: ComponentType
  // Ported pages draw their own breadcrumb and header
  ported?: boolean
}

export const routes: Route[] = [
  {
    path: "/",
    title: "Introduction",
    group: "Docs",
    page: HomePage,
  },
  {
    path: "/docs/installation",
    title: "Installation",
    group: "Docs",
    page: InstallationPage,
  },
  { path: "/docs/theming", title: "Theming", group: "Docs", page: ThemingPage },
  {
    path: "/docs/accessibility",
    title: "Accessibility",
    group: "Docs",
    page: AccessibilityPage,
  },
  {
    path: "/docs/using-with-ai",
    title: "Using with AI",
    group: "Docs",
    page: UsingWithAIPage,
  },
  {
    path: "/docs/agent-skills",
    title: "Agent skills",
    group: "Docs",
    page: AgentSkillsPage,
  },
  {
    path: "/colors",
    title: "Colors",
    group: "Design System",
    page: ColorsPage,
  },
  {
    path: "/typography",
    title: "Typography",
    group: "Design System",
    page: TypographyPage,
  },
  {
    path: "/radius",
    title: "Radius",
    group: "Design System",
    page: RadiusPage,
  },
  {
    path: "/shadows",
    title: "Shadows",
    group: "Design System",
    page: ShadowsPage,
  },
  {
    path: "/components/button",
    title: "Button",
    group: "Components",
    page: ButtonPage,
  },
  {
    path: "/components/checkbox",
    title: "Checkbox",
    group: "Components",
    page: CheckboxPage,
  },
  {
    path: "/components/combobox",
    title: "Combobox",
    group: "Components",
    page: ComboboxPage,
  },
  {
    path: "/components/field",
    title: "Field",
    group: "Components",
    page: FieldPage,
  },
  {
    path: "/components/input",
    title: "Input",
    group: "Components",
    page: InputPage,
  },
  {
    path: "/components/otp-field",
    title: "OTP Field",
    group: "Components",
    page: OTPFieldPage,
  },
  {
    path: "/components/segmented-control",
    title: "Segmented Control",
    group: "Components",
    page: SegmentedControlPage,
  },
  {
    path: "/components/select",
    title: "Select",
    group: "Components",
    page: SelectPage,
  },
  {
    path: "/components/switch",
    title: "Switch",
    group: "Components",
    page: SwitchPage,
    ported: true,
  },
  {
    path: "/components/tag-input",
    title: "Tag Input",
    group: "Components",
    page: TagInputPage,
  },
  {
    path: "/components/textarea",
    title: "Textarea",
    group: "Components",
    page: TextareaPage,
  },
]
