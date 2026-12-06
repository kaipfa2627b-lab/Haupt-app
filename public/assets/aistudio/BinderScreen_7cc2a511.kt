package com.example.schulordnerai.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.schulordnerai.LearningHistory
import com.example.schulordnerai.LearningHistoryScreen
import com.example.schulordnerai.LearningStatsScreen
import com.example.schulordnerai.LearningToolsScreen
import com.example.schulordnerai.PresentationScreen
import com.example.schulordnerai.SchoolPlannerScreen
import com.example.schulordnerai.data.models.BookPage
import com.example.schulordnerai.data.models.Subject
import com.example.schulordnerai.data.models.Worksheet
import org.json.JSONArray
import org.json.JSONObject

private val AppBg = Color(0xFF090B18)
private val AppPanel = Color(0xFF151A30)
private val AppCyan = Color(0xFF4DE1D2)
private val AppText = Color(0xFFF4F2FF)
private val AppMuted = Color(0xFFB4BCD3)

@Composable
fun BinderScreen() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("SchulOrdnerSettings", android.content.Context.MODE_PRIVATE) }
    var currentScreen by remember { mutableStateOf("Dashboard") }
    var selectedSubject by remember { mutableStateOf("Mathematik") }
    var historyEntries by remember { mutableStateOf(LearningHistory.load(context)) }

    val subjects = remember {
        listOf(
            Subject("Mathematik", Color(0xFF8B7CFF)),
            Subject("Deutsch", Color(0xFFC084FC)),
            Subject("Englisch", Color(0xFFFFB74D)),
            Subject("Pflege", Color(0xFF4CAF50)),
            Subject("Biologie", Color(0xFF81C784)),
            Subject("Geschichte", Color(0xFFBA68C8))
        )
    }
    val subjectNames = remember(subjects) { subjects.map { it.name } }
    val notesBySubject = remember { mutableStateMapOf<String, List<String>>().apply {
        val raw = prefs.getString("binder_notes_v2", null)
        if (!raw.isNullOrBlank()) runCatching {
            val obj = JSONObject(raw)
            obj.keys().forEach { key ->
                val arr = obj.getJSONArray(key)
                put(key, List(arr.length()) { index -> arr.getString(index) })
            }
        }
    } }
    val bookPagesBySubject = remember { mutableStateMapOf<String, List<BookPage>>().apply {
        val raw = prefs.getString("binder_books_v2", null)
        if (!raw.isNullOrBlank()) runCatching {
            val obj = JSONObject(raw)
            obj.keys().forEach { key ->
                val arr = obj.getJSONArray(key)
                put(key, List(arr.length()) { index ->
                    val item = arr.getJSONObject(index)
                    BookPage(item.optInt("number", index + 1), item.optString("title"), item.optString("text"))
                })
            }
        }
    } }
    val worksheetsBySubject = remember { mutableStateMapOf<String, List<Worksheet>>().apply {
        val raw = prefs.getString("binder_worksheets_v2", null)
        if (!raw.isNullOrBlank()) runCatching {
            val obj = JSONObject(raw)
            obj.keys().forEach { key ->
                val arr = obj.getJSONArray(key)
                put(key, List(arr.length()) { index ->
                    val item = arr.getJSONObject(index)
                    Worksheet(item.optString("title"), item.optString("text"), item.optString("solution"))
                })
            }
        }
    } }

    fun saveNotes() {
        val obj = JSONObject()
        notesBySubject.forEach { (key, values) -> obj.put(key, JSONArray(values)) }
        prefs.edit().putString("binder_notes_v2", obj.toString()).apply()
    }
    fun saveBooks() {
        val obj = JSONObject()
        bookPagesBySubject.forEach { (key, values) ->
            obj.put(key, JSONArray().apply {
                values.forEach { page -> put(JSONObject().put("number", page.number).put("title", page.title).put("text", page.text)) }
            })
        }
        prefs.edit().putString("binder_books_v2", obj.toString()).apply()
    }
    fun saveWorksheets() {
        val obj = JSONObject()
        worksheetsBySubject.forEach { (key, values) ->
            obj.put(key, JSONArray().apply {
                values.forEach { sheet -> put(JSONObject().put("title", sheet.title).put("text", sheet.text).put("solution", sheet.solution)) }
            })
        }
        prefs.edit().putString("binder_worksheets_v2", obj.toString()).apply()
    }
    fun refreshHistory() { historyEntries = LearningHistory.load(context) }

    when (currentScreen) {
        "Ordner" -> FolderHubScreen(
            subjects = subjects,
            selectedSubject = selectedSubject,
            notes = notesBySubject,
            books = bookPagesBySubject,
            worksheets = worksheetsBySubject,
            onSelectSubject = { selectedSubject = it },
            onOpen = { currentScreen = it },
            onBack = { currentScreen = "Dashboard" }
        )
        "Collegeblock", "Schulbuch", "Arbeitsblaetter" -> FolderContentScreen(
            screen = currentScreen,
            subject = selectedSubject,
            notes = notesBySubject[selectedSubject].orEmpty(),
            books = bookPagesBySubject[selectedSubject].orEmpty(),
            worksheets = worksheetsBySubject[selectedSubject].orEmpty(),
            onBack = { currentScreen = "Ordner" },
            onAddNote = { value -> notesBySubject[selectedSubject] = notesBySubject[selectedSubject].orEmpty() + value; saveNotes() },
            onDeleteNote = { index -> notesBySubject[selectedSubject] = notesBySubject[selectedSubject].orEmpty().filterIndexed { i, _ -> i != index }; saveNotes() },
            onAddBook = { title, text -> bookPagesBySubject[selectedSubject] = bookPagesBySubject[selectedSubject].orEmpty() + BookPage((bookPagesBySubject[selectedSubject].orEmpty().maxOfOrNull { it.number } ?: 0) + 1, title, text); saveBooks() },
            onDeleteBook = { index -> bookPagesBySubject[selectedSubject] = bookPagesBySubject[selectedSubject].orEmpty().filterIndexed { i, _ -> i != index }; saveBooks() },
            onAddWorksheet = { title, text -> worksheetsBySubject[selectedSubject] = worksheetsBySubject[selectedSubject].orEmpty() + Worksheet(title, text); saveWorksheets() },
            onDeleteWorksheet = { index -> worksheetsBySubject[selectedSubject] = worksheetsBySubject[selectedSubject].orEmpty().filterIndexed { i, _ -> i != index }; saveWorksheets() },
            onScan = { currentScreen = "Scanner" }
        )
        "Schulplaner" -> SchoolPlannerScreen(context, subjectNames, { currentScreen = "Dashboard" }, { screen, _ -> currentScreen = screen })
        "Lernzentrum" -> LearningToolsScreen(subjects = subjectNames, currentSubject = selectedSubject, onBack = { currentScreen = "Dashboard" })
        "Lernhistorie" -> LearningHistoryScreen(
            entries = historyEntries,
            onBack = { currentScreen = "Dashboard" },
            onOpen = { _ -> },
            onToggleFavorite = { id -> LearningHistory.toggleFavorite(context, id); refreshHistory() },
            onDelete = { id -> LearningHistory.delete(context, id); refreshHistory() }
        )
        "Lernstatistik" -> LearningStatsScreen(context, subjects, historyEntries) { currentScreen = "Dashboard" }
        "PflegiasBibliothek" -> PflegiasLibraryScreen { currentScreen = "Dashboard" }
        "Scanner" -> ScannerScreen(
            onBack = { currentScreen = "Arbeitsblaetter" },
            onTextRecognized = { title, text ->
                worksheetsBySubject[selectedSubject] = worksheetsBySubject[selectedSubject].orEmpty() + Worksheet(title = title, text = text)
                saveWorksheets()
                currentScreen = "Arbeitsblaetter"
            }
        )
        "Datensicherung" -> CloudAccountScreen({ currentScreen = "Dashboard" }, { currentScreen = "CloudDokumente" })
        "CloudDokumente" -> CloudDocumentsScreen { currentScreen = "Dashboard" }
        "Präsentationen" -> PresentationScreen { currentScreen = "Dashboard" }
        else -> DashboardScreen(
            subjects = subjects,
            selectedSubject = selectedSubject,
            notesBySubject = notesBySubject,
            bookPagesBySubject = bookPagesBySubject,
            worksheetsBySubject = worksheetsBySubject,
            history = historyEntries,
            onOpen = { screen, subject, _, _ ->
                if (subject.isNotBlank()) selectedSubject = subject
                currentScreen = if (screen.isBlank()) "Dashboard" else screen
            }
        )
    }
}

@Composable
private fun FolderHubScreen(
    subjects: List<Subject>,
    selectedSubject: String,
    notes: Map<String, List<String>>,
    books: Map<String, List<BookPage>>,
    worksheets: Map<String, List<Worksheet>>,
    onSelectSubject: (String) -> Unit,
    onOpen: (String) -> Unit,
    onBack: () -> Unit
) {
    Column(Modifier.fillMaxSize().background(AppBg).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = onBack) { Text("‹ Zurück", color = AppCyan) }
            Text("SCHULORDNER", color = AppText, fontWeight = FontWeight.Black, fontSize = 21.sp)
        }
        Text("Wähle ein Fach und öffne deine Unterlagen.", color = AppMuted, modifier = Modifier.padding(bottom = 14.dp))
        Column(verticalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.fillMaxWidth()) {
            subjects.chunked(3).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    row.forEach { subject ->
                        FilterChip(selected = selectedSubject == subject.name, onClick = { onSelectSubject(subject.name) }, label = { Text(subject.name) })
                    }
                }
            }
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Text(selectedSubject, color = AppCyan, fontSize = 22.sp, fontWeight = FontWeight.Bold)
            }
            item { FolderTile("Collegeblock", "Notizen und Mitschriften", notes[selectedSubject].orEmpty().size, "✎") { onOpen("Collegeblock") } }
            item { FolderTile("Schulbuchverwaltung", "Gescannte und gespeicherte Buchseiten", books[selectedSubject].orEmpty().size, "▣") { onOpen("Schulbuch") } }
            item { FolderTile("Arbeitsblätter", "Aufgaben, Scans und Lösungen", worksheets[selectedSubject].orEmpty().size, "▤") { onOpen("Arbeitsblaetter") } }
        }
    }
}

@Composable
private fun FolderTile(title: String, subtitle: String, count: Int, icon: String, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = AppPanel)) {
        Row(Modifier.padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(icon, color = AppCyan, fontSize = 28.sp, modifier = Modifier.padding(end = 14.dp))
            Column(Modifier.weight(1f)) {
                Text(title, color = AppText, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                Text(subtitle, color = AppMuted, fontSize = 12.sp)
            }
            Text(count.toString(), color = AppCyan, fontWeight = FontWeight.Bold, fontSize = 20.sp)
        }
    }
}

@Composable
private fun FolderContentScreen(
    screen: String,
    subject: String,
    notes: List<String>,
    books: List<BookPage>,
    worksheets: List<Worksheet>,
    onBack: () -> Unit,
    onAddNote: (String) -> Unit,
    onDeleteNote: (Int) -> Unit,
    onAddBook: (String, String) -> Unit,
    onDeleteBook: (Int) -> Unit,
    onAddWorksheet: (String, String) -> Unit,
    onDeleteWorksheet: (Int) -> Unit,
    onScan: () -> Unit
) {
    var showAdd by remember { mutableStateOf(false) }
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    val titleText = when (screen) { "Collegeblock" -> "Collegeblock"; "Schulbuch" -> "Schulbuchverwaltung"; else -> "Arbeitsblätter" }
    Column(Modifier.fillMaxSize().background(AppBg).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = onBack) { Text("‹ Ordner", color = AppCyan) }
            Text(titleText, color = AppText, fontWeight = FontWeight.Black, fontSize = 20.sp)
        }
        Text(subject, color = AppCyan, modifier = Modifier.padding(bottom = 10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { title = ""; body = ""; showAdd = true }, colors = ButtonDefaults.buttonColors(containerColor = AppCyan, contentColor = AppBg)) { Text("+ Neu") }
            if (screen != "Collegeblock") OutlinedButton(onClick = onScan) { Text("Scannen", color = AppCyan) }
        }
        Spacer(Modifier.height(12.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(9.dp)) {
            when (screen) {
                "Collegeblock" -> items(notes.indices.toList()) { index -> ContentRow("Notiz ${index + 1}", notes[index], onDelete = { onDeleteNote(index) }) }
                "Schulbuch" -> items(books.indices.toList()) { index -> ContentRow("Seite ${books[index].number}: ${books[index].title}", books[index].text, onDelete = { onDeleteBook(index) }) }
                else -> items(worksheets.indices.toList()) { index -> ContentRow(worksheets[index].title, worksheets[index].text, onDelete = { onDeleteWorksheet(index) }) }
            }
        }
    }
    if (showAdd) {
        AlertDialog(
            onDismissRequest = { showAdd = false },
            title = { Text("Neuen Inhalt erstellen") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (screen != "Collegeblock") OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Titel") })
                    OutlinedTextField(value = body, onValueChange = { body = it }, label = { Text("Inhalt") }, minLines = 3)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    when (screen) {
                        "Collegeblock" -> onAddNote(body)
                        "Schulbuch" -> onAddBook(title.ifBlank { "Neue Seite" }, body)
                        else -> onAddWorksheet(title.ifBlank { "Arbeitsblatt" }, body)
                    }
                    showAdd = false
                }) { Text("Speichern") }
            },
            dismissButton = { TextButton(onClick = { showAdd = false }) { Text("Abbrechen") } }
        )
    }
}

@Composable
private fun ContentRow(title: String, body: String, onDelete: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = AppPanel)) {
        Column(Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(title, color = AppText, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                TextButton(onClick = onDelete) { Text("Löschen", color = Color(0xFFFF8B8B)) }
            }
            Text(body, color = AppMuted, fontSize = 13.sp, maxLines = 5)
        }
    }
}
