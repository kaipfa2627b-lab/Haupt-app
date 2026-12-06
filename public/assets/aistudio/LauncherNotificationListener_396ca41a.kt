package com.example.schulordnerai.launcher

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.items

/** Stores only the most recent notification previews after the user enables Android's listener access. */
class LauncherNotificationListener : NotificationListenerService() {
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        val extras = sbn.notification.extras
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val text = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString().orEmpty()
        if (title.isBlank() && text.isBlank()) return
        val prefs = getSharedPreferences(PREFS, MODE_PRIVATE)
        val old = runCatching { JSONArray(prefs.getString(KEY_ITEMS, "[]") ?: "[]") }.getOrElse { JSONArray() }
        val next = JSONArray()
        next.put(JSONObject().put("title", title).put("text", text)
            .put("package", sbn.packageName).put("time", sbn.postTime))
        for (i in 0 until old.length()) {
            val item = old.optJSONObject(i) ?: continue
            if (item.optString("package") == sbn.packageName && item.optString("title") == title && item.optString("text") == text) continue
            if (next.length() < 49) next.put(item)
        }
        prefs.edit().putString(KEY_ITEMS, next.toString()).apply()
    }

    companion object {
        const val PREFS = "schulordner_notification_center"
        const val KEY_ITEMS = "recent_notifications"
    }
}

@androidx.compose.runtime.Composable
fun LauncherNotificationCenter(onOpenAccessSettings: () -> Unit) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val refresh = androidx.compose.runtime.remember { androidx.compose.runtime.mutableIntStateOf(0) }
    val notifications = androidx.compose.runtime.remember(refresh.intValue) {
        val raw = context.getSharedPreferences(LauncherNotificationListener.PREFS, android.content.Context.MODE_PRIVATE)
            .getString(LauncherNotificationListener.KEY_ITEMS, "[]") ?: "[]"
        runCatching {
            val json = JSONArray(raw)
            (0 until json.length()).mapNotNull { json.optJSONObject(it) }
                .map { it.optString("title") to (it.optString("text") to it.optString("package")) }
        }.getOrDefault(emptyList())
    }
    androidx.compose.foundation.layout.Column(
        androidx.compose.ui.Modifier.fillMaxSize(),
        verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(10.dp)
    ) {
        androidx.compose.material3.Text("BENACHRICHTIGUNGEN", style = androidx.compose.material3.MaterialTheme.typography.titleLarge, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
        androidx.compose.material3.Text("Letzte Meldungen deiner Apps. Der Zugriff ist freiwillig und kann jederzeit in Android widerrufen werden.", style = androidx.compose.material3.MaterialTheme.typography.bodySmall)
        androidx.compose.foundation.layout.Row(horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
            androidx.compose.material3.Button(onClick = onOpenAccessSettings) { androidx.compose.material3.Text("Zugriff verwalten") }
            androidx.compose.material3.OutlinedButton(onClick = { refresh.intValue++ }) { androidx.compose.material3.Text("Aktualisieren") }
        }
        if (notifications.isEmpty()) {
            androidx.compose.material3.Text("Noch keine Meldungen gespeichert. Aktiviere den Benachrichtigungszugriff in Android und warte auf neue Mitteilungen.")
        } else {
            androidx.compose.foundation.lazy.LazyColumn(verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                items(notifications) { notification ->
                    val (title, details) = notification
                    androidx.compose.material3.Card {
                        androidx.compose.material3.ListItem(
                            headlineContent = { androidx.compose.material3.Text(title.ifBlank { details.second }) },
                            supportingContent = { androidx.compose.material3.Text(details.first, maxLines = 4) },
                            overlineContent = { androidx.compose.material3.Text(details.second, style = androidx.compose.material3.MaterialTheme.typography.labelSmall) }
                        )
                    }
                }
            }
        }
        androidx.compose.material3.Text("🔴 Datenschutz: SchulOrdner speichert lokal bis zu 50 Benachrichtigungsvorschauen. Inhalte können private Informationen enthalten. Lösche sie über Android-App-Daten, wenn du sie entfernen möchtest.", style = androidx.compose.material3.MaterialTheme.typography.bodySmall, color = androidx.compose.material3.MaterialTheme.colorScheme.error)
    }
}
