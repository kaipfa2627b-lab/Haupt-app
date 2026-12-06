package com.example.schulordnerai.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.schulordnerai.LearningHistoryEntry
import com.example.schulordnerai.data.models.BookPage
import com.example.schulordnerai.data.models.DashboardSearchResult
import com.example.schulordnerai.data.models.Subject
import com.example.schulordnerai.data.models.Worksheet

private val Navy = Color(0xFF090B18)
private val Navy2 = Color(0xFF11162B)
private val Panel = Color(0xFF151A30)
private val Panel2 = Color(0xFF242B4A)
private val Cyan = Color(0xFF4DE1D2)
private val Blue = Color(0xFF8B7CFF)
private val Purple = Color(0xFFC084FC)
private val Muted = Color(0xFFB4BCD3)
private val White = Color(0xFFF4F2FF)
private val Line = Color(0x334DE1D2)

@Composable
fun DashboardScreen(
    subjects: List<Subject>,
    selectedSubject: String,
    notesBySubject: Map<String, List<String>>,
    bookPagesBySubject: Map<String, List<BookPage>>,
    worksheetsBySubject: Map<String, List<Worksheet>>,
    history: List<LearningHistoryEntry>,
    onOpen: (screen: String, subject: String, searchTerm: String, pageIndex: Int) -> Unit
) {
    var query by remember { mutableStateOf("") }
    val totalNotes = notesBySubject.values.sumOf { it.size }
    val totalBookPages = bookPagesBySubject.values.sumOf { it.size }
    val totalWorksheets = worksheetsBySubject.values.sumOf { it.size }
    val recent = history.sortedByDescending { it.createdAt }.take(3)
    val results = remember(query, subjects, notesBySubject, bookPagesBySubject, worksheetsBySubject, history) {
        val found = mutableListOf<DashboardSearchResult>()
        val term = query.trim()
        if (term.isNotBlank()) {
            subjects.filter { it.name.contains(term, true) }.forEach { found.add(DashboardSearchResult("Fach", it.name, it.name, "Ordner", searchTerm = it.name)) }
            notesBySubject.forEach { (subject, pages) -> pages.forEachIndexed { index, value ->
                if (value.contains(term, true)) found.add(DashboardSearchResult("Notiz", "Notizseite ${index + 1}", subject, "Collegeblock", searchTerm = term, pageIndex = index))
            } }
            bookPagesBySubject.forEach { (subject, pages) -> pages.filter { it.title.contains(term, true) || it.text.contains(term, true) }.forEach {
                found.add(DashboardSearchResult("Schulbuch", it.title, subject, "Schulbuch", searchTerm = it.title))
            } }
            worksheetsBySubject.forEach { (subject, pages) -> pages.filter { it.title.contains(term, true) || it.text.contains(term, true) || it.solution.contains(term, true) }.forEach {
                found.add(DashboardSearchResult("Arbeitsblatt", it.title, subject, "Arbeitsblaetter", searchTerm = it.title))
            } }
            history.filter { it.title.contains(term, true) || it.task.contains(term, true) || it.explanation.contains(term, true) || it.subject.contains(term, true) }.forEach {
                found.add(DashboardSearchResult("Lernverlauf", it.title, it.subject, "Lernhistorie", searchTerm = it.title))
            }
        }
        found.take(20)
    }

    Scaffold(
        containerColor = Navy,
        bottomBar = {
            NavigationBar(containerColor = Navy2, tonalElevation = 0.dp) {
                NavigationBarItem(selected = true, onClick = { onOpen("Dashboard", selectedSubject, "", 0) }, icon = { Text("⌂", fontSize = 21.sp, color = Cyan) }, label = { Text("Start", color = White) })
                NavigationBarItem(selected = false, onClick = { onOpen("Ordner", selectedSubject, "", 0) }, icon = { Text("▤", fontSize = 19.sp, color = Muted) }, label = { Text("Ordner", color = Muted) })
                NavigationBarItem(selected = false, onClick = { onOpen("Lernzentrum", selectedSubject, "", 0) }, icon = { Text("✧", fontSize = 20.sp, color = Muted) }, label = { Text("Lernen", color = Muted) })
                NavigationBarItem(selected = false, onClick = { onOpen("Schulplaner", selectedSubject, "", 0) }, icon = { Text("▦", fontSize = 19.sp, color = Muted) }, label = { Text("Planer", color = Muted) })
                NavigationBarItem(selected = false, onClick = { onOpen("Lernhistorie", selectedSubject, "", 0) }, icon = { Text("◷", fontSize = 20.sp, color = Muted) }, label = { Text("Verlauf", color = Muted) })
            }
        }
    ) { insets ->
        BoxWithConstraints(Modifier.fillMaxSize().padding(insets)) {
            val wide = maxWidth >= 700.dp
            val horizontal = if (wide) 34.dp else 20.dp
            Column(
                Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = horizontal, vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(46.dp).clip(RoundedCornerShape(15.dp)).background(Blue), contentAlignment = Alignment.Center) {
                        Text("S", color = Navy, fontWeight = FontWeight.Black, fontSize = 25.sp)
                    }
                    Column(Modifier.weight(1f).padding(start = 11.dp)) {
                        Text("SCHULORDNER AI", color = Cyan, fontSize = 13.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.1.sp)
                        Text("Dein PFA-Lernworkspace · NRW", color = Muted, fontSize = 12.sp)
                    }
                    Surface(color = Panel2, shape = CircleShape) {
                        Text("●", color = Cyan, fontSize = 10.sp, modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp))
                    }
                }

                Card(shape = RoundedCornerShape(28.dp), colors = CardDefaults.cardColors(containerColor = Panel), modifier = Modifier.fillMaxWidth()) {
                    Box(Modifier.padding(if (wide) 30.dp else 23.dp)) {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Surface(color = Purple.copy(alpha = .2f), shape = RoundedCornerShape(30.dp)) {
                                Text("PFLEGEFACHASSISTENZ  ·  DEIN LERNPLATZ", Modifier.padding(horizontal = 12.dp, vertical = 7.dp), color = Purple, fontSize = 9.sp, fontWeight = FontWeight.Bold, letterSpacing = .8.sp)
                            }
                            Text("Sicher lernen.\nGut vorbereitet sein.", color = White, fontSize = if (wide) 35.sp else 30.sp, lineHeight = if (wide) 41.sp else 36.sp, fontWeight = FontWeight.ExtraBold)
                            Text("Unterlagen, Pflegias-Inhalte und Lernhilfen an einem Ort.", color = Muted, fontSize = 13.sp, lineHeight = 19.sp)
                            Row(horizontalArrangement = Arrangement.spacedBy(9.dp)) {
                                Button(onClick = { onOpen("PflegiasBibliothek", selectedSubject, "", 0) }, colors = ButtonDefaults.buttonColors(containerColor = Blue, contentColor = Navy), shape = RoundedCornerShape(14.dp)) {
                                    Text("▣  Pflegias öffnen", fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(onClick = { onOpen("Scanner", selectedSubject, "", 0) }, shape = RoundedCornerShape(14.dp)) {
                                    Text("＋ Scannen", color = Cyan)
                                }
                            }
                        }
                    }
                }

                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OverviewMetric("$totalWorksheets", "Arbeitsblätter", "▤", Modifier.weight(1f))
                    OverviewMetric("$totalBookPages", "Buchseiten", "▣", Modifier.weight(1f))
                    OverviewMetric("$totalNotes", "Notizen", "✎", Modifier.weight(1f))
                }

                Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    SectionHeading("Schnellzugriff", "Die wichtigsten Bereiche")
                    val features = listOf(
                        Triple("▣", "Pflegias-Bibliothek", "Buch und Fachwissen") to "PflegiasBibliothek",
                        Triple("✧", "KI-Lernassistent", "Erklären und verstehen") to "Lernzentrum",
                        Triple("▤", "Arbeitsblätter", "Aufgaben und Lösungen") to "Arbeitsblaetter",
                        Triple("⌁", "Schulbuch & Notizen", "Eigene Unterlagen") to "Ordner",
                        Triple("▦", "Schulplaner", "Termine und Lernziele") to "Schulplaner",
                        Triple("◷", "Lernfortschritt", "Deine Lernhistorie") to "Lernhistorie"
                    )
                    val columns = if (wide) 3 else 2
                    features.chunked(columns).forEach { row ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            row.forEach { (data, destination) ->
                                FeatureTile(data.first, data.second, data.third, Modifier.weight(1f)) { onOpen(destination, selectedSubject, "", 0) }
                            }
                            if (row.size < columns) repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                        }
                    }
                }

                Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = Panel)) {
                    Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        SectionHeading("Suche", "Finde Inhalte in deinen Unterlagen")
                        OutlinedTextField(
                            value = query, onValueChange = { query = it }, modifier = Modifier.fillMaxWidth(), singleLine = true,
                            shape = RoundedCornerShape(15.dp), placeholder = { Text("Begriff, Thema oder CE suchen …", color = Muted) },
                            textStyle = androidx.compose.ui.text.TextStyle(color = White),
                            leadingIcon = { Text("⌕", color = Cyan, fontSize = 23.sp) },
                            trailingIcon = { if (query.isNotBlank()) TextButton(onClick = { query = "" }) { Text("Leeren", color = Cyan) } }
                        )
                        if (query.isNotBlank()) {
                            Text("${results.size} Treffer", color = Muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            if (results.isEmpty()) Text("Keine passenden Inhalte gefunden.", color = Muted)
                            results.forEach { item ->
                                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp)).background(Navy2).clickable { onOpen(item.destination, item.subject, item.searchTerm, item.pageIndex) }.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text(item.title, color = White, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text("${item.category} · ${item.subject}", color = Muted, fontSize = 11.sp)
                                    }
                                    Text("›", color = Cyan, fontSize = 23.sp)
                                }
                            }
                        }
                    }
                }

                Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = Panel)) {
                    Column(Modifier.fillMaxWidth().padding(17.dp), verticalArrangement = Arrangement.spacedBy(11.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) { Text("Zuletzt gelernt", color = White, fontSize = 17.sp, fontWeight = FontWeight.Bold); Text("Deine letzten Aktivitäten", color = Muted, fontSize = 11.sp) }
                            TextButton(onClick = { onOpen("Lernhistorie", selectedSubject, "", 0) }) { Text("Alle", color = Cyan) }
                        }
                        if (recent.isEmpty()) Text("Deine Lernaktivitäten erscheinen hier, sobald du Aufgaben bearbeitet hast.", color = Muted, fontSize = 13.sp)
                        recent.forEach { entry ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(Navy2), contentAlignment = Alignment.Center) { Text("✓", color = Cyan, fontWeight = FontWeight.Bold) }
                                Column(Modifier.weight(1f).padding(start = 10.dp)) {
                                    Text(entry.title, color = White, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(entry.subject, color = Muted, fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = { onOpen("Datensicherung", selectedSubject, "", 0) }, modifier = Modifier.weight(1f), shape = RoundedCornerShape(14.dp)) { Text("↥  Backup", color = Cyan) }
                    OutlinedButton(onClick = { onOpen("CloudDokumente", selectedSubject, "", 0) }, modifier = Modifier.weight(1f), shape = RoundedCornerShape(14.dp)) { Text("☁  Handy-Scans", color = Cyan) }
                }
                Spacer(Modifier.height(8.dp))
            }
        }
    }
}

@Composable
private fun SectionHeading(title: String, subtitle: String) {
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(title, color = White, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        Text(subtitle, color = Muted, fontSize = 11.sp)
    }
}

@Composable
private fun OverviewMetric(value: String, label: String, icon: String, modifier: Modifier = Modifier) {
    Card(modifier, shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = Panel)) {
        Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(icon, color = Cyan, fontSize = 17.sp)
            Text(value, color = White, fontSize = 23.sp, fontWeight = FontWeight.ExtraBold)
            Text(label, color = Muted, fontSize = 10.sp, maxLines = 1)
        }
    }
}

@Composable
private fun FeatureTile(icon: String, title: String, subtitle: String, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Card(modifier = modifier.heightIn(min = 124.dp).clickable(onClick = onClick), shape = RoundedCornerShape(19.dp), colors = CardDefaults.cardColors(containerColor = Panel)) {
        Column(Modifier.fillMaxWidth().padding(13.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
            Box(Modifier.size(35.dp).clip(RoundedCornerShape(11.dp)).background(Navy2), contentAlignment = Alignment.Center) { Text(icon, color = Cyan, fontSize = 19.sp, fontWeight = FontWeight.Bold) }
            Text(title, color = White, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, color = Muted, fontSize = 10.sp, maxLines = 2)
        }
    }
}
