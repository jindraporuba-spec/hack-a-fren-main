package cz.focuswriter.app

import android.graphics.Color
import android.os.Bundle
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.getcapacitor.BridgeActivity
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "ScreenLock")
class ScreenLockPlugin : Plugin() {

    @PluginMethod
    fun setSystemBarsColor(call: PluginCall) {
        val hex = call.getString("color") ?: "#DBF2FC"
        val darkIcons = call.getBoolean("darkIcons") ?: true
        activity.runOnUiThread {
            try {
                val parsedColor = Color.parseColor(hex)
                activity.window.statusBarColor = parsedColor
                activity.window.navigationBarColor = parsedColor
                val controller = WindowInsetsControllerCompat(activity.window, activity.window.decorView)
                controller.isAppearanceLightStatusBars = darkIcons
                controller.isAppearanceLightNavigationBars = darkIcons
                call.resolve()
            } catch (e: Exception) {
                call.reject(e.message)
            }
        }
    }

    @PluginMethod
    fun startLock(call: PluginCall) {
        activity.runOnUiThread {
            try {
                activity.startLockTask()
                call.resolve()
            } catch (e: Exception) {
                call.reject(e.message)
            }
        }
    }

    @PluginMethod
    fun stopLock(call: PluginCall) {
        activity.runOnUiThread {
            try {
                activity.stopLockTask()
                call.resolve()
            } catch (e: Exception) {
                call.reject(e.message)
            }
        }
    }

    @PluginMethod
    fun exitApp(call: PluginCall) {
        activity.runOnUiThread {
            try {
                try {
                    activity.stopLockTask()
                } catch (_: Exception) {}
                activity.finishAndRemoveTask()
                call.resolve()
            } catch (e: Exception) {
                try {
                    activity.finish()
                    call.resolve()
                } catch (ex: Exception) {
                    call.reject(ex.message)
                }
            }
        }
    }
}

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(ScreenLockPlugin::class.java)
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.parseColor("#DBF2FC")
        window.navigationBarColor = Color.parseColor("#DBF2FC")
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = true
        controller.isAppearanceLightNavigationBars = true
    }
}