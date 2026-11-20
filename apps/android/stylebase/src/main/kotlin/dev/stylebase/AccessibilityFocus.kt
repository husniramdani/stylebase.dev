package dev.stylebase

import android.os.Build
import android.view.View
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.semantics.semantics

/**
 * Where TalkBack's focus goes when the control it was on folds away, as the web's focus hand-off does. The only
 * `android.*` in the components: Compose's own focus moves input focus, not the screen reader's.
 */
internal class SBFocusTarget {
  internal var view: View? = null

  /** Moves TalkBack's focus here once the target is in the tree. Does nothing without touch exploration. */
  fun request() {
    val v = view ?: return
    if (!touchExploring(v)) return
    holdFocus(v, 0) { root -> find(root)?.id }
  }

  /**
   * Moves TalkBack's focus to the first control inside the first of these [areas] that has one (in the order TalkBack
   * reads them), or to this target itself: where the web's dialogs and popovers put the focus when they open
   */
  fun requestFirstControl(vararg areas: SBFocusTarget) {
    val v = view ?: return
    if (!touchExploring(v)) return
    holdFocus(v, 0) { root ->
      areas.firstNotNullOfOrNull { a -> a.find(root)?.let { firstControl(it) } }?.id ?: find(root)?.id
    }
  }

  internal fun find(node: SemanticsNode): SemanticsNode? {
    if (node.config.getOrElseNullable(FocusTargetKey) { null } === this) return node
    for (child in node.children) find(child)?.let { return it }
    return null
  }

  private fun firstControl(node: SemanticsNode): SemanticsNode? {
    val c = node.config
    if (c.contains(SemanticsActions.OnClick) && !c.contains(SemanticsProperties.Disabled)) return node
    for (child in node.children) firstControl(child)?.let { return it }
    return null
  }
}

/**
 * Puts TalkBack's focus back where it was, as the web's dialogs and popovers hand the focus back to their trigger:
 * [capture] notes the node TalkBack is on in this view, [restore] moves the focus back to it.
 */
internal class SBFocusReturn {
  internal var view: View? = null
  private var id: Int? = null

  fun capture() {
    val v = view ?: return
    if (!touchExploring(v)) return
    val provider = v.accessibilityNodeProvider ?: return
    val root = (v as? RootForTest)?.semanticsOwner?.unmergedRootSemanticsNode ?: return
    id = focused(root) { provider.createAccessibilityNodeInfo(it)?.isAccessibilityFocused == true }
  }

  fun restore() {
    val v = view ?: return
    val to = id ?: return
    id = null
    if (!touchExploring(v)) return
    holdFocus(v, 0) { root -> to.takeIf { exists(root, it) } }
  }

  private fun focused(node: SemanticsNode, held: (Int) -> Boolean): Int? {
    if (held(node.id)) return node.id
    for (child in node.children) focused(child, held)?.let { return it }
    return null
  }

  private fun exists(node: SemanticsNode, id: Int): Boolean = node.id == id || node.children.any { exists(it, id) }
}

private fun touchExploring(v: View) = v.context.getSystemService(AccessibilityManager::class.java)?.isTouchExplorationEnabled == true

// The target may still be folding in, and TalkBack may move its focus once more when the old control goes away, so
// try again until the target holds the focus, for up to about two seconds
private fun holdFocus(v: View, tries: Int, target: (SemanticsNode) -> Int?) {
  v.postDelayed({
    val provider = v.accessibilityNodeProvider
    val id = (v as? RootForTest)?.semanticsOwner?.unmergedRootSemanticsNode?.let(target)
    val held = id != null && provider?.createAccessibilityNodeInfo(id)?.isAccessibilityFocused == true
    if (!held && id != null) provider?.performAction(id, AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)
    if (tries < 12 && (!held || tries < 3)) holdFocus(v, tries + 1, target)
  }, if (tries == 0) 100 else 150)
}

private val FocusTargetKey = SemanticsPropertyKey<SBFocusTarget>("SBFocusTarget")

@Composable
internal fun rememberSBFocusTarget(): SBFocusTarget {
  val view = LocalView.current
  return remember { SBFocusTarget() }.also { it.view = view }
}

@Composable
internal fun rememberSBFocusReturn(): SBFocusReturn {
  val view = LocalView.current
  return remember { SBFocusReturn() }.also { it.view = view }
}

/** Marks the control `target` moves TalkBack's focus to; put it on the same node as the control's clickable */
internal fun Modifier.sbFocusTarget(target: SBFocusTarget): Modifier = semantics { set(FocusTargetKey, target) }

/**
 * Takes the system Back (the gesture or the key) while [enabled], ahead of the activity, and calls [onBack]: for a
 * list in a popup that leaves the input focus and the keyboard with its field, so the popup can't take Back itself.
 * Android 13+ apps that use the back callbacks get it here, ahead of the keyboard (so the first Back closes the list
 * and the next hides the keyboard); otherwise Back comes as a key event, which the field catches itself.
 */
@Composable
internal fun SBBackHandler(enabled: Boolean, onBack: () -> Unit) {
  val view = LocalView.current
  val latest = rememberUpdatedState(onBack)
  DisposableEffect(view, enabled) {
    if (!enabled || Build.VERSION.SDK_INT < 33) return@DisposableEffect onDispose {}
    val dispatcher = view.findOnBackInvokedDispatcher() ?: return@DisposableEffect onDispose {}
    val callback = OnBackInvokedCallback { latest.value() }
    dispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_OVERLAY, callback)
    onDispose { dispatcher.unregisterOnBackInvokedCallback(callback) }
  }
}
