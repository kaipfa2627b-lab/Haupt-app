package com.example.schulordnerai

import android.content.Context
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import android.os.SystemClock
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

private data class SchoolTask(
    val id: Long,
    val subject: String,
    val title: String,
    val details: String,
    val dueDate: String,
    val done: Boolean
)

private data class StudyCard(
    val id: Long,
    val subject: String,
    val front: String,
    val back: String
)

private object LearningToolsStore {
    private const val PREFS = "SchulOrdnerLearningTools"
    private const val TASKS = "tasks_v1"
    private const val CARDS = "cards_v1"

    fun loadTasks(context: Context): List<SchoolTask> {
        val raw = AccountDataStore.preferences(context, PREFS)
            .getString(TASKS, "[]") ?: "[]"
        return runCatching {
            val a = JSONArray(raw)
            (0 until a.length()).map { i ->
                val o = a.getJSONObject(i)
                SchoolTask(
                    o.optLong("id"), o.optString("subject"),
                    o.optString("title"), o.optString("details"),
                    o.optString("dueDate"), o.optBoolean("done")
                )
            }
        }.getOrDefault(emptyList())
    }

    fun saveTasks(context: Context, tasks: List<SchoolTask>) {
        val a = JSONArray()
        tasks.forEach { t ->
            a.put(JSONObject().apply {
                put("id", t.id); put("subject", t.subject); put("title", t.title)
                put("details", t.details); put("dueDate", t.dueDate); put("done", t.done)
            })
        }
        AccountDataStore.preferences(context, PREFS).edit()
            .putString(TASKS, a.toString()).apply()
    }

    fun loadCards(context: Context): List<StudyCard> {
        val raw = AccountDataStore.preferences(context, PREFS)
            .getString(CARDS, "[]") ?: "[]"
        return runCatching {
            val a = JSONArray(raw)
            (0 until a.length()).map { i ->
                val o = a.getJSONObject(i)
                StudyCard(o.optLong("id"), o.optString("subject"),
                    o.optString("front"), o.optString("back"))
            }
        }.getOrDefault(emptyList())
    }

    fun saveCards(context: Context, cards: List<StudyCard>) {
        val a = JSONArray()
        cards.forEach { c ->
            a.put(JSONObject().apply {
                put("id", c.id); put("subject", c.subject)
                put("front", c.front); put("back", c.back)
            })
        }
        AccountDataStore.preferences(context, PREFS).edit()
            .putString(CARDS, a.toString()).apply()
    }
}

@Composable
fun LearningToolsScreen(
    subjects: List<String>,
    learningSourceContext: String = "",
    currentSubject: String = subjects.firstOrNull().orEmpty(),
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var tab by remember { mutableStateOf("Aufgaben") }
    var tasks by remember { mutableStateOf(LearningToolsStore.loadTasks(context)) }
    var cards by remember { mutableStateOf(LearningToolsStore.loadCards(context)) }
    var showTaskDialog by remember { mutableStateOf(false) }
    var showCardDialog by remember { mutableStateOf(false) }
    var editTaskId by remember { mutableStateOf<Long?>(null) }
    var taskSubject by remember { mutableStateOf(subjects.firstOrNull().orEmpty()) }
    var taskTitle by remember { mutableStateOf("") }
    var taskDetails by remember { mutableStateOf("") }
    var taskDue by remember { mutableStateOf("") }
    var cardSubject by remember { mutableStateOf(subjects.firstOrNull().orEmpty()) }
    var cardFront by remember { mutableStateOf("") }
    var cardBack by remember { mutableStateOf("") }
    var activeCard by remember { mutableIntStateOf(0) }
    var reveal by remember { mutableStateOf(false) }
    var aiSource by remember(learningSourceContext) { mutableStateOf(learningSourceContext) }
    var aiSubject by remember(currentSubject) { mutableStateOf(currentSubject) }
    var aiExtra by remember { mutableStateOf("") }
    var aiResult by remember { mutableStateOf("") }
    var aiBusy by remember { mutableStateOf(false) }
    var aiError by remember { mutableStateOf("") }
    var aiMode by remember { mutableStateOf("Doppel-Lösung (Arbeitsblatt + Internet)") }
    val aiScope = rememberCoroutineScope()

    fun persistTasks(next: List<SchoolTask>) {
        tasks = next
        LearningToolsStore.saveTasks(context, next)
    }
    fun persistCards(next: List<StudyCard>) {
        cards = next
        LearningToolsStore.saveCards(context, next)
        activeCard = activeCard.coerceIn(0, (next.size - 1).coerceAtLeast(0))
    }

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton(onClick = onBack) { Text("← Zurück") }
            Text("Lernzentrum", style = MaterialTheme.typography.headlineSmall)
        }
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                FilterChip(selected = tab == "Aufgaben", onClick = { tab = "Aufgaben" }, label = { Text("Hausaufgaben") })
                FilterChip(selected = tab == "Lernkarten", onClick = { tab = "Lernkarten"; activeCard = 0; reveal = false }, label = { Text("Lernkarten") })
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                FilterChip(selected = tab == "Wiederholen", onClick = { tab = "Wiederholen"; activeCard = 0; reveal = false }, label = { Text("Schwierige Karten") })
                FilterChip(selected = tab == "KI-Assistent", onClick = { tab = "KI-Assistent" }, label = { Text("KI-Assistent") })
            }
        }
        Spacer(Modifier.height(12.dp))

        if (tab == "Aufgaben") {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("${tasks.count { !it.done }} offen · ${tasks.count { it.done }} erledigt")
                Button(onClick = {
                    editTaskId = null
                    taskSubject = subjects.firstOrNull().orEmpty()
                    taskTitle = ""; taskDetails = ""; taskDue = ""
                    showTaskDialog = true
                }) { Text("+ Aufgabe") }
            }
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(tasks.sortedWith(compareBy<SchoolTask> { it.done }.thenBy { it.dueDate })) { task ->
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(12.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column(Modifier.weight(1f)) {
                                    Text(task.title, style = MaterialTheme.typography.titleMedium)
                                    Text("${task.subject} · ${task.dueDate.ifBlank { "Kein Termin" }}",
                                        style = MaterialTheme.typography.bodySmall)
                                }
                                Checkbox(checked = task.done, onCheckedChange = { checked ->
                                    persistTasks(tasks.map { if (it.id == task.id) it.copy(done = checked) else it })
                                })
                            }
                            if (task.details.isNotBlank()) Text(task.details)
                            Row(horizontalArrangement = Arrangement.End, modifier = Modifier.fillMaxWidth()) {
                                TextButton(onClick = {
                                    editTaskId = task.id; taskSubject = task.subject
                                    taskTitle = task.title; taskDetails = task.details
                                    taskDue = task.dueDate; showTaskDialog = true
                                }) { Text("Bearbeiten") }
                                TextButton(onClick = { persistTasks(tasks.filterNot { it.id == task.id }) }) { Text("Löschen") }
                            }
                        }
                    }
                }
            }
        } else if (tab == "KI-Assistent") {
            Column(
                Modifier.fillMaxSize().weight(1f).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Dein persönlicher Lernassistent", style = MaterialTheme.typography.titleLarge)
                Text(
                    "Der gespeicherte Lernstoff des ausgewählten Fachs wurde bereits übernommen. Du kannst ihn hier ergänzen oder ändern.",
                    style = MaterialTheme.typography.bodySmall
                )
                var aiSubjectMenu by remember { mutableStateOf(false) }
                Box {
                    OutlinedButton(onClick = { aiSubjectMenu = true }) {
                        Text("Fach: ${aiSubject.ifBlank { "Bitte auswählen" }}")
                    }
                    DropdownMenu(expanded = aiSubjectMenu, onDismissRequest = { aiSubjectMenu = false }) {
                        subjects.forEach { name ->
                            DropdownMenuItem(text = { Text(name) }, onClick = {
                                aiSubject = name
                                aiSubjectMenu = false
                            })
                        }
                    }
                }
                OutlinedTextField(
                    value = aiSource,
                    onValueChange = { aiSource = it },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 5,
                    label = { Text("Lernstoff / Schulbuch / Notizen") },
                    placeholder = { Text("Text hier einfügen …") }
                )
                OutlinedTextField(
                    value = aiExtra,
                    onValueChange = { aiExtra = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Zusatzangaben (optional, z. B. Prüfungsdatum)") }
                )
                Text("Was soll die KI erstellen?", style = MaterialTheme.typography.titleSmall)
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(
                            selected = aiMode == "Doppel-Lösung (Arbeitsblatt + Internet)",
                            onClick = { aiMode = "Doppel-Lösung (Arbeitsblatt + Internet)" },
                            label = { Text("🔵🟢 Doppel-Lösung (Arbeitsblatt + Internet)") }
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Zusammenfassung", "Quiz").forEach { mode ->
                            FilterChip(selected = aiMode == mode, onClick = { aiMode = mode }, label = { Text(mode) })
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Einfach erklären", "Lernkarten", "Lernplan").forEach { mode ->
                            FilterChip(selected = aiMode == mode, onClick = { aiMode = mode }, label = { Text(mode) })
                        }
                    }
                }
                Button(
                    enabled = !aiBusy && aiSource.isNotBlank(),
                    modifier = Modifier.fillMaxWidth(),
                    onClick = {
                        aiBusy = true
                        aiError = ""
                        aiResult = ""
                        aiScope.launch {
                            try {
                                aiResult = LearningAssistantAi.createMaterial(
                                    mode = aiMode,
                                    subject = aiSubject,
                                    source = aiSource,
                                    extra = aiExtra
                                )
                            } catch (error: Exception) {
                                aiError = error.message ?: "Die KI-Anfrage ist fehlgeschlagen."
                            } finally {
                                aiBusy = false
                            }
                        }
                    }
                ) {
                    Text(if (aiBusy) "KI arbeitet …" else "✨ $aiMode erstellen")
                }
                if (aiError.isNotBlank()) {
                    Text(aiError, color = MaterialTheme.colorScheme.error)
                }
                if (aiResult.isNotBlank()) {
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(aiMode, style = MaterialTheme.typography.titleMedium)
                            Text(aiResult)
                            if (aiMode == "Lernkarten" || aiMode == "Doppel-Lösung (Arbeitsblatt + Internet)") {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = {
                                            // 1. Try structured JSON generation from LearningAssistantAi
                                            aiScope.launch {
                                                val structuredList = LearningAssistantAi.createStructuredCards(aiSubject, aiSource)
                                                val cardsList = mutableListOf<Pair<String, String>>()

                                                if (structuredList.isNotEmpty()) {
                                                    structuredList.forEach { cardsList.add(it.question to it.answer) }
                                                } else {
                                                    // 2. Fallback to Regex check for [KARTE] format
                                                    Regex("(?is)\\[KARTE\\]\\s*(.*?)\\[/KARTE\\]").findAll(aiResult).forEach { match ->
                                                        val content = match.groupValues[1]
                                                        val q = Regex("(?i)Frage:\\s*(.*?)(?=\\n|Antwort:|$)").find(content)?.groupValues?.getOrNull(1)?.trim().orEmpty()
                                                        val a = Regex("(?i)Antwort:\\s*(.*?)$").find(content)?.groupValues?.getOrNull(1)?.trim().orEmpty()
                                                        if (q.isNotBlank() && a.isNotBlank()) cardsList.add(q to a)
                                                    }

                                                    // 3. Fallback to FRAGE: / ANTWORT: format
                                                    if (cardsList.isEmpty()) {
                                                        Regex("(?is)FRAGE:\\s*(.*?)\\s*ANTWORT:\\s*(.*?)(?=\\s*FRAGE:|$)"
                                                        ).findAll(aiResult).forEach { match ->
                                                            val front = match.groupValues[1].trim()
                                                            val back = match.groupValues[2].trim()
                                                            if (front.isNotBlank() && back.isNotBlank()) cardsList.add(front to back)
                                                        }
                                                    }
                                                }

                                                if (cardsList.isNotEmpty()) {
                                                    val subject = aiSubject
                                                    val newCards = cardsList.mapIndexed { index, pair ->
                                                        StudyCard(System.currentTimeMillis() + cards.size + index, subject, pair.first, pair.second)
                                                    }
                                                    persistCards(cards + newCards)

                                                    // 1. Direct Wearable DataLayer API Sync to paired Galaxy Watch via Bluetooth
                                                    val wearItems = newCards.map {
                                                        com.example.schulordnerai.wear.WearCardItem(it.id, it.subject, it.front, it.back)
                                                    }
                                                    com.example.schulordnerai.wear.WearDataSyncManager.syncCardsToWatch(context, wearItems)

                                                    // 2. Cloud Firestore Backup Sync
                                                    val user = CloudSyncManager.currentUser
                                                    if (user != null) {
                                                        val db = com.google.firebase.firestore.FirebaseFirestore.getInstance()
                                                        newCards.forEach { c ->
                                                            db.collection("users").document(user.uid)
                                                                .collection("watch_cards").document(c.id.toString())
                                                                .set(mapOf(
                                                                    "id" to c.id,
                                                                    "subject" to c.subject,
                                                                    "front" to c.front,
                                                                    "back" to c.back,
                                                                    "createdAt" to com.google.firebase.firestore.FieldValue.serverTimestamp()
                                                                ))
                                                        }
                                                    }
                                                    aiError = "✅ ${cardsList.size} Lernkarten wurden strukturiert erzeugt & auf die Galaxy Watch übertragen!"
                                                } else {
                                                    aiError = "Keine gesonderten Lernkarten erkannt. Du kannst eigene Karten manuell mit '+ Karte' anlegen."
                                                }
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = androidx.compose.ui.graphics.Color(0xFF8B7CFF))
                                    ) { Text("⌚ Auf Galaxy Watch übertragen") }
                                }
                            }
                        }
                    }
                }
                Text(
                    "Hinweis: KI-Ergebnisse können Fehler enthalten. Prüfe wichtige Inhalte mit deinem Unterrichtsmaterial.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        } else {
            val displayCards = if (tab == "Wiederholen") {
                cards.filter { LearningActivityStore.isWeak(context, it.id) }
            } else cards
            LaunchedEffect(tab, cards.size) {
                activeCard = activeCard.coerceIn(0, (displayCards.size - 1).coerceAtLeast(0))
                reveal = false
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(if (tab == "Wiederholen") "${displayCards.size} schwierige Karten" else "${cards.size} Lernkarten")
                Button(onClick = {
                    cardSubject = subjects.firstOrNull().orEmpty()
                    cardFront = ""; cardBack = ""; showCardDialog = true
                }) { Text("+ Karte") }
            }
            if (displayCards.isEmpty()) {
                Text(if (tab == "Wiederholen") "Aktuell gibt es keine Karten, bei denen mehr Antworten falsch als richtig bewertet wurden." else "Noch keine Lernkarten. Erstelle deine erste Karte.")
            } else {
                val current = displayCards[activeCard.coerceIn(0, displayCards.lastIndex)]
                var answerStartedAt by remember(current.id) { mutableLongStateOf(0L) }
                Card(Modifier.fillMaxWidth().weight(1f)) {
                    Column(Modifier.fillMaxSize().padding(20.dp),
                        verticalArrangement = Arrangement.Center) {
                        Text(current.subject, style = MaterialTheme.typography.labelMedium)
                        Spacer(Modifier.height(18.dp))
                        Text(if (reveal) current.back else current.front,
                            style = MaterialTheme.typography.headlineSmall)
                        Spacer(Modifier.height(18.dp))
                        Button(onClick = {
                            reveal = !reveal
                            if (reveal) answerStartedAt = SystemClock.elapsedRealtime()
                        }) {
                            Text(if (reveal) "Frage anzeigen" else "Antwort anzeigen")
                        }
                        if (reveal) {
                            Text("Wie gut konntest du die Antwort?", style = MaterialTheme.typography.titleSmall)
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    modifier = Modifier.weight(1f),
                                    onClick = {
                                        val elapsed = if (answerStartedAt > 0L)
                                            SystemClock.elapsedRealtime() - answerStartedAt else 0L
                                        LearningActivityStore.record(context, current.id, current.subject, current.front, true, elapsed)
                                        activeCard = (activeCard + 1) % displayCards.size
                                        reveal = false
                                    }
                                ) { Text("✓ Gewusst") }
                                OutlinedButton(
                                    modifier = Modifier.weight(1f),
                                    onClick = {
                                        val elapsed = if (answerStartedAt > 0L)
                                            SystemClock.elapsedRealtime() - answerStartedAt else 0L
                                        LearningActivityStore.record(context, current.id, current.subject, current.front, false, elapsed)
                                        activeCard = (activeCard + 1) % displayCards.size
                                        reveal = false
                                    }
                                ) { Text("↻ Noch üben") }
                            }
                            Text("Die Bewertung erfolgt durch deine Selbsteinschätzung.", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    TextButton(onClick = { activeCard = (activeCard - 1 + displayCards.size) % displayCards.size; reveal = false }) { Text("← Zurück") }
                    Text("${activeCard + 1} / ${displayCards.size}")
                    TextButton(onClick = { activeCard = (activeCard + 1) % displayCards.size; reveal = false }) { Text("Weiter →") }
                }
                TextButton(onClick = { persistCards(cards.filterNot { it.id == current.id }); reveal = false }) {
                    Text("Diese Karte löschen")
                }
            }
        }
    }

    if (showTaskDialog) {
        AlertDialog(
            onDismissRequest = { showTaskDialog = false },
            title = { Text(if (editTaskId == null) "Aufgabe erstellen" else "Aufgabe bearbeiten") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Fach")
                    var expanded by remember { mutableStateOf(false) }
                    Box {
                        OutlinedButton(onClick = { expanded = true }) {
                            Text(taskSubject.ifBlank { "Fach auswählen" })
                        }
                        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                            subjects.forEach { name ->
                                DropdownMenuItem(text = { Text(name) }, onClick = {
                                    taskSubject = name; expanded = false
                                })
                            }
                        }
                    }
                    OutlinedTextField(taskTitle, { taskTitle = it }, label = { Text("Aufgabe") })
                    OutlinedTextField(taskDetails, { taskDetails = it }, label = { Text("Beschreibung") })
                    OutlinedTextField(taskDue, { taskDue = it }, label = { Text("Fällig am (TT.MM.JJJJ)") })
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    if (taskTitle.isNotBlank()) {
                        val item = SchoolTask(editTaskId ?: System.currentTimeMillis(),
                            taskSubject, taskTitle.trim(), taskDetails.trim(), taskDue.trim(),
                            tasks.firstOrNull { it.id == editTaskId }?.done ?: false)
                        persistTasks(if (editTaskId == null) tasks + item else tasks.map { if (it.id == editTaskId) item else it })
                    }
                    showTaskDialog = false
                }) { Text("Speichern") }
            },
            dismissButton = { TextButton(onClick = { showTaskDialog = false }) { Text("Abbrechen") } }
        )
    }

    if (showCardDialog) {
        AlertDialog(
            onDismissRequest = { showCardDialog = false },
            title = { Text("Lernkarte erstellen") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    var expanded by remember { mutableStateOf(false) }
                    Box {
                        OutlinedButton(onClick = { expanded = true }) { Text(cardSubject.ifBlank { "Fach auswählen" }) }
                        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                            subjects.forEach { name -> DropdownMenuItem(text = { Text(name) }, onClick = { cardSubject = name; expanded = false }) }
                        }
                    }
                    OutlinedTextField(cardFront, { cardFront = it }, label = { Text("Vorderseite / Frage") })
                    OutlinedTextField(cardBack, { cardBack = it }, label = { Text("Rückseite / Antwort") })
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    if (cardFront.isNotBlank() && cardBack.isNotBlank()) {
                        persistCards(cards + StudyCard(System.currentTimeMillis(), cardSubject,
                            cardFront.trim(), cardBack.trim()))
                    }
                    showCardDialog = false
                }) { Text("Speichern") }
            },
            dismissButton = { TextButton(onClick = { showCardDialog = false }) { Text("Abbrechen") } }
        )
    }
}
