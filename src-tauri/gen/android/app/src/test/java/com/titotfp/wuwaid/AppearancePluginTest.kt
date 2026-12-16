package com.titotfp.wuwaid

import android.graphics.Color
import android.view.WindowInsets
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [28])
class AppearancePluginTest {
  @Test
  fun nativeInsetPublishingStillDispatchesInsetsToWebView() {
    val activity = Robolectric.buildActivity(ComponentActivity::class.java).setup().get()
    try {
      val webView = object : WebView(activity) {
        var receivedInsets = false
        override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
          receivedInsets = true
          return insets
        }
      }
      activity.setContentView(webView)
      AppearancePlugin(activity).load(webView)
      webView.receivedInsets = false
      val insets = WindowInsetsCompat.Builder()
        .setInsets(WindowInsetsCompat.Type.systemBars(), Insets.of(0, 24, 0, 48))
        .build()
      ViewCompat.dispatchApplyWindowInsets(webView, insets)
      assertTrue("WebView must receive insets for keyboard viewport resizing", webView.receivedInsets)
    } finally {
      activity.finish()
    }
  }

  @Test
  fun themeChangesUpdateNavigationScrimTogetherWithSystemIcons() {
    RuntimeEnvironment.setQualifiers("+notnight")
    val activity = Robolectric.buildActivity(ComponentActivity::class.java).setup().get()
    try {
      activity.enableEdgeToEdge()
      val controller = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
      val lightScrim = Color.argb(0xe6, 0xff, 0xff, 0xff)
      val darkScrim = Color.argb(0x80, 0x1b, 0x1b, 0x1b)
      assertEquals(lightScrim, activity.window.navigationBarColor)

      applySystemBarTheme(activity, true)
      assertEquals(darkScrim, activity.window.navigationBarColor)
      assertFalse(controller.isAppearanceLightStatusBars)
      assertFalse(controller.isAppearanceLightNavigationBars)

      applySystemBarTheme(activity, false)
      assertEquals(lightScrim, activity.window.navigationBarColor)
      assertTrue(controller.isAppearanceLightStatusBars)
      assertTrue(controller.isAppearanceLightNavigationBars)
    } finally {
      activity.finish()
    }
  }
}
