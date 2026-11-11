import type { ComponentType } from "react"

import ButtonPage from "@/pages/button"
import CheckboxPage from "@/pages/checkbox"
import ColorsPage from "@/pages/colors"
import ComboboxPage from "@/pages/combobox"
import FieldPage from "@/pages/field"
import HomePage from "@/pages/home"
import InputPage from "@/pages/input"
import OTPFieldPage from "@/pages/otp-field"
import SegmentedControlPage from "@/pages/segmented-control"
import SelectPage from "@/pages/select"
import SurfacesPage from "@/pages/surfaces"
import SwitchPage from "@/pages/switch"
import TagInputPage from "@/pages/tag-input"
import TextareaPage from "@/pages/textarea"
import TypographyPage from "@/pages/typography"

type Route = {
  path: string
  title: string
  group: "Getting started" | "Foundations" | "Components"
  page: ComponentType
}

export const routes: Route[] = [
  {
    path: "/",
    title: "Introduction",
    group: "Getting started",
    page: HomePage,
  },
  { path: "/colors", title: "Colors", group: "Foundations", page: ColorsPage },
  {
    path: "/typography",
    title: "Typography",
    group: "Foundations",
    page: TypographyPage,
  },
  {
    path: "/surfaces",
    title: "Radius and shadows",
    group: "Foundations",
    page: SurfacesPage,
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
