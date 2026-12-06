package com.example.schulordnerai

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner

private val PermissionNavy = Color(0xFF0B1926)
private val PermissionPaper = Color(0xFFF5EFE6)
private val PermissionCopper = Color(0xFFC39B78)
private val PermissionGreen = Color(0xFF65B88A)

/**
 * Einmaliger, zentraler Einrichtungsassistent. Android-Berechtigungen werden
 * einzeln angefragt; Sonderzugriffe werden in den Systemeinstellungen aktiviert.
 */
@Composable
fun PermissionAssistantGate(content: @Composable () -> Unit) {
    val context = LocalContext.current
    val prefs = remember {
        context.getSharedPreferences("SchulOrdnerSettings", Context.MODE_PRIVATE)
    }
    var setupFinished by remember {
        mutableStateOf(prefs.getBoolean("permission_assistant_completed_v1", false))
    }

    if (setupFinished) {
        content()
        return
    }

    var refreshToken by remember { mutableIntStateOf(0) }
    val lifecycleOwner = LocalLifecycleOwner.current

    fun hasPermission(permission: String): Boolean =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    val cameraGranted = remember(refreshToken) { hasPermission(Manifest.permission.CAMERA) }
    val microphoneGranted = remember(refreshToken) { hasPermission(Manifest.permission.RECORD_AUDIO) }
    val notificationsGranted = remember(refreshToken) {
        Build.VERSION.SDK_INT < 33 || hasPermission(Manifest.permission.POST_NOTIFICATIONS)
    }
    val notificationListenerGranted = remember(refreshToken) {
        val enabled = Settings.Secure.getString(
            context.contentResolver, "enabled_notification_listeners"
        ).orEmpty()
        enabled.split(':').any { it.equals(context.packageName, ignoreCase = true) }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) refreshToken++
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { refreshToken++ }

    val filePicker = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { refreshToken++ }

    fun openNotificationListenerSettings() {
        val intent = Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")
        runCatching { context.startActivity(intent) }
            .onFailure {
                context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:${context.packageName}")
                })
            }
    }

    Surface(Modifier.fillMaxSize(), color = PermissionNavy) {
        Column(
            Modifier.fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 22.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.Start
        ) {
            Text("SCHULORDNER AI", color = PermissionCopper, fontSize = 12.sp,
                fontWeight = FontWeight.Bold, letterSpacing = 2.sp)
            Spacer(Modifier.height(12.dp))
            Text("Berechtigungen\n& Einrichtung", color = PermissionPaper,
                fontSize = 30.sp, lineHeight = 36.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(10.dp))
            Text(
                "Damit Scanner, Sprachfunktionen und das Benachrichtigungscenter funktionieren, " +
                    "richten wir die benötigten Zugriffe gemeinsam ein. Du kannst einzelne Schritte überspringen.",
                color = PermissionPaper.copy(alpha = .78f), fontSize = 14.sp, lineHeight = 21.sp
            )
            Spacer(Modifier.height(22.dp))

            PermissionRow(
                title = "Kamera",
                description = "Arbeitsblätter und Schulbuchseiten scannen.",
                granted = cameraGranted,
                actionLabel = if (cameraGranted) "Erlaubt" else "Kamera erlauben",
                onAction = { permissionLauncher.launch(Manifest.permission.CAMERA) }
            )
            PermissionRow(
                title = "Mikrofon",
                description = "Für Sprachfunktionen und Spracheingabe.",
                granted = microphoneGranted,
                actionLabel = if (microphoneGranted) "Erlaubt" else "Mikrofon erlauben",
                onAction = { permissionLauncher.launch(Manifest.permission.RECORD_AUDIO) }
            )
            PermissionRow(
                title = "Mitteilungen",
                description = "Darf SchulOrdner AI Benachrichtigungen anzeigen.",
                granted = notificationsGranted,
                actionLabel = if (notificationsGranted) "Verfügbar" else "Mitteilungen erlauben",
                onAction = {
                    if (Build.VERSION.SDK_INT >= 33) {
                        permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    } else refreshToken++
                }
            )
            PermissionRow(
                title = "Benachrichtigungszugriff",
                description = "Liest Benachrichtigungen für das optionale Benachrichtigungscenter. " +
                    "Dieser Sonderzugriff wird in Android aktiviert.",
                granted = notificationListenerGranted,
                actionLabel = if (notificationListenerGranted) "Aktiviert" else "Systemeinstellung öffnen",
                onAction = ::openNotificationListenerSettings
            )
            PermissionRow(
                title = "Dateien und Medien",
                description = "Unterlagen werden über den Android-Dateiauswahldialog importiert. " +
                    "Dafür ist kein pauschaler Speicherzugriff nötig.",
                granted = true,
                actionLabel = "Dateiauswahl öffnen",
                onAction = { filePicker.launch(arrayOf("*/*")) }
            )
            PermissionRow(
                title = "Internet",
                description = "Wird automatisch durch Android bereitgestellt und ermöglicht Gemini-KI " +
                    "sowie Online-Recherche. Es erscheint kein Erlaubnisdialog.",
                granted = true,
                actionLabel = "Automatisch verfügbar",
                onAction = {}
            )

            Spacer(Modifier.height(18.dp))
            Text(
                "🔴 Hinweis: Android fragt Kamera, Mikrofon und Mitteilungen jeweils separat ab. " +
                    "Der Benachrichtigungszugriff muss in den Systemeinstellungen ausdrücklich eingeschaltet werden. " +
                    "Du kannst fehlende Zugriffe später in den Android-App-Einstellungen nachholen.",
                color = PermissionPaper.copy(alpha = .78f), fontSize = 12.sp, lineHeight = 18.sp
            )
            Spacer(Modifier.height(24.dp))
            Button(
                onClick = {
                    prefs.edit().putBoolean("permission_assistant_completed_v1", true).apply()
                    setupFinished = true
                },
                modifier = Modifier.fillMaxWidth().height(54.dp),
                colors = ButtonDefaults.buttonColors(containerColor = PermissionCopper),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text("Einrichtung abschließen  →", color = PermissionNavy,
                    fontWeight = FontWeight.Bold, fontSize = 15.sp)
            }
            Spacer(Modifier.height(10.dp))
            Text(
                "Du kannst fortfahren, auch wenn du nicht alle Zugriffe erteilt hast.",
                color = PermissionPaper.copy(alpha = .55f), fontSize = 11.sp
            )
        }
    }
}

@Composable
private fun PermissionRow(
    title: String,
    description: String,
    granted: Boolean,
    actionLabel: String,
    onAction: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF142A3A)),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(Modifier.fillMaxWidth().padding(15.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(title, color = PermissionPaper, fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                Text(if (granted) "● Aktiv" else "○ Offen",
                    color = if (granted) PermissionGreen else PermissionCopper,
                    fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(5.dp))
            Text(description, color = PermissionPaper.copy(alpha = .68f),
                fontSize = 12.sp, lineHeight = 17.sp)
            Spacer(Modifier.height(9.dp))
            OutlinedButton(
                onClick = onAction,
                enabled = !granted || title == "Dateien und Medien",
                contentPadding = PaddingValues(horizontal = 13.dp, vertical = 5.dp),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = PermissionCopper)
            ) {
                Text(actionLabel, fontSize = 12.sp)
            }
        }
    }
}
