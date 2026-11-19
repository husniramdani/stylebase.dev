import SwiftUI

/*
 * Dropdown Menu – a menu of actions or choices that opens from any trigger: icons, a quieter second line, dividers,
 * red items for what can't be undone, checks for choices and submenus.
 *
 *   StylebaseDropdownMenu(items: [
 *     .init("Rename", icon: Image(systemName: "pencil")) { rename() },
 *     .init("Share", description: "Anyone with the link can view") { share() },
 *     .init("Delete", icon: Image(systemName: "trash"), danger: true, divider: true) { delete() },
 *   ]) {
 *     Label("More", systemImage: "ellipsis")
 *   }
 *
 * The menu is the system Menu, as iPhone users expect: placement, haptics, dismissal, submenus and VoiceOver come
 * from iOS. The title is the menu's section header; a divider starts a new section. The web's shortcuts and keepOpen
 * have no iPhone equivalent: menus there show no shortcuts, and keeping one open applies to the whole menu.
 */

public struct StylebaseDropdownMenu<Label: View>: View {
  /// One action or choice; `checked` makes it a choice that shows a check, `submenu` opens more items to the side
  public struct Item: Identifiable {
    public let id = UUID()
    public var label: String
    public var description: String?
    public var icon: Image?
    public var checked: Bool?
    public var danger: Bool
    /// Starts a new group of items, below a line
    public var divider: Bool
    public var disabled: Bool
    public var submenu: [Item]
    public var action: () -> Void

    public init(
      _ label: String, description: String? = nil, icon: Image? = nil, checked: Bool? = nil, danger: Bool = false,
      divider: Bool = false, disabled: Bool = false, submenu: [Item] = [], action: @escaping () -> Void = {}
    ) {
      self.label = label
      self.description = description
      self.icon = icon
      self.checked = checked
      self.danger = danger
      self.divider = divider
      self.disabled = disabled
      self.submenu = submenu
      self.action = action
    }
  }

  let items: [Item]
  let title: String?
  let label: Label

  public init(items: [Item], title: String? = nil, @ViewBuilder label: () -> Label) {
    self.items = items
    self.title = title
    self.label = label()
  }

  public var body: some View {
    Menu {
      Self.content(items, title: title)
    } label: {
      label
    }
  }

  /// The items in sections: a new one at each divider, the first under the title
  @ViewBuilder static func content(_ items: [Item], title: String?) -> some View {
    let groups = sections(items)
    ForEach(Array(groups.enumerated()), id: \.offset) { i, group in
      if i == 0, let title {
        Section(title) { rows(group) }
      } else {
        Section { rows(group) }
      }
    }
  }

  private static func sections(_ items: [Item]) -> [[Item]] {
    var groups: [[Item]] = [[]]
    for item in items {
      if item.divider && !(groups.last?.isEmpty ?? true) { groups.append([]) }
      groups[groups.count - 1].append(item)
    }
    return groups
  }

  private static func rows(_ items: [Item]) -> some View {
    ForEach(items) { item in row(item) }
  }

  @ViewBuilder private static func row(_ item: Item) -> some View {
    if !item.submenu.isEmpty {
      Menu {
        // Erased: a submenu holds the same kind of content as the menu around it
        AnyView(content(item.submenu, title: nil))
      } label: {
        titles(item)
      }
      .disabled(item.disabled)
    } else if let checked = item.checked {
      // A toggle shows the system check; picking it runs the action, which owns the state
      Toggle(isOn: Binding(get: { checked }, set: { _ in item.action() })) { titles(item) }
        .disabled(item.disabled)
    } else {
      Button(role: item.danger ? .destructive : nil, action: item.action) { titles(item) }
        .disabled(item.disabled)
    }
  }

  /// The label with its icon, and the description as the subtitle
  @ViewBuilder private static func titles(_ item: Item) -> some View {
    if let icon = item.icon {
      // The subtitle follows the Label: a second Text inside the Label's title isn't shown by the menu
      SwiftUI.Label { Text(item.label) } icon: { icon }
      if let description = item.description { Text(description) }
    } else {
      Text(item.label)
      if let description = item.description { Text(description) }
    }
  }
}
