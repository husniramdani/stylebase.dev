import type { ComponentType } from "react"
import { ports } from "@/frameworks"
import NativeIntroductionPage from "@/pages/native-introduction"
import {
  NativeColorsPage,
  NativeRadiusPage,
  NativeShadowsPage,
  NativeTypographyPage,
} from "@/pages/native-tokens"
import { platform, type Platform } from "@/platform"
import AccessibilityPage from "@/pages/accessibility"
import AgentTeamPage from "@/pages/agent-team"
import AgentSkillsPage from "@/pages/agent-skills"
import AvatarPage from "@/pages/avatar"
import BadgePage from "@/pages/badge"
import ButtonPage from "@/pages/button"
import ChangelogPage from "@/pages/changelog"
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
import {
  ComponentsOverviewPage,
  IllustrationsOverviewPage,
} from "@/pages/overview"
import ModelWheelPage from "@/pages/model-wheel"
import TextRevealPage from "@/pages/text-reveal"
import EmptyStatePage from "@/pages/empty-state"
import SpinnerPage from "@/pages/spinner"
import ShimmerLoaderPage from "@/pages/shimmer-loader"
import DropdownMenuPage from "@/pages/dropdown-menu"
import FilterMenuPage from "@/pages/filter-menu"
import GridBackgroundPage from "@/pages/grid-background"
import IntroductionPage from "@/pages/introduction"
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
import SoundsPage from "@/pages/sounds"
import SwitchPage from "@/pages/switch"
import TagInputPage from "@/pages/tag-input"
import TextAreaPage from "@/pages/text-area"
import TestimonialWallPage from "@/pages/testimonial-wall"
import TextFieldPage from "@/pages/text-field"
import ThinkingLoaderPage from "@/pages/thinking-loader"
import MatrixOrbPage from "@/pages/matrix-orb"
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
  // Sub-heading inside Components and Illustrations; items are sorted by it, then A–Z.
  category?: string
  page: ComponentType
  // Ported pages draw their own breadcrumb and header
  ported?: boolean
}

const allRoutes: Route[] = [
  {
    path: "/docs",
    title: "Introduction",
    group: "Docs",
    page: IntroductionPage,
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
    path: "/docs/changelog",
    title: "Changelog",
    group: "Docs",
    page: ChangelogPage,
  },
  {
    path: "/docs/colors",
    title: "Colors",
    group: "Design System",
    page: ColorsPage,
  },
  {
    path: "/docs/typography",
    title: "Typography",
    group: "Design System",
    page: TypographyPage,
  },
  {
    path: "/docs/radius",
    title: "Radius",
    group: "Design System",
    page: RadiusPage,
  },
  {
    path: "/docs/shadows",
    title: "Shadows",
    group: "Design System",
    page: ShadowsPage,
  },
  {
    path: "/docs/sounds",
    title: "Sounds",
    group: "Design System",
    page: SoundsPage,
  },
  {
    path: "/docs/components",
    title: "Overview",
    group: "Components",
    page: ComponentsOverviewPage,
  },
  {
    path: "/docs/components/button",
    title: "Button",
    group: "Components",
    category: "Actions",
    page: ButtonPage,
    ported: true,
  },
  {
    path: "/docs/components/icon-button",
    title: "Icon Button",
    group: "Components",
    category: "Actions",
    page: IconButtonPage,
    ported: true,
  },
  {
    path: "/docs/components/reaction-bar",
    title: "Reaction Bar",
    group: "Components",
    category: "Actions",
    page: ReactionBarPage,
    ported: true,
  },
  {
    path: "/docs/components/field",
    title: "Field",
    group: "Components",
    category: "Text entry",
    page: FieldPage,
  },
  {
    path: "/docs/components/otp-input",
    title: "OTP Input",
    group: "Components",
    category: "Text entry",
    page: OTPInputPage,
    ported: true,
  },
  {
    path: "/docs/components/tag-input",
    title: "Tag Input",
    group: "Components",
    category: "Text entry",
    page: TagInputPage,
    ported: true,
  },
  {
    path: "/docs/components/text-area",
    title: "Text Area",
    group: "Components",
    category: "Text entry",
    page: TextAreaPage,
    ported: true,
  },
  {
    path: "/docs/components/text-field",
    title: "Text Field",
    group: "Components",
    category: "Text entry",
    page: TextFieldPage,
    ported: true,
  },
  {
    path: "/docs/components/checkbox",
    title: "Checkbox",
    group: "Components",
    category: "Choices",
    page: CheckboxPage,
    ported: true,
  },
  {
    path: "/docs/components/combobox",
    title: "Combobox",
    group: "Components",
    category: "Choices",
    page: ComboboxPage,
  },
  {
    path: "/docs/components/segmented-control",
    title: "Segmented Control",
    group: "Components",
    category: "Choices",
    page: SegmentedControlPage,
    ported: true,
  },
  {
    path: "/docs/components/select",
    title: "Select",
    group: "Components",
    category: "Choices",
    page: SelectPage,
    ported: true,
  },
  {
    path: "/docs/components/switch",
    title: "Switch",
    group: "Components",
    category: "Choices",
    page: SwitchPage,
    ported: true,
  },
  {
    path: "/docs/components/dialog",
    title: "Dialog",
    group: "Components",
    category: "Menus & overlays",
    page: DialogPage,
    ported: true,
  },
  {
    path: "/docs/components/dropdown-menu",
    title: "Dropdown Menu",
    group: "Components",
    category: "Menus & overlays",
    page: DropdownMenuPage,
    ported: true,
  },
  {
    path: "/docs/components/filter-menu",
    title: "Filter Menu",
    group: "Components",
    category: "Menus & overlays",
    page: FilterMenuPage,
    ported: true,
  },
  {
    path: "/docs/components/popover",
    title: "Popover",
    group: "Components",
    category: "Menus & overlays",
    page: PopoverPage,
    ported: true,
  },
  {
    path: "/docs/components/profile-menu",
    title: "Profile Menu",
    group: "Components",
    category: "Menus & overlays",
    page: ProfileMenuPage,
    ported: true,
  },
  {
    path: "/docs/components/tooltip",
    title: "Tooltip",
    group: "Components",
    category: "Menus & overlays",
    page: TooltipPage,
    ported: true,
  },
  {
    path: "/docs/components/empty-state",
    title: "Empty State",
    group: "Components",
    category: "Feedback",
    page: EmptyStatePage,
    ported: true,
  },
  {
    path: "/docs/components/notification-stack",
    title: "Notification Stack",
    group: "Components",
    category: "Feedback",
    page: NotificationStackPage,
    ported: true,
  },
  {
    path: "/docs/components/progress-tracker",
    title: "Progress Tracker",
    group: "Components",
    category: "Feedback",
    page: ProgressTrackerPage,
    ported: true,
  },
  {
    path: "/docs/components/skeleton",
    title: "Skeleton",
    group: "Components",
    category: "Feedback",
    page: SkeletonPage,
    ported: true,
  },
  {
    path: "/docs/components/spinner",
    title: "Spinner",
    group: "Components",
    category: "Feedback",
    page: SpinnerPage,
    ported: true,
  },
  {
    path: "/docs/components/tips-panel",
    title: "Tips Panel",
    group: "Components",
    category: "Feedback",
    page: TipsPanelPage,
    ported: true,
  },
  {
    path: "/docs/components/avatar",
    title: "Avatar",
    group: "Components",
    category: "Display",
    page: AvatarPage,
    ported: true,
  },
  {
    path: "/docs/components/badge",
    title: "Badge",
    group: "Components",
    category: "Display",
    page: BadgePage,
    ported: true,
  },
  {
    path: "/docs/components/change-summary",
    title: "Change Summary",
    group: "Components",
    category: "Display",
    page: ChangeSummaryPage,
    ported: true,
  },
  {
    path: "/docs/components/comment-thread",
    title: "Comment Thread",
    group: "Components",
    category: "AI & agents",
    page: CommentThreadPage,
    ported: true,
  },
  {
    path: "/docs/components/decision-inbox",
    title: "Decision Inbox",
    group: "Components",
    category: "AI & agents",
    page: DecisionInboxPage,
    ported: true,
  },
  {
    path: "/docs/components/email-draft",
    title: "Email Draft",
    group: "Components",
    category: "AI & agents",
    page: EmailDraftPage,
    ported: true,
  },
  {
    path: "/docs/components/message-actions",
    title: "Message Actions",
    group: "Components",
    category: "AI & agents",
    page: MessageActionsPage,
    ported: true,
  },
  {
    path: "/docs/components/matrix-orb",
    title: "Matrix Orb",
    group: "Components",
    category: "AI & agents",
    page: MatrixOrbPage,
    ported: true,
  },
  {
    path: "/docs/components/smart-recommendation",
    title: "Smart Recommendation",
    group: "Components",
    category: "AI & agents",
    page: SmartRecommendationPage,
    ported: true,
  },
  {
    path: "/docs/components/thinking-loader",
    title: "Thinking Loader",
    group: "Components",
    category: "AI & agents",
    page: ThinkingLoaderPage,
    ported: true,
  },
  {
    path: "/docs/components/tool-call-card",
    title: "Tool Call Card",
    group: "Components",
    category: "AI & agents",
    page: ToolCallCardPage,
    ported: true,
  },
  {
    path: "/docs/blocks/logo-marquee",
    title: "Logo Marquee",
    group: "Blocks",
    page: LogoMarqueePage,
    ported: true,
  },
  {
    path: "/docs/blocks/testimonial-wall",
    title: "Testimonial Wall",
    group: "Blocks",
    page: TestimonialWallPage,
    ported: true,
  },
  {
    path: "/docs/illustrations",
    title: "Overview",
    group: "Illustrations",
    page: IllustrationsOverviewPage,
  },
  {
    path: "/docs/illustrations/agent-team",
    title: "Agent Team",
    group: "Illustrations",
    category: "Integrations & AI",
    page: AgentTeamPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/enrichment-orbit",
    title: "Enrichment Orbit",
    group: "Illustrations",
    category: "Integrations & AI",
    page: EnrichmentOrbitPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/integration-beam",
    title: "Integration Beam",
    group: "Illustrations",
    category: "Integrations & AI",
    page: IntegrationBeamPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/integration-grid",
    title: "Integration Grid",
    group: "Illustrations",
    category: "Integrations & AI",
    page: IntegrationGridPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/lead-sourcing",
    title: "Lead Sourcing",
    group: "Illustrations",
    category: "Integrations & AI",
    page: LeadSourcingPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/logo-cluster",
    title: "Logo Cluster",
    group: "Illustrations",
    category: "Integrations & AI",
    page: LogoClusterPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/model-wheel",
    title: "Model Wheel",
    group: "Illustrations",
    category: "Integrations & AI",
    page: ModelWheelPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/cover-flow",
    title: "Cover Flow",
    group: "Illustrations",
    category: "Product features",
    page: CoverFlowPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/region-dach",
    title: "DACH Region",
    group: "Illustrations",
    category: "Product features",
    page: RegionDachPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/layer-stack",
    title: "Layer Stack",
    group: "Illustrations",
    category: "Product features",
    page: LayerStackPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/side-folder",
    title: "Side Folder",
    group: "Illustrations",
    category: "Product features",
    page: SideFolderPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/team-invite",
    title: "Team Invite",
    group: "Illustrations",
    category: "Product features",
    page: TeamInvitePage,
    ported: true,
  },
  {
    path: "/docs/illustrations/empty-calendar",
    title: "Empty Calendar",
    group: "Illustrations",
    category: "Pain points",
    page: EmptyCalendarPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/ghosted-chat",
    title: "Ghosted Chat",
    group: "Illustrations",
    category: "Pain points",
    page: GhostedChatPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/tab-overload",
    title: "Tab Overload",
    group: "Illustrations",
    category: "Pain points",
    page: TabOverloadPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/frost-cloud",
    title: "Frost Cloud",
    group: "Illustrations",
    category: "Characters",
    page: FrostCloudPage,
    ported: true,
  },
  {
    path: "/docs/illustrations/glow-cloud",
    title: "Glow Cloud",
    group: "Illustrations",
    category: "Characters",
    page: GlowCloudPage,
    ported: true,
  },
  {
    path: "/docs/motion/grid-background",
    title: "Grid Background",
    group: "Motion",
    page: GridBackgroundPage,
    ported: true,
  },
  {
    path: "/docs/motion/number-ticker",
    title: "Number Ticker",
    group: "Motion",
    page: NumberTickerPage,
    ported: true,
  },
  {
    path: "/docs/motion/shimmer-loader",
    title: "Shimmer Loader",
    group: "Motion",
    page: ShimmerLoaderPage,
    ported: true,
  },
  {
    path: "/docs/motion/text-reveal",
    title: "Text Reveal",
    group: "Motion",
    page: TextRevealPage,
    ported: true,
  },
]

/** The items a native site has: the components its port has, by name */
const nativeItems: Record<Exclude<Platform, "web">, string[]> = {
  ios: ports.swiftui!.items,
  android: ports.compose!.items,
}

/** The iOS and Android sites' own versions of web pages: the same paths, with Swift and Kotlin in place of CSS */
const nativePages: Record<string, ComponentType> = {
  "/docs": NativeIntroductionPage,
  "/docs/colors": NativeColorsPage,
  "/docs/typography": NativeTypographyPage,
  "/docs/radius": NativeRadiusPage,
  "/docs/shadows": NativeShadowsPage,
}

/** The pages a platform's site has. iOS and Android have Introduction, Installation, the Design System pages and the
 * components their port has so far */
export const routesFor = (target: Platform) =>
  target === "web"
    ? allRoutes
    : allRoutes
        .filter(
          (route) =>
            route.path === "/docs/installation" ||
            route.path in nativePages ||
            (route.group === "Components" &&
              nativeItems[target].some(
                (name) => route.path === `/docs/components/${name}`
              ))
        )
        .map((route) => ({
          ...route,
          page: nativePages[route.path] ?? route.page,
        }))

/** This site's pages, in sidebar order */
export const routes = routesFor(platform)
