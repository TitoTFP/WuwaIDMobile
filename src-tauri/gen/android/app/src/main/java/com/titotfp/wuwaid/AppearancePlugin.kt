package com.titotfp.wuwaid

import android.app.Activity
import android.graphics.Color
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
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
  @Command
  fun setTheme(invoke: Invoke) {
    val args = invoke.parseArgs(AppearanceArgs::class.java)
    activity.runOnUiThread {
      applySystemBarTheme(activity as ComponentActivity, args.dark)
      invoke.resolve()
    }
  }
}
