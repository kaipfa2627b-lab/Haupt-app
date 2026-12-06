package com.example.schulordnerai

import android.os.Bundle
import android.util.Log
import android.content.pm.ApplicationInfo
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.google.firebase.FirebaseApp
import com.example.schulordnerai.ui.theme.SchulOrdnerAITheme
import com.example.schulordnerai.ui.screens.BinderScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        installDebugAppCheckProvider()

        setContent {
            SchulOrdnerAITheme {
                PermissionAssistantGate { IntroGateScreen { BinderScreen() } }
            }
        }
    }
}

private fun ComponentActivity.installDebugAppCheckProvider() {
    val isDebuggable =
        applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

    if (!isDebuggable) return

    try {
        FirebaseApp.initializeApp(this)

        val appCheckClass = Class.forName(
            "com.google.firebase.appcheck.FirebaseAppCheck"
        )
        val providerFactoryClass = Class.forName(
            "com.google.firebase.appcheck.AppCheckProviderFactory"
        )
        val getInstanceMethod = appCheckClass.getMethod("getInstance")
        val appCheckInstance = getInstanceMethod.invoke(null)

        val debugFactoryClass = Class.forName(
            "com.google.firebase.appcheck.DebugAppCheckProviderFactory"
        )
        val debugFactoryInstance =
            debugFactoryClass.getField("INSTANCE").get(null)

        val installMethod = appCheckClass.getMethod(
            "installAppCheckProviderFactory",
            providerFactoryClass
        )
        installMethod.invoke(appCheckInstance, debugFactoryInstance)
    } catch (e: Exception) {
        Log.e("MainActivity", "AppCheck Debug Provider fail", e)
    }
}
