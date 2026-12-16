package com.titotfp.wuwaid

import android.app.Activity
import android.content.res.Configuration
import android.graphics.Color
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin

@InvokeArg
class AppearanceArgs {
  var dark: Boolean = false
}

// Reapply both icons and scrims: Android 8–9 keeps a launch-time navigation
// scrim, so changing only the icons can leave white buttons on a white bar.
internal fun applySystemBarTheme(activity: ComponentActivity, dark: Boolean) {
  activity.enableEdgeToEdge(
    statusBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { dark },
    navigationBarStyle = SystemBarStyle.auto(
      Color.argb(0xe6, 0xff, 0xff, 0xff),
      Color.argb(0x80, 0x1b, 0x1b, 0x1b),
    ) { dark },
  )
}

@TauriPlugin
class AppearancePlugin(private val activity: Activity) : Plugin(activity) {
  private var webView: WebView? = null

  override fun load(webView: WebView) {
    this.webView = webView
    ViewCompat.setOnApplyWindowInsetsListener(webView) { _, insets ->
      publishInsets(webView, insets)
      // Retain WebView's own IME/visual-viewport handling.
      ViewCompat.onApplyWindowInsets(webView, insets)
    }
    ViewCompat.requestApplyInsets(webView)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    // Navigation-mode overlays change asset paths. Keep the Activity/plugins
    // alive and re-read insets rather than replacing their live workers.
    webView?.let { ViewCompat.requestApplyInsets(it) }
  }

  private fun publishInsets(webView: WebView, insets: WindowInsetsCompat) {
    val bars = insets.getInsets(
      WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
    )
    val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
    // Android WebView can report CSS env(safe-area-inset-*) as zero even
    // while drawing under three-button navigation. Keep browser env() as a
    // fallback and publish actual native pixel insets in CSS pixels.
    webView.evaluateJavascript("""
      (() => {
        const s = document.documentElement.style;
        const d = window.devicePixelRatio || 1;
        s.setProperty('--android-inset-top', (${bars.top} / d) + 'px');
        s.setProperty('--android-inset-right', (${bars.right} / d) + 'px');
        s.setProperty('--android-inset-bottom', (${bars.bottom} / d) + 'px');
        s.setProperty('--android-inset-left', (${bars.left} / d) + 'px');
        s.setProperty('--android-ime-bottom', (${ime.bottom} / d) + 'px');
        window.dispatchEvent(new CustomEvent('wuwa-insets', {
          detail: {
            keyboardHeight: ${ime.bottom} / d,
            visibleHeight: (${webView.height} - ${ime.bottom}) / d
          }
        }));
      })()
    """.trimIndent(), null)
  }

  @Command
  fun setTheme(invoke: Invoke) {
    val args = invoke.parseArgs(AppearanceArgs::class.java)
    activity.runOnUiThread {
      applySystemBarTheme(activity as ComponentActivity, args.dark)
      webView?.let { view ->
        ViewCompat.getRootWindowInsets(view)?.let { publishInsets(view, it) }
      }
      invoke.resolve()
    }
  }
}
