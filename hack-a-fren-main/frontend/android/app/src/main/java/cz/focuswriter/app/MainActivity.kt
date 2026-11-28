package cz.focuswriter.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "ScreenLock")
class ScreenLockPlugin : Plugin() {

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
}

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(ScreenLockPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}