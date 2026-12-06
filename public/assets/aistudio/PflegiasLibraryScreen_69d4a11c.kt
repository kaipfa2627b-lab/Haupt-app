package com.example.schulordnerai.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONArray
import org.json.JSONObject

private data class PflegiasDocument(val id: String, val name: String, val uri: String, val ce: String)

@Composable
fun PflegiasLibraryScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    // Recreate this screen's state when the active Firebase account changes.
    val accountScope = com.example.schulordnerai.AccountDataStore.currentUid() ?: "guest"
    val prefs = remember(context, accountScope) {
        com.example.schulordnerai.AccountDataStore.preferences(context, "PflegiasLibrary")
    }
    var documents by remember(accountScope) {
        mutableStateOf(loadPflegiasDocuments(prefs.getString("documents", "[]") ?: "[]"))
    }
    var selectedCe by remember { mutableStateOf("Noch nicht zugeordnet") }
    var pendingUri by remember { mutableStateOf<Uri?>(null) }
    var pendingName by remember { mutableStateOf("") }
    var showMetadataDialog by remember { mutableStateOf(false) }
    var ceInput by remember { mutableStateOf("") }

    fun persist(items: List<PflegiasDocument>) {
        documents = items
        prefs.edit().putString("documents", JSONArray().apply {
            items.forEach { doc -> put(JSONObject().apply {
                put("id", doc.id); put("name", doc.name); put("uri", doc.uri); put("ce", doc.ce)
            }) }
        }.toString()).apply()
    }

    val pdfPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            try { context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (_: Exception) { }
            pendingUri = uri
            pendingName = uri.lastPathSegment?.substringAfterLast('/')?.takeIf { it.isNotBlank() } ?: "Pflegias-PDF"
            ceInput = ""
            showMetadataDialog = true
        }
    }

    Scaffold(containerColor = Color(0xFF090B18), topBar = {
        Row(Modifier.fillMaxWidth().background(Color.White).padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("‹", fontSize = 28.sp, color = Color(0xFFB4BCD3), modifier = Modifier.clickable { onBack() }.padding(end = 12.dp))
            Column {
                Text("PFLEGIAS-BIBLIOTHEK", fontSize = 11.sp, color = Color(0xFF929BB8), fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                Text("Pflegefachassistenz · Fachkunde", fontSize = 18.sp, color = Color(0xFFF4F2FF), fontWeight = FontWeight.Bold)
            }
        }
    }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = Color(0xFF242B4A))) {
                Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    Text("Dein digitales Fachbuch", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    Text("Hier kannst du deine rechtmäßig verfügbaren Pflegias-PDFs und später einzelne Buchauszüge sammeln. Die Inhalte bleiben zunächst lokal auf deinem Gerät.", color = Color.White.copy(alpha = .88f), fontSize = 13.sp, lineHeight = 19.sp)
                    Button(onClick = { pdfPicker.launch(arrayOf("application/pdf")) }, colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFE2B77C)), shape = RoundedCornerShape(13.dp)) {
                        Text("＋  PDF auswählen", color = Color(0xFF151A30), fontWeight = FontWeight.Bold)
                    }
                }
            }
            Text("Dokumente (${documents.size})", color = Color(0xFFF4F2FF), fontSize = 19.sp, fontWeight = FontWeight.Bold)
            if (documents.isEmpty()) {
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(18.dp)) {
                    Column(Modifier.fillMaxWidth().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("📚", fontSize = 34.sp)
                        Text("Noch kein Buch importiert", color = Color(0xFFF4F2FF), fontWeight = FontWeight.Bold)
                        Text("Sobald du die PDF hast, wählst du sie hier aus. Danach bereiten wir Inhaltsverzeichnis, Seiten und CE-Zuordnung vor.", color = Color(0xFF929BB8), fontSize = 13.sp, lineHeight = 18.sp)
                    }
                }
            }
            documents.forEach { doc ->
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(17.dp)) {
                    Column(Modifier.fillMaxWidth().padding(15.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                        Text(doc.name, color = Color(0xFFF4F2FF), fontWeight = FontWeight.Bold)
                        Text("CE: ${doc.ce}", color = Color(0xFF929BB8), fontSize = 12.sp)
                        Text("PDF lokal verknüpft · Inhaltsextraktion folgt nach Importprüfung", color = Color(0xFF929BB8), fontSize = 11.sp)
                        TextButton(onClick = { persist(documents.filterNot { it.id == doc.id }) }) { Text("Aus Bibliothek entfernen", color = Color(0xFFB34343)) }
                    }
                }
            }
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(18.dp)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                    Text("Was die Bibliothek anschließend kann", color = Color(0xFFF4F2FF), fontWeight = FontWeight.Bold)
                    listOf("Inhaltsverzeichnis und Kapitel erkennen", "Buchseiten durchsuchbar machen", "Kapitel und Inhalte den CE zuordnen", "Lernzettel, Karteikarten und Übungsfragen erstellen", "Buchstellen und Seitenzahlen als Quellen anzeigen", "Zusätzliche Internet-Erklärungen separat kennzeichnen").forEach {
                        Row(verticalAlignment = Alignment.Top) { Text("✓", color = Color(0xFF3B8A68), fontWeight = FontWeight.Bold, modifier = Modifier.padding(end = 8.dp)); Text(it, color = Color(0xFF45536D), fontSize = 13.sp) }
                    }
                }
            }
            Text("Hinweis: Importiere nur Dateien, die du rechtmäßig digital nutzen darfst. Ein geschütztes Buch wird nicht automatisch in eine frei teilbare PDF umgewandelt.", color = Color(0xFF8A6570), fontSize = 11.sp, lineHeight = 16.sp)
        }
    }

    if (showMetadataDialog) {
        AlertDialog(onDismissRequest = { showMetadataDialog = false }, title = { Text("Buch hinzufügen") }, text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(pendingName, fontSize = 13.sp)
                OutlinedTextField(value = ceInput, onValueChange = { ceInput = it }, label = { Text("CE / Kapitel (optional)") }, placeholder = { Text("z. B. CE 01 oder Inhaltsverzeichnis") }, singleLine = true)
            }
        }, confirmButton = { TextButton(onClick = {
            val uri = pendingUri
            if (uri != null) {
                val id = java.util.UUID.randomUUID().toString()
                persist(documents + PflegiasDocument(id, pendingName, uri.toString(), ceInput.ifBlank { "Noch nicht zugeordnet" }))
            }
            showMetadataDialog = false
        }) { Text("Hinzufügen") } }, dismissButton = { TextButton(onClick = { showMetadataDialog = false }) { Text("Abbrechen") } })
    }
}

private fun loadPflegiasDocuments(raw: String): List<PflegiasDocument> = try {
    val array = JSONArray(raw)
    (0 until array.length()).map { i ->
        val item = array.getJSONObject(i)
        PflegiasDocument(item.optString("id"), item.optString("name"), item.optString("uri"), item.optString("ce", "Noch nicht zugeordnet"))
    }
} catch (_: Exception) { emptyList() }
