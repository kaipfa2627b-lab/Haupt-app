package com.example.schulordnerai.wear

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material.*
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import org.json.JSONArray
import org.json.JSONObject

data class WatchCard(
    val id: String,
    val subject: String,
    val front: String,
    val back: String
)

private object WatchCardStore {
    private const val PREFS = "SchulOrdnerWatchCards"
    private const val KEY = "cards_local"

    fun loadLocal(context: Context): List<WatchCard> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY, "[]") ?: "[]"
        return runCatching {
            val array = JSONArray(raw)
            (0 until array.length()).map { i ->
                val obj = array.getJSONObject(i)
                WatchCard(
                    id = obj.optString("id"),
                    subject = obj.optString("subject"),
                    front = obj.optString("front"),
                    back = obj.optString("back")
                )
            }
        }.getOrDefault(emptyList())
    }

    fun saveLocal(context: Context, cards: List<WatchCard>) {
        val array = JSONArray()
        cards.forEach { card ->
            array.put(JSONObject().apply {
                put("id", card.id)
                put("subject", card.subject)
                put("front", card.front)
                put("back", card.back)
            })
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY, array.toString()).apply()
    }
}

class WatchMainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            WatchAppScreen()
        }
    }
}

@Composable
private fun WatchAppScreen() {
    val context = androidx.compose.ui.platform.LocalContext.current
    val auth = remember { FirebaseAuth.getInstance() }
    val user = auth.currentUser

    var activeTab by remember { mutableStateOf("Karten") } // Plan, Timer, Karten, Sticker
    var activeStatusMessage by remember { mutableStateOf("Lernfokus") } // Lernfokus, Klausur-Sprint, CE-Ordnung, Kurze Pause
    var selectedSticker by remember { mutableStateOf("Ratte") } // Ratte, Klinge, Joint, Feuerzeug, Bong, Das ganze Team

    var cards by remember { mutableStateOf(WatchCardStore.loadLocal(context)) }
    var activeIndex by remember { mutableIntStateOf(0) }
    var isAnswerRevealed by remember { mutableStateOf(false) }
    var fontSizeSp by remember { mutableIntStateOf(14) }
    var syncStatus by remember { mutableStateOf(if (cards.isEmpty()) "Warte auf Synchronisierung …" else "${cards.size} Karten lokal bereit (Offline)") }

    // Timer State
    var timerSeconds by remember { mutableIntStateOf(25 * 60) }
    var timerRunning by remember { mutableStateOf(false) }

    LaunchedEffect(timerRunning, timerSeconds) {
        if (timerRunning && timerSeconds > 0) {
            kotlinx.coroutines.delay(1000)
            timerSeconds--
        } else if (timerSeconds == 0) {
            timerRunning = false
            activeStatusMessage = "Kurze Pause"
        }
    }

    val modePrefs = remember { context.getSharedPreferences("SchulOrdnerWatchMode", Context.MODE_PRIVATE) }
    var schoolMode by remember { mutableStateOf(modePrefs.getBoolean("school_mode_enabled", false)) }

    fun updateSchoolMode(enabled: Boolean) {
        schoolMode = enabled
        modePrefs.edit().putBoolean("school_mode_enabled", enabled).apply()
        runCatching {
            val request = PutDataMapRequest.create("/school_mode_state").apply {
                dataMap.putBoolean("enabled", enabled)
                dataMap.putLong("updated_at", System.currentTimeMillis())
            }.asPutDataRequest().setUrgent()
            Wearable.getDataClient(context).putDataItem(request)
        }
        syncStatus = if (enabled) "Schulmodus auf der Uhr aktiv" else "Normalmodus auf der Uhr aktiv"
    }

    // Direct Wearable DataLayer Listener
    DisposableEffect(Unit) {
        val dataClient = Wearable.getDataClient(context)
        val listener = DataClient.OnDataChangedListener { dataEvents ->
            for (event in dataEvents) {
                if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == "/school_mode_state") {
                    val modeMap = DataMapItem.fromDataItem(event.dataItem).dataMap
                    schoolMode = modeMap.getBoolean("enabled", false)
                    modePrefs.edit().putBoolean("school_mode_enabled", schoolMode).apply()
                    syncStatus = if (schoolMode) "Schulmodus vom Smartphone synchronisiert" else "Normalmodus synchronisiert"
                }
                if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == "/watch_cards") {
                    val dataMap = DataMapItem.fromDataItem(event.dataItem).dataMap
                    val jsonString = dataMap.getString("cards_json").orEmpty()
                    if (jsonString.isNotBlank()) {
                        val fetched = runCatching {
                            val array = JSONArray(jsonString)
                            (0 until array.length()).map { i ->
                                val obj = array.getJSONObject(i)
                                WatchCard(
                                    id = obj.optString("id"),
                                    subject = obj.optString("subject"),
                                    front = obj.optString("front"),
                                    back = obj.optString("back")
                                )
                            }
                        }.getOrDefault(emptyList())

                        if (fetched.isNotEmpty()) {
                            cards = fetched
                            WatchCardStore.saveLocal(context, fetched)
                            syncStatus = "✅ ${fetched.size} Karten via DataLayer empfangen"
                        }
                    }
                }
            }
        }
        dataClient.addListener(listener)
        onDispose { dataClient.removeListener(listener) }
    }

    // Cloud Firestore Sync
    DisposableEffect(user?.uid) {
        if (user != null) {
            val listener = FirebaseFirestore.getInstance()
                .collection("users").document(user.uid)
                .collection("watch_cards")
                .addSnapshotListener { snapshot, error ->
                    if (error == null && snapshot != null) {
                        val fetched = snapshot.documents.mapNotNull { doc ->
                            val id = doc.getString("id") ?: doc.id
                            val subject = doc.getString("subject") ?: "Allgemein"
                            val front = doc.getString("front").orEmpty()
                            val back = doc.getString("back").orEmpty()
                            if (front.isNotBlank()) WatchCard(id, subject, front, back) else null
                        }
                        if (fetched.isNotEmpty()) {
                            cards = fetched
                            WatchCardStore.saveLocal(context, fetched)
                            syncStatus = "✅ ${fetched.size} Karten via Cloud synchronisiert"
                        }
                    }
                }
            onDispose { listener.remove() }
        } else {
            onDispose { }
        }
    }

    val listState = rememberScalingLazyListState()
    Scaffold(
        timeText = { TimeText() },
        positionIndicator = { PositionIndicator(scalingLazyListState = listState) }
    ) {
        ScalingLazyColumn(
            modifier = Modifier.fillMaxSize().background(Color(0xFF071321)),
            state = listState,
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            item {
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(top = 4.dp)) {
                    Text("SKOOLZ WATCH", color = Color(0xFF8AD8FF), fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.4.sp)
                    Text("• $activeStatusMessage •", color = Color(0xFFA78BFA), fontSize = 9.sp, fontWeight = FontWeight.Bold)
                }
            }

            // Tab Selector Chips: Plan, Timer, Karten, Sticker
            item {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    listOf("Plan", "Timer", "Karten", "Sticker").forEach { tab ->
                        val isSel = activeTab == tab
                        CompactButton(
                            onClick = { activeTab = tab },
                            colors = ButtonDefaults.buttonColors(
                                backgroundColor = if (isSel) Color(0xFF8AD8FF) else Color(0xFF142641),
                                contentColor = if (isSel) Color(0xFF071321) else Color(0xFFD8F1FF)
                            )
                        ) {
                            Text(tab, fontSize = 9.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // Status Message Selector Chip
            item {
                Chip(
                    onClick = {
                        val msgs = listOf("Lernfokus", "Klausur-Sprint", "CE-Ordnung", "Kurze Pause")
                        val nextIdx = (msgs.indexOf(activeStatusMessage) + 1) % msgs.size
                        activeStatusMessage = msgs[nextIdx]
                    },
                    label = { Text("Status: $activeStatusMessage", fontSize = 10.sp) },
                    secondaryLabel = { Text("Tippen zum Ändern", fontSize = 8.sp) },
                    colors = ChipDefaults.chipColors(backgroundColor = Color(0xFF1E3352), contentColor = Color(0xFF8AD8FF)),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            item {
                Chip(
                    onClick = { updateSchoolMode(!schoolMode) },
                    label = { Text(if (schoolMode) "Schulmodus · EIN" else "Schulmodus · AUS", fontSize = 10.sp) },
                    colors = ChipDefaults.chipColors(backgroundColor = if (schoolMode) Color(0xFF1E493F) else Color(0xFF142641), contentColor = Color(0xFFD8F1FF)),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            when (activeTab) {
                "Plan" -> {
                    item {
                        Card(onClick = {}, modifier = Modifier.fillMaxWidth()) {
                            Column(Modifier.fillMaxWidth().padding(10.dp), horizontalAlignment = Alignment.Start) {
                                Text("NÄCHSTER UNTERRICHT", color = Color(0xFF8AD8FF), fontSize = 8.sp, fontWeight = FontWeight.Bold)
                                Text("08:00 · Pflegeethik", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                Text("CE 01 · Raum 204", color = Color(0xFFA9B9CC), fontSize = 10.sp)
                            }
                        }
                    }
                    item {
                        Card(onClick = {}, modifier = Modifier.fillMaxWidth()) {
                            Column(Modifier.fillMaxWidth().padding(10.dp), horizontalAlignment = Alignment.Start) {
                                Text("FOLGE-TERMIN", color = Color(0xFF8AD8FF), fontSize = 8.sp, fontWeight = FontWeight.Bold)
                                Text("10:00 · Vitalzeichen", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                Text("Praxisraum B", color = Color(0xFFA9B9CC), fontSize = 10.sp)
                            }
                        }
                    }
                }
                "Timer" -> {
                    val minutes = timerSeconds / 60
                    val seconds = timerSeconds % 60
                    val timeStr = "%02d:%02d".format(minutes, seconds)
                    item {
                        Card(onClick = { timerRunning = !timerRunning }, modifier = Modifier.fillMaxWidth()) {
                            Column(Modifier.fillMaxWidth().padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(if (timerRunning) "LERN-TIMER LÄUFT" else "LERN-TIMER PAUSIERT", color = Color(0xFF8AD8FF), fontSize = 9.sp, fontWeight = FontWeight.Bold)
                                Text(timeStr, color = Color.White, fontSize = 28.sp, fontWeight = FontWeight.Black)
                                Text(if (timerRunning) "Tippen zum Pausieren" else "Tippen zum Starten", color = Color(0xFFA9B9CC), fontSize = 9.sp)
                            }
                        }
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            CompactButton(onClick = { timerSeconds = 25 * 60; timerRunning = false }) { Text("25m", fontSize = 10.sp) }
                            CompactButton(onClick = { timerSeconds = 5 * 60; timerRunning = false }) { Text("5m", fontSize = 10.sp) }
                            CompactButton(onClick = { timerSeconds = 0; timerRunning = false }) { Text("Reset", fontSize = 10.sp) }
                        }
                    }
                }
                "Sticker" -> {
                    item {
                        Card(onClick = {}, modifier = Modifier.fillMaxWidth()) {
                            Column(Modifier.fillMaxWidth().padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                Text("STICKER-CHARAKTER", color = Color(0xFFA78BFA), fontSize = 9.sp, fontWeight = FontWeight.Bold)
                                Text(selectedSticker, color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
                                Text("Auf Watch & Smartphone gewählt", color = Color(0xFFA9B9CC), fontSize = 8.sp)
                            }
                        }
                    }
                    item {
                        val stickers = listOf("Ratte", "Klinge", "Joint", "Feuerzeug", "Bong", "Das ganze Team")
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            stickers.chunked(2).forEach { pair ->
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    pair.forEach { st ->
                                        CompactButton(
                                            onClick = { selectedSticker = st },
                                            colors = ButtonDefaults.buttonColors(
                                                backgroundColor = if (selectedSticker == st) Color(0xFFA78BFA) else Color(0xFF142641),
                                                contentColor = Color.White
                                            )
                                        ) {
                                            Text(st, fontSize = 9.sp)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                else -> { // Karten
                    if (cards.isEmpty()) {
                        item {
                            Card(onClick = { syncStatus = "Öffne SchulOrdner AI auf deinem Smartphone und synchronisiere Lernkarten." }, modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.fillMaxWidth().padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("✦", color = Color(0xFF8AD8FF), fontSize = 24.sp)
                                    Text("Lernstapel leer", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                                    Text("Erstelle Lernkarten auf Smartphone/Tablet.", color = Color(0xFFA9B9CC), fontSize = 9.sp, textAlign = TextAlign.Center)
                                }
                            }
                        }
                    } else {
                        val safeIndex = activeIndex.coerceIn(0, cards.lastIndex)
                        val currentCard = cards[safeIndex]
                        item {
                            Text(currentCard.subject.uppercase(), color = Color(0xFF8AD8FF), fontSize = 9.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                            Text("KARTE ${safeIndex + 1} / ${cards.size}", color = Color(0xFF8298B2), fontSize = 8.sp)
                        }
                        item {
                            Card(
                                onClick = { isAnswerRevealed = !isAnswerRevealed },
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 14.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(if (isAnswerRevealed) "ANTWORT" else "FRAGE", color = Color(0xFF8AD8FF), fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.3.sp)
                                    Text(
                                        text = if (isAnswerRevealed) currentCard.back else currentCard.front,
                                        color = Color.White,
                                        fontSize = fontSizeSp.sp,
                                        textAlign = TextAlign.Center,
                                        lineHeight = (fontSizeSp + 4).sp,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                    Text(if (isAnswerRevealed) "Tippen für Frage" else "Tippen zum Aufdecken", color = Color(0xFF91A8C2), fontSize = 8.sp)
                                }
                            }
                        }
                        item {
                            Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically) {
                                CompactButton(onClick = { if (activeIndex > 0) { activeIndex--; isAnswerRevealed = false } }, enabled = activeIndex > 0) { Text("‹", fontSize = 18.sp) }
                                Text("${safeIndex + 1} / ${cards.size}", color = Color(0xFFE2EFFB), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                CompactButton(onClick = { if (activeIndex < cards.lastIndex) { activeIndex++; isAnswerRevealed = false } }, enabled = activeIndex < cards.lastIndex) { Text("›", fontSize = 18.sp) }
                            }
                        }
                    }
                }
            }

            item {
                Text(syncStatus, color = Color(0xFF8298B2), fontSize = 8.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp))
            }
        }
    }
}
