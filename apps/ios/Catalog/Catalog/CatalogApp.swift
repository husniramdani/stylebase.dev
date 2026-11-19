import Stylebase
import SwiftUI

/// Every state of every native component, live: buttons press, fields edit, switches toggle.
@main
struct CatalogApp: App {
  var body: some Scene {
    WindowGroup { Catalog() }
  }
}

struct Catalog: View {
  var body: some View {
    NavigationStack {
      List(Component.allCases) { component in
        NavigationLink(component.title) { Gallery(component: component) }
      }
      .navigationTitle("Stylebase")
    }
  }
}

struct Gallery: View {
  let component: Component
  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 28) {
        component.demo
        ForEach((try? component.states()) ?? []) { state in
          VStack(alignment: .leading, spacing: 10) {
            Text(state.name)
              .font(.caption.monospaced())
              .foregroundStyle(theme.colors.muted.resolve(scheme))
            component.view(state.props)
          }
        }
      }
      .padding(20)
      .frame(maxWidth: .infinity, alignment: .leading)
    }
    .background(theme.colors.background.resolve(scheme))
    .navigationTitle(component.title)
  }
}
