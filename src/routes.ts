import type { ComponentType } from "react"
import AccessibilityPage from "@/pages/accessibility"
import AgentTeamPage from "@/pages/agent-team"
import AgentSkillsPage from "@/pages/agent-skills"
import AvatarPage from "@/pages/avatar"
import BadgePage from "@/pages/badge"
import ButtonPage from "@/pages/button"
import ChangeSummaryPage from "@/pages/change-summary"
import CheckboxPage from "@/pages/checkbox"
import ColorsPage from "@/pages/colors"
import ComboboxPage from "@/pages/combobox"
import CommentThreadPage from "@/pages/comment-thread"
import FieldPage from "@/pages/field"
import EmailDraftPage from "@/pages/email-draft"
import GhostedChatPage from "@/pages/ghosted-chat"
import IntegrationBeamPage from "@/pages/integration-beam"
import GlowCloudPage from "@/pages/glow-cloud"
import FrostCloudPage from "@/pages/frost-cloud"
import EnrichmentOrbitPage from "@/pages/enrichment-orbit"
import TeamInvitePage from "@/pages/team-invite"
import TabOverloadPage from "@/pages/tab-overload"
import EmptyCalendarPage from "@/pages/empty-calendar"
import TooltipPage from "@/pages/tooltip"
import SideFolderPage from "@/pages/side-folder"
import RegionDachPage from "@/pages/region-dach"
import ModelWheelPage from "@/pages/model-wheel"
import TextRevealPage from "@/pages/text-reveal"
import EmptyStatePage from "@/pages/empty-state"
import SpinnerPage from "@/pages/spinner"
import ShimmerLoaderPage from "@/pages/shimmer-loader"
import DropdownMenuPage from "@/pages/dropdown-menu"
import FilterMenuPage from "@/pages/filter-menu"
import GridBackgroundPage from "@/pages/grid-background"
import HomePage from "@/pages/home"
import IconButtonPage from "@/pages/icon-button"
import LogoMarqueePage from "@/pages/logo-marquee"
import IntegrationGridPage from "@/pages/integration-grid"
import InstallationPage from "@/pages/installation"
import LayerStackPage from "@/pages/layer-stack"
import LeadSourcingPage from "@/pages/lead-sourcing"
import LogoClusterPage from "@/pages/logo-cluster"
import CoverFlowPage from "@/pages/cover-flow"
import DecisionInboxPage from "@/pages/decision-inbox"
import DialogPage from "@/pages/dialog"
import MessageActionsPage from "@/pages/message-actions"
import NumberTickerPage from "@/pages/number-ticker"
import NotificationStackPage from "@/pages/notification-stack"
import OTPInputPage from "@/pages/otp-input"
import PopoverPage from "@/pages/popover"
import ProfileMenuPage from "@/pages/profile-menu"
import ProgressTrackerPage from "@/pages/progress-tracker"
import RadiusPage from "@/pages/radius"
import ReactionBarPage from "@/pages/reaction-bar"
import SegmentedControlPage from "@/pages/segmented-control"
import SelectPage from "@/pages/select"
import SkeletonPage from "@/pages/skeleton"
import SmartRecommendationPage from "@/pages/smart-recommendation"
import ShadowsPage from "@/pages/shadows"
import SwitchPage from "@/pages/switch"
import TagInputPage from "@/pages/tag-input"
import TextAreaPage from "@/pages/text-area"
import TestimonialWallPage from "@/pages/testimonial-wall"
import TextFieldPage from "@/pages/text-field"
import ThinkingLoaderPage from "@/pages/thinking-loader"
import TipsPanelPage from "@/pages/tips-panel"
import ToolCallCardPage from "@/pages/tool-call-card"
import ThemingPage from "@/pages/theming"
import TypographyPage from "@/pages/typography"
import UsingWithAIPage from "@/pages/using-with-ai"

type Route = {
  path: string
  title: string
  group:
    | "Docs"
    | "Design System"
    | "Components"
    | "Blocks"
    | "Illustrations"
    | "Motion"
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
    path: "/components/comment-thread",
    title: "Comment Thread",
    group: "Components",
    page: CommentThreadPage,
    ported: true,
  },
  {
    path: "/components/message-actions",
    title: "Message Actions",
    group: "Components",
    page: MessageActionsPage,
    ported: true,
  },
  {
    path: "/components/thinking-loader",
    title: "Thinking Loader",
    group: "Components",
    page: ThinkingLoaderPage,
    ported: true,
  },
  {
    path: "/components/tool-call-card",
    title: "Tool Call Card",
    group: "Components",
    page: ToolCallCardPage,
    ported: true,
  },
  {
    path: "/components/avatar",
    title: "Avatar",
    group: "Components",
    page: AvatarPage,
    ported: true,
  },
  {
    path: "/components/badge",
    title: "Badge",
    group: "Components",
    page: BadgePage,
    ported: true,
  },
  {
    path: "/components/button",
    title: "Button",
    group: "Components",
    page: ButtonPage,
    ported: true,
  },
  {
    path: "/components/change-summary",
    title: "Change Summary",
    group: "Components",
    page: ChangeSummaryPage,
    ported: true,
  },
  {
    path: "/components/checkbox",
    title: "Checkbox",
    group: "Components",
    page: CheckboxPage,
    ported: true,
  },
  {
    path: "/components/decision-inbox",
    title: "Decision Inbox",
    group: "Components",
    page: DecisionInboxPage,
    ported: true,
  },
  {
    path: "/components/dialog",
    title: "Dialog",
    group: "Components",
    page: DialogPage,
    ported: true,
  },
  {
    path: "/components/dropdown-menu",
    title: "Dropdown Menu",
    group: "Components",
    page: DropdownMenuPage,
    ported: true,
  },
  {
    path: "/components/email-draft",
    title: "Email Draft",
    group: "Components",
    page: EmailDraftPage,
    ported: true,
  },
  {
    path: "/components/empty-state",
    title: "Empty State",
    group: "Components",
    page: EmptyStatePage,
    ported: true,
  },
  {
    path: "/components/filter-menu",
    title: "Filter Menu",
    group: "Components",
    page: FilterMenuPage,
    ported: true,
  },
  {
    path: "/components/icon-button",
    title: "Icon Button",
    group: "Components",
    page: IconButtonPage,
    ported: true,
  },
  {
    path: "/components/notification-stack",
    title: "Notification Stack",
    group: "Components",
    page: NotificationStackPage,
    ported: true,
  },
  {
    path: "/components/otp-input",
    title: "OTP Input",
    group: "Components",
    page: OTPInputPage,
    ported: true,
  },
  {
    path: "/components/popover",
    title: "Popover",
    group: "Components",
    page: PopoverPage,
    ported: true,
  },
  {
    path: "/components/profile-menu",
    title: "Profile Menu",
    group: "Components",
    page: ProfileMenuPage,
    ported: true,
  },
  {
    path: "/components/progress-tracker",
    title: "Progress Tracker",
    group: "Components",
    page: ProgressTrackerPage,
    ported: true,
  },
  {
    path: "/components/reaction-bar",
    title: "Reaction Bar",
    group: "Components",
    page: ReactionBarPage,
    ported: true,
  },
  {
    path: "/components/segmented-control",
    title: "Segmented Control",
    group: "Components",
    page: SegmentedControlPage,
    ported: true,
  },
  {
    path: "/components/select",
    title: "Select",
    group: "Components",
    page: SelectPage,
    ported: true,
  },
  {
    path: "/components/skeleton",
    title: "Skeleton",
    group: "Components",
    page: SkeletonPage,
    ported: true,
  },
  {
    path: "/components/smart-recommendation",
    title: "Smart Recommendation",
    group: "Components",
    page: SmartRecommendationPage,
    ported: true,
  },
  {
    path: "/components/spinner",
    title: "Spinner",
    group: "Components",
    page: SpinnerPage,
    ported: true,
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
    ported: true,
  },
  {
    path: "/components/text-area",
    title: "Text Area",
    group: "Components",
    page: TextAreaPage,
    ported: true,
  },
  {
    path: "/components/text-field",
    title: "Text Field",
    group: "Components",
    page: TextFieldPage,
    ported: true,
  },
  {
    path: "/components/tips-panel",
    title: "Tips Panel",
    group: "Components",
    page: TipsPanelPage,
    ported: true,
  },
  {
    path: "/components/tooltip",
    title: "Tooltip",
    group: "Components",
    page: TooltipPage,
    ported: true,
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
    path: "/blocks/logo-marquee",
    title: "Logo Marquee",
    group: "Blocks",
    page: LogoMarqueePage,
    ported: true,
  },
  {
    path: "/blocks/testimonial-wall",
    title: "Testimonial Wall",
    group: "Blocks",
    page: TestimonialWallPage,
    ported: true,
  },
  {
    path: "/illustrations/cover-flow",
    title: "Cover Flow",
    group: "Illustrations",
    page: CoverFlowPage,
    ported: true,
  },
  {
    path: "/illustrations/frost-cloud",
    title: "Frost Cloud",
    group: "Illustrations",
    page: FrostCloudPage,
    ported: true,
  },
  {
    path: "/illustrations/glow-cloud",
    title: "Glow Cloud",
    group: "Illustrations",
    page: GlowCloudPage,
    ported: true,
  },
  {
    path: "/illustrations/integration-beam",
    title: "Integration Beam",
    group: "Illustrations",
    page: IntegrationBeamPage,
    ported: true,
  },
  {
    path: "/illustrations/logo-cluster",
    title: "Logo Cluster",
    group: "Illustrations",
    page: LogoClusterPage,
    ported: true,
  },
  {
    path: "/illustrations/model-wheel",
    title: "Model Wheel",
    group: "Illustrations",
    page: ModelWheelPage,
    ported: true,
  },
  {
    path: "/illustrations/region-dach",
    title: "DACH Region",
    group: "Illustrations",
    page: RegionDachPage,
    ported: true,
  },
  {
    path: "/illustrations/empty-calendar",
    title: "Empty Calendar",
    group: "Illustrations",
    page: EmptyCalendarPage,
    ported: true,
  },
  {
    path: "/illustrations/tab-overload",
    title: "Tab Overload",
    group: "Illustrations",
    page: TabOverloadPage,
    ported: true,
  },
  {
    path: "/illustrations/ghosted-chat",
    title: "Ghosted Chat",
    group: "Illustrations",
    page: GhostedChatPage,
    ported: true,
  },
  {
    path: "/illustrations/lead-sourcing",
    title: "Lead Sourcing",
    group: "Illustrations",
    page: LeadSourcingPage,
    ported: true,
  },
  {
    path: "/illustrations/enrichment-orbit",
    title: "Enrichment Orbit",
    group: "Illustrations",
    page: EnrichmentOrbitPage,
    ported: true,
  },
  {
    path: "/illustrations/side-folder",
    title: "Side Folder",
    group: "Illustrations",
    page: SideFolderPage,
    ported: true,
  },
  {
    path: "/illustrations/team-invite",
    title: "Team Invite",
    group: "Illustrations",
    page: TeamInvitePage,
    ported: true,
  },
  {
    path: "/illustrations/layer-stack",
    title: "Layer Stack",
    group: "Illustrations",
    page: LayerStackPage,
    ported: true,
  },
  {
    path: "/illustrations/agent-team",
    title: "Agent Team",
    group: "Illustrations",
    page: AgentTeamPage,
    ported: true,
  },
  {
    path: "/illustrations/integration-grid",
    title: "Integration Grid",
    group: "Illustrations",
    page: IntegrationGridPage,
    ported: true,
  },
  {
    path: "/motion/grid-background",
    title: "Grid Background",
    group: "Motion",
    page: GridBackgroundPage,
    ported: true,
  },
  {
    path: "/motion/number-ticker",
    title: "Number Ticker",
    group: "Motion",
    page: NumberTickerPage,
    ported: true,
  },
  {
    path: "/motion/shimmer-loader",
    title: "Shimmer Loader",
    group: "Motion",
    page: ShimmerLoaderPage,
    ported: true,
  },
  {
    path: "/motion/text-reveal",
    title: "Text Reveal",
    group: "Motion",
    page: TextRevealPage,
    ported: true,
  },
]
