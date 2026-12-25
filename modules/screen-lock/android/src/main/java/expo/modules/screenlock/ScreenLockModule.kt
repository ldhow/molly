package expo.modules.screenlock

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Tells "the phone was locked" apart from "the user went to another app".
 * Android announces both ends: the screen turning off, and the user getting
 * past the lock screen.
 */
class ScreenLockModule : Module() {
  private var watching = false
  private var lockedAt: Double? = null
  private var unlockedAt: Double? = null
  private var receiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("ScreenLock")

    Events("onLock", "onUnlock")

    Function("setWatching") { enabled: Boolean ->
      watching = enabled
      lockedAt = null
      unlockedAt = null
      if (enabled) register() else unregister()
    }

    Function("getLockState") {
      mapOf("lockedAt" to lockedAt, "unlockedAt" to unlockedAt)
    }

    OnDestroy {
      unregister()
    }
  }

  private fun register() {
    if (receiver != null) return
    val context = appContext.reactContext?.applicationContext ?: return
    val created = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        if (!watching) return
        val now = System.currentTimeMillis().toDouble()
        when (intent?.action) {
          Intent.ACTION_SCREEN_OFF -> {
            lockedAt = now
            unlockedAt = null
            sendEvent("onLock", mapOf("at" to now))
          }
          Intent.ACTION_USER_PRESENT -> {
            unlockedAt = now
            sendEvent("onUnlock", mapOf("at" to now))
          }
        }
      }
    }
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_USER_PRESENT)
    }
    ContextCompat.registerReceiver(context, created, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    receiver = created
  }

  private fun unregister() {
    val current = receiver ?: return
    receiver = null
    runCatching { appContext.reactContext?.applicationContext?.unregisterReceiver(current) }
  }
}
