package com.example.schulordnerai

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.UUID

private val PlannerNavy = Color(0xFF151A30)
private val PlannerPaper = Color(0xFF090B18)
private val PlannerCopper = Color(0xFF4DE1D2)

private data class PlannerHomework(
    val id: String,
    val title: String,
    val subject: String,
    val dueDate: String,
    val done: Boolean
)

private data class PlannerLesson(
    val id: String,
    val day: Int,
    val period: Int,
    val start: String,
    val end: String,
    val subject: String,
    val room: String
)

@Composable
fun SchoolPlannerScreen(
    context: Context,
    subjects: List<String>,
    onBack: () -> Unit,
    onOpen: (String, String) -> Unit
) {
    val accountScope = AccountDataStore.currentUid() ?: "guest"
    val prefs = remember(context, accountScope) {
        AccountDataStore.preferences(context, "SchulOrdnerPlanner")
    }
    var homework by remember(accountScope) {
        mutableStateOf<List<PlannerHomework>>(run {
            val result = mutableListOf<PlannerHomework>()
            runCatching {
                val arr = JSONArray(prefs.getString("homework", "[]"))
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    result.add(PlannerHomework(
                        o.optString("id", UUID.randomUUID().toString()),
                        o.optString("title"), o.optString("subject"),
                        o.optString("dueDate"), o.optBoolean("done")
                    ))
                }
            }
            result
        })
    }
    var lessons by remember(accountScope) {
        mutableStateOf<List<PlannerLesson>>(run {
            val result = mutableListOf<PlannerLesson>()
            runCatching {
                val arr = JSONArray(prefs.getString("lessons", "[]"))
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    result.add(PlannerLesson(
                        o.optString("id", UUID.randomUUID().toString()),
                        o.optInt("day", 1), o.optInt("period", 1),
                        o.optString("start"), o.optString("end"),
                        o.optString("subject"), o.optString("room")
                    ))
                }
            }
            result
        })
    }
    var mastery by remember(accountScope) {
        mutableStateOf<Map<String, Float>>(run {
            val map = mutableMapOf<String, Float>()
            runCatching {
                val obj = JSONObject(prefs.getString("mastery", "{}"))
                val keys = obj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    map[key] = obj.optDouble(key, 0.0).toFloat().coerceIn(0f, 100f)
                }
            }
            map
        })
    }
    LaunchedEffect(homework) {
        val arr = JSONArray()
        homework.forEach { h -> arr.put(JSONObject().apply {
            put("id", h.id); put("title", h.title); put("subject", h.subject)
            put("dueDate", h.dueDate); put("done", h.done)
        }) }
        prefs.edit().putString("homework", arr.toString()).apply()
    }
    LaunchedEffect(lessons) {
        val arr = JSONArray()
        lessons.forEach { l -> arr.put(JSONObject().apply {
            put("id", l.id); put("day", l.day); put("period", l.period)
            put("start", l.start); put("end", l.end); put("subject", l.subject); put("room", l.room)
        }) }
        prefs.edit().putString("lessons", arr.toString()).apply()
    }
    LaunchedEffect(mastery) {
        val obj = JSONObject()
        mastery.forEach { (subject, value) -> obj.put(subject, value.toDouble()) }
        prefs.edit().putString("mastery", obj.toString()).apply()
    }

    var tab by remember(accountScope) { mutableStateOf("Übersicht") }
    var showHomeworkDialog by remember(accountScope) { mutableStateOf(false) }
    var showLessonDialog by remember(accountScope) { mutableStateOf(false) }
    var title by remember(accountScope) { mutableStateOf("") }
    var subject by remember(accountScope) { mutableStateOf(subjects.firstOrNull().orEmpty()) }
    var dueDate by remember(accountScope) { mutableStateOf("") }
    var day by remember(accountScope) { mutableIntStateOf(1) }
    var period by remember(accountScope) { mutableIntStateOf(1) }
    var start by remember(accountScope) { mutableStateOf("08:00") }
    var end by remember(accountScope) { mutableStateOf("08:45") }
    var room by remember(accountScope) { mutableStateOf("") }

    Column(
        Modifier.fillMaxSize().background(PlannerNavy).verticalScroll(rememberScrollState()).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedButton(onClick = onBack) { Text("← Dashboard", color = Color.White) }
            Spacer(Modifier.width(10.dp))
            Text("Schulplaner", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        }
        Text("Dein Überblick über Unterricht, Aufgaben und Lernfortschritt.", color = Color.LightGray)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("Übersicht", "Stundenplan", "Aufgaben", "Fächer", "Dokumente").forEach { item ->
                FilterChip(
                    selected = tab == item,
                    onClick = { tab = item },
                    label = { Text(item, fontSize = 11.sp) }
                )
            }
        }

        when (tab) {
            "Übersicht" -> {
                val openCount = homework.count { !it.done }
                PlannerCard {
                    Text("Heute im Blick", color = PlannerNavy, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                    Text("$openCount offene Hausaufgaben · ${lessons.size} eingetragene Unterrichtsstunden", color = Color.DarkGray)
                    Button(onClick = { tab = "Aufgaben" }, modifier = Modifier.fillMaxWidth()) { Text("Hausaufgaben ansehen") }
                    OutlinedButton(onClick = { tab = "Stundenplan" }, modifier = Modifier.fillMaxWidth()) { Text("Stundenplan öffnen") }
                }
                PlannerCard {
                    Text("Fächer & Lernstand", color = PlannerNavy, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    if (subjects.isEmpty()) Text("Lege zuerst im Ordner ein Fach an.", color = Color.DarkGray)
                    subjects.take(5).forEach { name ->
                        val value = mastery[name] ?: 0f
                        Text("$name · ${value.toInt()} %", color = PlannerNavy, fontWeight = FontWeight.SemiBold)
                        LinearProgressIndicator(progress = { value / 100f }, modifier = Modifier.fillMaxWidth())
                    }
                }
                PlannerCard {
                    Text("Dokumente", color = PlannerNavy, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Text("Deine gespeicherten Notizen, Schulbuchseiten und Arbeitsblätter bleiben in ihren Fachbereichen sortiert.", color = Color.DarkGray)
                    OutlinedButton(onClick = { tab = "Dokumente" }, modifier = Modifier.fillMaxWidth()) { Text("Dokumente öffnen") }
                }
            }
            "Stundenplan" -> {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Montag bis Freitag", color = Color.White, fontSize = 19.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    Button(onClick = { subject = subjects.firstOrNull().orEmpty(); showLessonDialog = true }) { Text("+ Stunde") }
                }
                (1..5).forEach { weekday ->
                    PlannerCard {
                        Text(listOf("", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag")[weekday], color = PlannerNavy, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        val entries = lessons.filter { it.day == weekday }.sortedBy { it.period }
                        if (entries.isEmpty()) Text("Noch keine Unterrichtsstunden eingetragen.", color = Color.DarkGray)
                        entries.forEach { lesson ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text("${lesson.start}–${lesson.end}  ·  ${lesson.subject}", color = PlannerNavy, fontWeight = FontWeight.SemiBold)
                                    Text("Stunde ${lesson.period}${if (lesson.room.isNotBlank()) " · Raum ${lesson.room}" else ""}", color = Color.DarkGray, fontSize = 12.sp)
                                }
                                TextButton(onClick = { lessons = lessons.filterNot { it.id == lesson.id } }) { Text("Entfernen") }
                            }
                            HorizontalDivider()
                        }
                    }
                }
            }
            "Aufgaben" -> {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Hausaufgaben", color = Color.White, fontSize = 19.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    Button(onClick = { title = ""; dueDate = ""; subject = subjects.firstOrNull().orEmpty(); showHomeworkDialog = true }) { Text("+ Aufgabe") }
                }
                val sorted = homework.sortedWith(compareBy<PlannerHomework> { it.done }.thenBy { it.dueDate })
                if (sorted.isEmpty()) PlannerCard { Text("Noch keine Hausaufgaben eingetragen.", color = Color.DarkGray) }
                sorted.forEach { item ->
                    PlannerCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = item.done, onCheckedChange = { checked ->
                                homework = homework.map { if (it.id == item.id) it.copy(done = checked) else it }
                            })
                            Column(Modifier.weight(1f)) {
                                Text(item.title, color = PlannerNavy, fontWeight = FontWeight.Bold)
                                Text("${item.subject} · Fällig: ${item.dueDate.ifBlank { "kein Datum" }}", color = Color.DarkGray, fontSize = 12.sp)
                            }
                            TextButton(onClick = { homework = homework.filterNot { it.id == item.id } }) { Text("Löschen") }
                        }
                        if (item.done) Text("Erledigt", color = Color(0xFF4DE1D2), fontSize = 12.sp)
                    }
                }
            }
            "Fächer" -> {
                Text("Deinen Lernstand selbst einschätzen", color = Color.White, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                Text("Passe den Regler an, wenn du deinen aktuellen Wissensstand einschätzen möchtest.", color = Color.LightGray, fontSize = 13.sp)
                subjects.forEach { name ->
                    PlannerCard {
                        val value = mastery[name] ?: 0f
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(name, color = PlannerNavy, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            Text("${value.toInt()} %", color = PlannerNavy, fontWeight = FontWeight.Bold)
                        }
                        Slider(value = value, onValueChange = { mastery = mastery + (name to it) }, valueRange = 0f..100f)
                    }
                }
            }
            "Dokumente" -> {
                PlannerCard {
                    Text("Dokumente nach Fach sortiert", color = PlannerNavy, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Text("Die vorhandenen Dokumente werden weiterhin in den jeweiligen Bereichen gespeichert. Wähle einen Bereich, um deine Inhalte zu öffnen.", color = Color.DarkGray)
                    subjects.forEach { name ->
                        Text(name, color = PlannerNavy, fontWeight = FontWeight.Bold)
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            OutlinedButton(onClick = { subject = name; onOpen("Collegeblock", name) }, modifier = Modifier.weight(1f)) { Text("Notizen", fontSize = 11.sp) }
                            OutlinedButton(onClick = { subject = name; onOpen("Schulbuch", name) }, modifier = Modifier.weight(1f)) { Text("Schulbuch", fontSize = 11.sp) }
                            OutlinedButton(onClick = { subject = name; onOpen("Arbeitsblaetter", name) }, modifier = Modifier.weight(1f)) { Text("Blätter", fontSize = 11.sp) }
                        }
                        HorizontalDivider()
                    }
                }
            }
        }
    }

    if (showHomeworkDialog) {
        AlertDialog(
            onDismissRequest = { showHomeworkDialog = false },
            title = { Text("Hausaufgabe hinzufügen") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Aufgabe") }, singleLine = true)
                    OutlinedTextField(value = dueDate, onValueChange = { dueDate = it }, label = { Text("Fälligkeit (TT.MM.JJJJ)") }, singleLine = true)
                    if (subjects.isNotEmpty()) {
                        var expanded by remember { mutableStateOf(false) }
                        Box {
                            OutlinedButton(onClick = { expanded = true }) { Text("Fach: $subject") }
                            DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                                subjects.forEach { name -> DropdownMenuItem(text = { Text(name) }, onClick = { subject = name; expanded = false }) }
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    if (title.isNotBlank()) homework = homework + PlannerHomework(UUID.randomUUID().toString(), title.trim(), subject, dueDate.trim(), false)
                    showHomeworkDialog = false
                }) { Text("Speichern") }
            },
            dismissButton = { TextButton(onClick = { showHomeworkDialog = false }) { Text("Abbrechen") } }
        )
    }

    if (showLessonDialog) {
        AlertDialog(
            onDismissRequest = { showLessonDialog = false },
            title = { Text("Unterrichtsstunde hinzufügen") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
                    var expanded by remember { mutableStateOf(false) }
                    Box {
                        OutlinedButton(onClick = { expanded = true }) { Text("Fach: $subject") }
                        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                            subjects.forEach { name -> DropdownMenuItem(text = { Text(name) }, onClick = { subject = name; expanded = false }) }
                        }
                    }
                    Text("Wochentag")
                    Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                        listOf("Mo", "Di", "Mi", "Do", "Fr").forEachIndexed { index, label ->
                            FilterChip(selected = day == index + 1, onClick = { day = index + 1 }, label = { Text(label) })
                        }
                    }
                    OutlinedTextField(value = period.toString(), onValueChange = { period = it.toIntOrNull()?.coerceIn(1, 15) ?: period }, label = { Text("Stunden-Nr.") }, singleLine = true)
                    OutlinedTextField(value = start, onValueChange = { start = it }, label = { Text("Beginn (z. B. 08:00)") }, singleLine = true)
                    OutlinedTextField(value = end, onValueChange = { end = it }, label = { Text("Ende (z. B. 08:45)") }, singleLine = true)
                    OutlinedTextField(value = room, onValueChange = { room = it }, label = { Text("Raum (optional)") }, singleLine = true)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    if (subject.isNotBlank() && start.isNotBlank() && end.isNotBlank()) {
                        lessons = lessons + PlannerLesson(UUID.randomUUID().toString(), day, period, start.trim(), end.trim(), subject, room.trim())
                    }
                    showLessonDialog = false
                }) { Text("Speichern") }
            },
            dismissButton = { TextButton(onClick = { showLessonDialog = false }) { Text("Abbrechen") } }
        )
    }
}

@Composable
private fun PlannerCard(content: @Composable ColumnScope.() -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = PlannerPaper),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp), content = content)
    }
}
