package com.example.schulordnerai.launcher

import android.content.Intent
import android.content.pm.PackageManager
import android.app.ActivityOptions
import android.graphics.Rect
import android.widget.Toast
import android.os.Bundle
import android.speech.tts.TextToSpeech
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Mail
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.ViewQuilt
import androidx.compose.material.icons.filled.Event
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.StarBorder
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.schulordnerai.R
import com.example.schulordnerai.ui.theme.SchulOrdnerAITheme
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataMapItem
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val Navy = Color(0xFF0A1424)
private val Navy2 = Color(0xFF101F35)
private val Panel = Color(0xFF142641)
private val Panel2 = Color(0xFF1A304E)
private val Blue = Color(0xFF55B8FF)
private val Cyan = Color(0xFF8AD8FF)
private val Muted = Color(0xFFA9B9CC)
private val White = Color(0xFFF4F8FC)

private data class LaunchApp(val title: String, val packageName: String)
private data class DesktopShortcut(val title: String, val symbol: String, val color: Color, val action: () -> Unit)

private data class TutorialStep(
    val id: String,
    val name: String,
    val role: String,
    val line: String,
    val pitch: Float,
    val rate: Float,
    val accentColor: Color
)

private val SKOOLZ_TUTORIAL_STEPS = listOf(
    TutorialStep(
        id = "host",
        name = "Skoolz KI",
        role = "Deine persönliche Einführung",
        line = "Willkommen bei Skoolz! Ich zeige dir gemeinsam mit unserem fünfköpfigen Team, wie du dein Tablet, deine Ordner und dein Lernen organisierst.",
        pitch = 1.02f,
        rate = 1.0f,
        accentColor = Color(0xFFA78BFA)
    ),
    TutorialStep(
        id = "blade",
        name = "Die Klinge",
        role = "Schulmodus & PIN-Schutz",
        line = "Yo. Ich bin Klinge! Ich erkläre dir den Schulmodus, die App-Freigaben und den 6-stelligen PIN-Schutz, damit du ohne Ablenkung lernst.",
        pitch = 0.78f,
        rate = 0.88f,
        accentColor = Color(0xFFCBD5E1)
    ),
    TutorialStep(
        id = "joint",
        name = "Der Joint",
        role = "CE-Ordner & Fächer",
        line = "Moin, ganz entspannt. In deinen CE-Ordnern und Fächern sammelst du Schulbuchseiten, Notizen und Arbeitsblätter. Alles übersichtlich geordnet!",
        pitch = 0.68f,
        rate = 0.76f,
        accentColor = Color(0xFFD6A56B)
    ),
    TutorialStep(
        id = "lighter",
        name = "Das Feuerzeug",
        role = "KI-Lernzentrum & Scanner",
        line = "Zack! Ich bin Feuerzeug. Mit dem Scanner erfasst du Buchseiten und Arbeitsblätter. Die KI hilft dir beim Zusammenfassen und Erklären!",
        pitch = 1.34f,
        rate = 1.18f,
        accentColor = Color(0xFF65E34F)
    ),
    TutorialStep(
        id = "bong",
        name = "Die Bong",
        role = "Kontrollzentrum & Smartwatch",
        line = "Tief durchatmen. Ich bin Bong! Im Kontrollzentrum steuerst du WLAN, Bluetooth, Lautstärke, Helligkeit und deine Smartwatch.",
        pitch = 0.90f,
        rate = 0.84f,
        accentColor = Color(0xFF38C8ED)
    ),
    TutorialStep(
        id = "ratte",
        name = "Ratte",
        role = "Smartwatch Sticker-Funktion",
        line = "Yo! Ich bin Ratte. Auf deiner Smartwatch kannst du Sticker von uns allen auswählen und deinen Lernfokus als Belohnung anzeigen!",
        pitch = 1.15f,
        rate = 1.10f,
        accentColor = Color(0xFFFF9E7D)
    ),
    TutorialStep(
        id = "done",
        name = "Das ganze Team",
        role = "Du bist startklar",
        line = "Das war unser Team! Wir bleiben im Kontrollzentrum erreichbar, falls du das Tutorial erneut starten möchtest. Viel Erfolg mit Skoolz!",
        pitch = 1.0f,
        rate = 1.0f,
        accentColor = Color(0xFFA78BFA)
    )
)

class SchulOrdnerLauncherActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(10, 20, 36)
        window.navigationBarColor = android.graphics.Color.rgb(10, 20, 36)
        setContent {
            SchulOrdnerAITheme {
                SchulOrdnerDesktop(
                    onOpenSchool = {
                        packageManager.getLaunchIntentForPackage("com.example.schulordnerai")?.let(::startActivity)
                    }
                )
            }
        }
    }
}

@Composable
private fun SchulOrdnerDesktop(onOpenSchool: () -> Unit) {
    val context = LocalContext.current
    val pm = context.packageManager
    val preferences = remember { context.getSharedPreferences("schulordner_desktop", android.content.Context.MODE_PRIVATE) }
    var apps by remember { mutableStateOf(emptyList<LaunchApp>()) }
    var page by remember { mutableStateOf("Start") }
    var query by remember { mutableStateOf("") }
    var clock by remember { mutableStateOf("") }
    var dateLabel by remember { mutableStateOf("") }
    var showQuickPanel by remember { mutableStateOf(false) }
    var showIntro by remember { mutableStateOf(!preferences.getBoolean("bone_intro_seen", false)) }
    var schoolMode by remember { mutableStateOf(preferences.getBoolean("school_mode_enabled", false)) }
    var allowedPackages by remember { mutableStateOf(preferences.getStringSet("school_allowed_packages", emptySet())?.toSet() ?: emptySet()) }

    var showPinDialog by remember { mutableStateOf(false) }
    var pinInput by remember { mutableStateOf("") }

    val savedPin = remember { preferences.getString("schulmodus_pin", "123456") ?: "123456" }

    fun setSchoolMode(enabled: Boolean) {
        if (!enabled && schoolMode) {
            // Turning off requires PIN
            showPinDialog = true
            return
        }
        schoolMode = enabled
        preferences.edit().putBoolean("school_mode_enabled", enabled).apply()
        runCatching {
            val request = PutDataMapRequest.create("/school_mode_state").apply {
                dataMap.putBoolean("enabled", enabled)
                dataMap.putLong("updated_at", System.currentTimeMillis())
            }.asPutDataRequest().setUrgent()
            Wearable.getDataClient(context).putDataItem(request)
        }
        page = "Start"
        Toast.makeText(context, if (enabled) "Schulmodus aktiviert" else "Normalmodus aktiviert", Toast.LENGTH_SHORT).show()
    }

    fun toggleAllowed(packageName: String) {
        allowedPackages = if (packageName in allowedPackages) allowedPackages - packageName else allowedPackages + packageName
        preferences.edit().putStringSet("school_allowed_packages", allowedPackages.toSet()).apply()
    }

    fun openAppPermissions(packageName: String) {
        val intent = Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:$packageName"))
        runCatching { context.startActivity(intent) }.onFailure { Toast.makeText(context, "App-Einstellungen konnten nicht geöffnet werden.", Toast.LENGTH_SHORT).show() }
    }

    DisposableEffect(Unit) {
        val client = Wearable.getDataClient(context)
        val listener = DataClient.OnDataChangedListener { events ->
            events.forEach { event ->
                if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == "/school_mode_state") {
                    val enabled = DataMapItem.fromDataItem(event.dataItem).dataMap.getBoolean("enabled", false)
                    schoolMode = enabled
                    preferences.edit().putBoolean("school_mode_enabled", enabled).apply()
                }
            }
        }
        client.addListener(listener)
        onDispose { client.removeListener(listener) }
    }

    var favorites by remember { mutableStateOf(preferences.getStringSet("favorite_apps", emptySet())?.toSet() ?: emptySet()) }
    fun toggleFavorite(packageName: String) {
        favorites = if (packageName in favorites) favorites - packageName else favorites + packageName
        preferences.edit().putStringSet("favorite_apps", favorites.toSet()).apply()
    }

    LaunchedEffect(Unit) {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        apps = pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
            .map { LaunchApp(it.loadLabel(pm).toString(), it.activityInfo.packageName) }
            .distinctBy { it.packageName }
            .filter { it.packageName != context.packageName }
            .sortedBy { it.title.lowercase(Locale.getDefault()) }
        while (true) {
            val now = Date()
            clock = SimpleDateFormat("HH:mm", Locale.GERMANY).format(now)
            dateLabel = SimpleDateFormat("EEEE, d. MMMM", Locale.GERMANY).format(now)
            delay(15_000)
        }
    }

    fun launchPackage(packageName: String, displayName: String = "App") {
        val launchIntent = pm.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
            runCatching { context.startActivity(launchIntent) }
                .onFailure { Toast.makeText(context, "$displayName konnte nicht gestartet werden.", Toast.LENGTH_SHORT).show() }
        } else {
            Toast.makeText(context, "$displayName ist auf diesem Gerät nicht installiert.", Toast.LENGTH_SHORT).show()
        }
    }

    fun launchSettings() { context.startActivity(Intent(android.provider.Settings.ACTION_SETTINGS)) }
    fun launchBrowser() { context.startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://www.google.com"))) }
    fun launchFiles() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE)
        runCatching { context.startActivity(Intent.createChooser(intent, "Datei auswählen")) }
            .onFailure { Toast.makeText(context, "Dateiauswahl konnte nicht geöffnet werden.", Toast.LENGTH_SHORT).show() }
    }
    fun launchCalendar() {
        val intent = Intent(Intent.ACTION_VIEW).setData(android.provider.CalendarContract.CONTENT_URI)
        runCatching { context.startActivity(intent) }
            .onFailure { Toast.makeText(context, "Keine Kalender-App gefunden.", Toast.LENGTH_SHORT).show() }
    }
    fun openNotificationSettings() {
        runCatching { context.startActivity(Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")) }
            .onFailure { context.startActivity(Intent(android.provider.Settings.ACTION_SETTINGS)) }
    }
    fun launchFloating(packageName: String, title: String) {
        val intent = pm.getLaunchIntentForPackage(packageName)
        if (intent == null) {
            Toast.makeText(context, "$title ist nicht installiert.", Toast.LENGTH_SHORT).show()
            return
        }
        val metrics = context.resources.displayMetrics
        val width = (metrics.widthPixels * .62f).toInt().coerceAtLeast(600)
        val height = (metrics.heightPixels * .68f).toInt().coerceAtLeast(500)
        val left = ((metrics.widthPixels - width) / 2).coerceAtLeast(0)
        val top = ((metrics.heightPixels - height) / 3).coerceAtLeast(0)
        val options = ActivityOptions.makeBasic().setLaunchBounds(Rect(left, top, left + width, top + height))
        runCatching { context.startActivity(intent, options.toBundle()) }
            .onFailure { Toast.makeText(context, "Fensterstart nicht unterstützt. Starte die App normal.", Toast.LENGTH_LONG).show(); launchPackage(packageName, title) }
    }

    val visibleApps = if (schoolMode) apps.filter { it.packageName in allowedPackages } else apps
    val filteredApps = visibleApps.filter { it.title.contains(query, true) || it.packageName.contains(query, true) }

    Surface(Modifier.fillMaxSize(), color = Navy) {
        Row(Modifier.fillMaxSize()) {
            // Desktop navigation rail
            Column(
                Modifier.width(78.dp).fillMaxHeight().background(Navy2).padding(vertical = 18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Box(Modifier.size(42.dp).background(Blue, RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) {
                    Text("S", color = Navy, fontSize = 23.sp, fontWeight = FontWeight.Black)
                }
                Spacer(Modifier.height(8.dp))
                RailButton(Icons.Default.Home, "Start", page == "Start") { page = "Start" }
                RailButton(Icons.Default.Apps, "Apps", page == "Apps") { page = "Apps" }
                RailButton(Icons.Default.Star, "Favoriten", page == "Favoriten") { page = "Favoriten" }
                RailButton(Icons.Default.School, "Schule", false, onOpenSchool)
                RailButton(Icons.Default.Lock, "Freigaben", page == "Freigaben") { page = "Freigaben" }
                RailButton(Icons.Default.Description, "Dateien", false, ::launchFiles)
                RailButton(Icons.Default.CalendarMonth, "Planung", false) { page = "Planung" }
                Spacer(Modifier.weight(1f))
                RailButton(Icons.Default.Settings, "System", false, ::launchSettings)
            }

            Column(Modifier.fillMaxSize().padding(horizontal = 24.dp, vertical = 18.dp)) {
                // Top status bar
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text("SCHULORDNER OS", color = Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 2.sp)
                        Text(if (page == "Apps") "App-Bibliothek" else if (page == "Favoriten") "Deine angehefteten Apps" else if (page == "Planung") "Deine Organisation" else if (page == "Dateien") "Dokumente und Lernmaterial" else if (page == "Meldungen") "Systemmeldungen und Benachrichtigungen" else if (page == "Fenster") "Multitasking und App-Fenster" else if (page == "Freigaben") "Schulmodus und einzelne App-Berechtigungen" else "Dein digitaler Arbeitsplatz", color = Muted, fontSize = 12.sp)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Text(if (schoolMode) "SCHULMODUS AKTIV" else "ANDROID DESKTOP", color = if (schoolMode) Color(0xFF9ED7B4) else Muted, fontSize = 10.sp, letterSpacing = .7.sp)
                        Text(clock, color = White, fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
                        Box(Modifier.size(38.dp).background(Panel, CircleShape).clickable { showQuickPanel = !showQuickPanel }, contentAlignment = Alignment.Center) {
                            Icon(Icons.Default.Wifi, null, tint = Cyan)
                        }
                    }
                }

                Spacer(Modifier.height(22.dp))
                if (page == "Freigaben") {
                    Text("SCHULMODUS & APP-FREIGABEN", color = White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(8.dp))
                    Text("Lege für jede installierte App einzeln fest, ob sie im Schulmodus sichtbar ist. Das Beenden des Schulmodus ist durch eine 6-stellige PIN geschützt.", color = Muted, fontSize = 12.sp)
                    Spacer(Modifier.height(14.dp))
                    Card(colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(18.dp)) {
                        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                            Column(Modifier.weight(1f)) {
                                Text(if (schoolMode) "Schulmodus ist aktiv" else "Schulmodus ist aus", color = White, fontWeight = FontWeight.Bold)
                                Text(if (schoolMode) "Nur freigegebene Apps erscheinen in der App-Bibliothek. PIN erforderlich zum Beenden." else "Alle installierten Apps sind sichtbar.", color = Muted, fontSize = 11.sp)
                            }
                            Switch(checked = schoolMode, onCheckedChange = ::setSchoolMode)
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Text("EINZELNE APP-FREIGABEN  ·  ${allowedPackages.size}", color = Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                    Spacer(Modifier.height(8.dp))
                    LazyVerticalGrid(columns = GridCells.Adaptive(240.dp), modifier = Modifier.weight(1f), contentPadding = PaddingValues(bottom = 16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        items(apps, key = { "permission_${it.packageName}" }) { app ->
                            Card(colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(14.dp)) {
                                Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Column(Modifier.weight(1f)) {
                                            Text(app.title, color = White, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            Text(app.packageName, color = Muted, fontSize = 9.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        }
                                        Checkbox(checked = app.packageName in allowedPackages, onCheckedChange = { toggleAllowed(app.packageName) })
                                    }
                                    OutlinedButton(onClick = { openAppPermissions(app.packageName) }, modifier = Modifier.fillMaxWidth(), contentPadding = PaddingValues(vertical = 5.dp)) {
                                        Icon(Icons.Default.Security, null, modifier = Modifier.size(15.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("Android-Berechtigungen", fontSize = 10.sp)
                                    }
                                }
                            }
                        }
                    }
                    Text("🔒 Schulmodus-PIN geschützt. Standard-PIN: 123456.", color = Cyan, fontSize = 10.sp)
                } else if (page == "Favoriten") {
                    val favoriteApps = visibleApps.filter { it.packageName in favorites }
                    Text("ANGEHEFTETE ANWENDUNGEN  ·  ${favoriteApps.size}", color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
                    Spacer(Modifier.height(12.dp))
                    if (favoriteApps.isEmpty()) {
                        Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(Icons.Default.StarBorder, null, tint = Blue, modifier = Modifier.size(36.dp))
                                Spacer(Modifier.height(8.dp))
                                Text("Noch keine Favoriten", color = White, fontWeight = FontWeight.SemiBold)
                                Text("Heft Apps in der App-Bibliothek mit dem Stern an.", color = Muted, fontSize = 12.sp)
                                TextButton(onClick = { page = "Apps" }) { Text("Zur App-Bibliothek", color = Blue) }
                            }
                        }
                    } else LazyVerticalGrid(
                        columns = GridCells.Adaptive(132.dp), modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(bottom = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(favoriteApps, key = { it.packageName }) { app ->
                            AppCard(app.title, true, { launchPackage(app.packageName, app.title) }, { toggleFavorite(app.packageName) })
                        }
                    }
                } else if (page == "Apps") {
                    SearchBox(query, { query = it }, "Apps und Programme suchen …")
                    Spacer(Modifier.height(14.dp))
                    Text("ALLE ANWENDUNGEN  ·  ${filteredApps.size}", color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
                    Spacer(Modifier.height(12.dp))
                    if (filteredApps.isEmpty()) {
                        Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                            Text(if (apps.isEmpty()) "Keine startbaren Apps gefunden." else "Keine passende App gefunden.", color = Muted, fontSize = 13.sp)
                        }
                    } else LazyVerticalGrid(
                        columns = GridCells.Adaptive(132.dp), modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(bottom = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(filteredApps, key = { it.packageName }) { app ->
                            AppCard(app.title, app.packageName in favorites, { launchPackage(app.packageName, app.title) }, { toggleFavorite(app.packageName) })
                        }
                    }
                } else if (page == "Dateien") {
                    LauncherFileManager()
                } else if (page == "Meldungen") {
                    LauncherNotificationCenter(::openNotificationSettings)
                } else if (page == "Fenster") {
                    Text("MULTITASKING", color = White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(8.dp))
                    Text("Versucht unterstützte Android-Apps in einem Desktop-Fenster zu öffnen. Ob freie Fenster funktionieren, hängt von Android-Version und Tablet-Hersteller ab.", color = Muted, fontSize = 12.sp)
                    Spacer(Modifier.height(16.dp))
                    val windowApps = visibleApps.take(18)
                    if (windowApps.isEmpty()) Text("Keine startbaren Apps gefunden.", color = Muted)
                    else LazyVerticalGrid(columns = GridCells.Adaptive(150.dp), modifier = Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(windowApps, key = { "window_${it.packageName}" }) { app ->
                            FeatureCard(app.title, "Im Fenster öffnen", Icons.Default.OpenInNew, { launchFloating(app.packageName, app.title) })
                        }
                    }
                } else if (page == "Planung") {
                    Text("PLANUNG", color = White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(12.dp))
                    FeatureCard("Schulplaner", "Öffne deinen Stunden- und Aufgabenplan in SchulOrdner AI.", Icons.Default.CalendarMonth, onOpenSchool)
                    Spacer(Modifier.height(12.dp))
                    FeatureCard("Dateien & Unterlagen", "Öffne PDFs, Scans und Lernmaterial auf deinem Tablet.", Icons.Default.Folder, { page = "Dateien" })
                    Spacer(Modifier.height(12.dp))
                    FeatureCard("Kalender", "Den installierten Android-Kalender öffnen.", Icons.Default.Event, ::launchCalendar)
                    Spacer(Modifier.weight(1f))
                } else {
                    // Welcome panel
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                        Card(Modifier.weight(1.7f).height(190.dp).clickable(onClick = onOpenSchool), shape = RoundedCornerShape(24.dp), colors = CardDefaults.cardColors(containerColor = Panel)) {
                            Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.SpaceBetween) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Box(Modifier.size(38.dp).background(Blue.copy(alpha = .16f), RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                                        Icon(Icons.Default.School, null, tint = Cyan)
                                    }
                                    Spacer(Modifier.width(10.dp))
                                    Text("DEIN LERNPLATZ", color = Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.4.sp)
                                }
                                Column {
                                    Text("SchulOrdner AI", color = White, fontSize = 29.sp, fontWeight = FontWeight.Bold)
                                    Text("Pflegefachassistenz  ·  Pflegias-Bibliothek", color = Muted, fontSize = 13.sp)
                                }
                                Text("Lernen starten  →", color = Blue, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        Card(Modifier.weight(1f).height(190.dp), shape = RoundedCornerShape(24.dp), colors = CardDefaults.cardColors(containerColor = Navy2)) {
                            Column(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.SpaceBetween) {
                                Text("DEIN TAG", color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
                                Column {
                                    Text(clock, color = White, fontSize = 36.sp, fontWeight = FontWeight.Light)
                                    Text(dateLabel, color = Muted, fontSize = 12.sp)
                                }
                                Text("BONE_31  ·  PERSONAL DESKTOP", color = Cyan, fontSize = 9.sp, fontWeight = FontWeight.Bold, letterSpacing = .7.sp)
                            }
                        }
                    }
                    Spacer(Modifier.height(24.dp))
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("SCHNELLZUGRIFF", color = White, fontSize = 14.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        TextButton(onClick = { page = "Apps" }) { Text("Alle Apps  →", color = Blue) }
                    }
                    val shortcuts = listOf(
                        DesktopShortcut("Schule", "S", Blue, onOpenSchool),
                        DesktopShortcut("Browser", "W", Color(0xFF70C6E8), ::launchBrowser),
                        DesktopShortcut("Gmail", "@", Color(0xFFFF8D87), { launchPackage("com.google.android.gm", "Gmail") }),
                        DesktopShortcut("Dateien", "F", Color(0xFF9BB9FF), { page = "Dateien" }),
                        DesktopShortcut("Kalender", "K", Color(0xFF9ED7B4), ::launchCalendar),
                        DesktopShortcut("Meldungen", "!", Color(0xFFFFC078), { page = "Meldungen" }),
                        DesktopShortcut("Einstellungen", "⚙", Color(0xFFB8C6D8), ::launchSettings),
                        DesktopShortcut("Apps", "+", Cyan, { page = "Apps" })
                    )
                    val shownShortcuts = if (schoolMode) shortcuts.filter { it.title in setOf("Schule", "Dateien", "Kalender", "Apps") } else shortcuts
                    LazyVerticalGrid(columns = GridCells.Adaptive(145.dp), modifier = Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 10.dp)) {
                        items(shownShortcuts) { item -> ShortcutCard(item) }
                    }
                }

                // Bottom taskbar / dock
                Row(Modifier.fillMaxWidth().background(Navy2, RoundedCornerShape(18.dp)).padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(Modifier.size(28.dp).background(Blue, RoundedCornerShape(9.dp)), contentAlignment = Alignment.Center) { Text("S", color = Navy, fontWeight = FontWeight.Black) }
                        Text("SchulOrdner OS", color = White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Text("Clean Blue  ·  Android Tablet", color = Muted, fontSize = 10.sp)
                    Text("BONE_31", color = Cyan, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
        AnimatedVisibility(showQuickPanel, enter = fadeIn(), exit = fadeOut()) {
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = .38f)).clickable { showQuickPanel = false }, contentAlignment = Alignment.TopEnd) {
                Card(Modifier.padding(18.dp).width(260.dp).clickable(enabled = false) {}, colors = CardDefaults.cardColors(containerColor = Panel2), shape = RoundedCornerShape(22.dp)) {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("SCHNELLEINSTELLUNGEN", color = Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        Text("System & Verbindungen", color = White, fontSize = 17.sp, fontWeight = FontWeight.Bold)
                        QuickAction("Skoolz Tutorial erneut starten", "Einführung mit dem 3D-Team abspielen") { showQuickPanel = false; showIntro = true }
                        QuickAction("Android-Einstellungen", "Systemoptionen öffnen") { showQuickPanel = false; launchSettings() }
                        QuickAction("Alle Apps", "Installierte Anwendungen") { showQuickPanel = false; page = "Apps" }
                        QuickAction("SchulOrdner", "Zur Lern-App wechseln") { showQuickPanel = false; onOpenSchool() }
                        QuickAction(if (schoolMode) "Schulmodus ausschalten (PIN)" else "Schulmodus einschalten", "App-Sichtbarkeit umschalten") { showQuickPanel = false; setSchoolMode(!schoolMode) }
                        QuickAction("App-Freigaben", "Apps einzeln erlauben und Berechtigungen prüfen") { showQuickPanel = false; page = "Freigaben" }
                    }
                }
            }
        }

        if (showPinDialog) {
            AlertDialog(
                onDismissRequest = {
                    showPinDialog = false
                    pinInput = ""
                },
                title = { Text("Schulmodus beenden", color = White) },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Gib die 6-stellige PIN ein, um den Schulmodus zu deaktivieren.", color = Muted, fontSize = 13.sp)
                        OutlinedTextField(
                            value = pinInput,
                            onValueChange = { if (it.length <= 6) pinInput = it },
                            label = { Text("6-stellige PIN") },
                            singleLine = true,
                            visualTransformation = PasswordVisualTransformation(),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                },
                confirmButton = {
                    Button(
                        onClick = {
                            if (pinInput == savedPin) {
                                schoolMode = false
                                preferences.edit().putBoolean("school_mode_enabled", false).apply()
                                runCatching {
                                    val request = PutDataMapRequest.create("/school_mode_state").apply {
                                        dataMap.putBoolean("enabled", false)
                                        dataMap.putLong("updated_at", System.currentTimeMillis())
                                    }.asPutDataRequest().setUrgent()
                                    Wearable.getDataClient(context).putDataItem(request)
                                }
                                Toast.makeText(context, "Schulmodus deaktiviert", Toast.LENGTH_SHORT).show()
                                showPinDialog = false
                                pinInput = ""
                            } else {
                                Toast.makeText(context, "Falsche PIN!", Toast.LENGTH_SHORT).show()
                            }
                        }
                    ) {
                        Text("Freischalten")
                    }
                },
                dismissButton = {
                    TextButton(
                        onClick = {
                            showPinDialog = false
                            pinInput = ""
                        }
                    ) {
                        Text("Abbrechen", color = Muted)
                    }
                },
                containerColor = Panel2
            )
        }

        AnimatedVisibility(showIntro, enter = fadeIn(), exit = fadeOut()) {
            SkoolzTutorialOverlay {
                preferences.edit().putBoolean("bone_intro_seen", true).apply()
                showIntro = false
            }
        }
    }
}

@Composable
private fun SkoolzTutorialOverlay(onContinue: () -> Unit) {
    val context = LocalContext.current
    var showSoundQuestion by remember { mutableStateOf(true) }
    var stepIndex by remember { mutableIntStateOf(0) }
    var soundOn by remember { mutableStateOf(true) }
    var speaking by remember { mutableStateOf(false) }
    var ttsInitialized by remember { mutableStateOf(false) }
    var tts by remember { mutableStateOf<TextToSpeech?>(null) }

    val currentStep = SKOOLZ_TUTORIAL_STEPS[stepIndex]
    val isLast = stepIndex == SKOOLZ_TUTORIAL_STEPS.lastIndex
    val progress = (stepIndex + 1).toFloat() / SKOOLZ_TUTORIAL_STEPS.size.toFloat()

    fun speakCurrentLine(step: TutorialStep) {
        val t = tts
        if (soundOn && t != null && ttsInitialized && !showSoundQuestion) {
            runCatching {
                t.stop()
                t.setPitch(step.pitch)
                t.setSpeechRate(step.rate)
                t.speak(step.line, TextToSpeech.QUEUE_FLUSH, null, "step_${step.id}")
                speaking = true
            }
        }
    }

    fun stopSpeech() {
        runCatching { tts?.stop() }
        speaking = false
    }

    DisposableEffect(context) {
        var speechEngine: TextToSpeech? = null
        speechEngine = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                val result = speechEngine?.setLanguage(Locale.GERMANY)
                if (result != TextToSpeech.LANG_MISSING_DATA && result != TextToSpeech.LANG_NOT_SUPPORTED) {
                    ttsInitialized = true
                }
            }
        }
        tts = speechEngine
        onDispose {
            runCatching {
                speechEngine.stop()
                speechEngine.shutdown()
            }
        }
    }

    LaunchedEffect(stepIndex, soundOn, ttsInitialized, showSoundQuestion) {
        if (soundOn && ttsInitialized && !showSoundQuestion) {
            speakCurrentLine(currentStep)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF070910)),
        contentAlignment = Alignment.Center
    ) {
        // Background radial glow effect
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.radialGradient(
                        colors = listOf(Color(0x555344A0), Color.Transparent),
                        radius = 1200f
                    )
                )
        )

        Card(
            modifier = Modifier
                .padding(24.dp)
                .fillMaxWidth()
                .fillMaxHeight(0.92f),
            shape = RoundedCornerShape(30.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF101522).copy(alpha = 0.95f))
        ) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(20.dp),
                horizontalArrangement = Arrangement.spacedBy(20.dp)
            ) {
                // Left 3D Team Graphic Panel
                Card(
                    modifier = Modifier
                        .weight(1.2f)
                        .fillMaxHeight(),
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.Black.copy(alpha = 0.3f))
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(16.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.skoolz_tutorial_team_3d),
                            contentDescription = "Skoolz 3D Character Team",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier.fillMaxSize()
                        )
                        Surface(
                            modifier = Modifier
                                .align(Alignment.BottomStart)
                                .padding(8.dp),
                            shape = RoundedCornerShape(12.dp),
                            color = Color.Black.copy(alpha = 0.5f)
                        ) {
                            Text(
                                "SKOOLZ · TUTORIAL-TEAM",
                                color = Color.White.copy(alpha = 0.7f),
                                fontSize = 11.sp,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                    }
                }

                // Right Content & Navigation Panel
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        // Top bar
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                "DEIN ERSTER START",
                                color = Color.White.copy(alpha = 0.45f),
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 2.sp
                            )
                            TextButton(
                                onClick = {
                                    stopSpeech()
                                    onContinue()
                                }
                            ) {
                                Text("Überspringen", color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp)
                            }
                        }

                        if (showSoundQuestion) {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(20.dp),
                                colors = CardDefaults.cardColors(containerColor = Color(0xFF1A2338))
                            ) {
                                Column(
                                    modifier = Modifier.padding(20.dp),
                                    verticalArrangement = Arrangement.spacedBy(14.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text(
                                        "Willst du das Tutorial laut erklärt bekommen?",
                                        color = Color.White,
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.Bold,
                                        textAlign = TextAlign.Center
                                    )
                                    Text(
                                        "Unsere Charaktere erklären dir Skoolz mit ihren Stimmen. Du kannst den Ton jederzeit umstellen.",
                                        color = Color.White.copy(alpha = 0.7f),
                                        fontSize = 13.sp,
                                        textAlign = TextAlign.Center
                                    )
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Button(
                                            onClick = {
                                                soundOn = true
                                                showSoundQuestion = false
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFA78BFA)),
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            Text("JA (Mit Stimme)", color = Color(0xFF080B12), fontWeight = FontWeight.Bold)
                                        }
                                        OutlinedButton(
                                            onClick = {
                                                soundOn = false
                                                showSoundQuestion = false
                                            },
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            Text("NEIN (Stumm lesen)", color = Color.White)
                                        }
                                    }
                                }
                            }
                        } else {
                            // Progress Bar
                            LinearProgressIndicator(
                                progress = { progress },
                                modifier = Modifier.fillMaxWidth().height(6.dp),
                                color = currentStep.accentColor,
                                trackColor = Color.White.copy(alpha = 0.1f)
                            )

                            // Step badge
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .background(currentStep.accentColor, CircleShape)
                                )
                                Text(
                                    "ABSCHNITT ${stepIndex + 1} VON ${SKOOLZ_TUTORIAL_STEPS.size}",
                                    color = currentStep.accentColor,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 1.5.sp
                                )
                            }

                            // Character Name & Role
                            Column {
                                Text(
                                    currentStep.name,
                                    color = Color.White,
                                    fontSize = 30.sp,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    currentStep.role,
                                    color = Color.White.copy(alpha = 0.5f),
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            }

                            // Speech Quote Bubble
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(20.dp),
                                colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.05f))
                            ) {
                                Text(
                                    "„${currentStep.line}“",
                                    color = Color.White.copy(alpha = 0.9f),
                                    fontSize = 15.sp,
                                    lineHeight = 24.sp,
                                    modifier = Modifier.padding(18.dp)
                                )
                            }
                        }
                    }

                    if (!showSoundQuestion) {
                        // Bottom Action Controls
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                OutlinedButton(
                                    onClick = {
                                        if (soundOn) stopSpeech()
                                        soundOn = !soundOn
                                    },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(if (soundOn) "Ton an" else "Ton aus", fontSize = 12.sp)
                                }

                                OutlinedButton(
                                    onClick = {
                                        speakCurrentLine(currentStep)
                                    },
                                    enabled = soundOn,
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("Nochmal anhören", fontSize = 12.sp)
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                if (stepIndex > 0) {
                                    OutlinedButton(
                                        onClick = {
                                            stopSpeech()
                                            stepIndex--
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("← Zurück", fontSize = 13.sp)
                                    }
                                }

                                Button(
                                    onClick = {
                                        stopSpeech()
                                        if (isLast) {
                                            onContinue()
                                        } else {
                                            stepIndex++
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = currentStep.accentColor),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(
                                        if (isLast) "Skoolz starten →" else "Weiter →",
                                        color = Color(0xFF080B12),
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp
                                    )
                                }
                            }

                            Text(
                                "Die Sprachausgabe nutzt die deutsche Geräte-Sprachausgabe (TTS). Eigene KI-Stimmen können später angebunden werden.",
                                color = Color.White.copy(alpha = 0.35f),
                                fontSize = 10.sp,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RailButton(icon: ImageVector, label: String, selected: Boolean, onClick: () -> Unit) {
    Column(Modifier.width(62.dp).background(if (selected) Blue.copy(alpha = .15f) else Color.Transparent, RoundedCornerShape(14.dp)).clickable(onClick = onClick).padding(vertical = 9.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(icon, contentDescription = label, tint = if (selected) Cyan else Muted, modifier = Modifier.size(21.dp))
        Spacer(Modifier.height(4.dp))
        Text(label, color = if (selected) White else Muted, fontSize = 9.sp, maxLines = 1)
    }
}

@Composable
private fun SearchBox(value: String, onValueChange: (String) -> Unit, hint: String) {
    Row(Modifier.fillMaxWidth().background(Panel, RoundedCornerShape(14.dp)).padding(horizontal = 14.dp, vertical = 13.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(Icons.Default.Search, null, tint = Muted)
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f)) {
            if (value.isEmpty()) Text(hint, color = Muted, fontSize = 13.sp)
            BasicTextField(value, onValueChange, singleLine = true, textStyle = androidx.compose.ui.text.TextStyle(color = White, fontSize = 13.sp), modifier = Modifier.fillMaxWidth())
        }
        if (value.isNotEmpty()) Text("×", color = Muted, modifier = Modifier.clickable { onValueChange("") })
    }
}

@Composable
private fun AppCard(title: String, favorite: Boolean, onClick: () -> Unit, onFavorite: () -> Unit) {
    Card(Modifier.fillMaxWidth().height(112.dp), colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(17.dp)) {
        Box(Modifier.fillMaxSize()) {
            Column(Modifier.fillMaxSize().clickable(onClick = onClick).padding(12.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
                Box(Modifier.size(36.dp).background(Blue.copy(alpha = .16f), RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                    Text(title.take(1).uppercase(), color = Cyan, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(7.dp))
                Text(title, color = White, fontSize = 11.sp, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            IconButton(onClick = onFavorite, modifier = Modifier.align(Alignment.TopEnd).size(34.dp)) {
                Icon(if (favorite) Icons.Default.Star else Icons.Default.StarBorder, contentDescription = if (favorite) "Aus Favoriten entfernen" else "Zu Favoriten hinzufügen", tint = if (favorite) Cyan else Muted, modifier = Modifier.size(17.dp))
            }
        }
    }
}

@Composable
private fun ShortcutCard(item: DesktopShortcut) {
    Card(Modifier.height(104.dp).clickable(onClick = item.action), colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(18.dp)) {
        Row(Modifier.fillMaxSize().padding(15.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(42.dp).background(item.color.copy(alpha = .15f), RoundedCornerShape(13.dp)), contentAlignment = Alignment.Center) {
                Text(item.symbol, color = item.color, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.width(12.dp))
            Text(item.title, color = White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun FeatureCard(title: String, description: String, icon: ImageVector, onClick: () -> Unit) {
    Card(Modifier.fillMaxWidth().clickable(onClick = onClick), colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(18.dp)) {
        Row(Modifier.padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = Cyan, modifier = Modifier.size(30.dp))
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(title, color = White, fontWeight = FontWeight.Bold)
                Text(description, color = Muted, fontSize = 12.sp)
            }
            Text("→", color = Blue, fontSize = 22.sp)
        }
    }
}

@Composable
private fun QuickAction(title: String, subtitle: String, onClick: () -> Unit) {
    Column(Modifier.fillMaxWidth().background(Navy2, RoundedCornerShape(12.dp)).clickable(onClick = onClick).padding(12.dp)) {
        Text(title, color = White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        Text(subtitle, color = Muted, fontSize = 10.sp)
    }
}
