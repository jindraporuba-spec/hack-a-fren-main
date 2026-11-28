package cz.focuswriter.app

import android.app.ActivityManager
import android.content.Context
import android.graphics.Color
import android.os.Build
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
                MainActivity.isScreenLockActive = true
                if (!isInLockTaskMode()) {
                    activity.startLockTask()
                }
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
                MainActivity.isScreenLockActive = false
                if (isInLockTaskMode()) {
                    activity.stopLockTask()
                }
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
                MainActivity.isScreenLockActive = false
                try {
                    if (isInLockTaskMode()) {
                        activity.stopLockTask()
                    }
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

    private fun isInLockTaskMode(): Boolean {
        val am = activity.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return false
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_NONE
        } else {
            @Suppress("DEPRECATION")
            am.isInLockTaskMode
        }
    }
}

class MainActivity : BridgeActivity() {
    companion object {
        @Volatile
        var isScreenLockActive: Boolean = false
    }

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

    override fun onResume() {
        super.onResume()
        if (isScreenLockActive) {
            try {
                startLockTask()
            } catch (_: Exception) {}
        }
    }
}