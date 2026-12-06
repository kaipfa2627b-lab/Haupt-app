package com.example.schulordnerai.launcher

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.InsertDriveFile
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.documentfile.provider.DocumentFile

@Composable
fun LauncherFileManager() {
    val context = LocalContext.current
    var rootUri by remember { mutableStateOf<Uri?>(null) }
    var current by remember { mutableStateOf<DocumentFile?>(null) }
    var entries by remember { mutableStateOf(emptyList<DocumentFile>()) }
    var error by remember { mutableStateOf<String?>(null) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
        if (uri != null) {
            runCatching {
                context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                rootUri = uri
                current = DocumentFile.fromTreeUri(context, uri)
                error = null
            }.onFailure { error = "Ordnerzugriff konnte nicht gespeichert werden: ${it.localizedMessage}" }
        }
    }
    fun refresh(folder: DocumentFile?) {
        current = folder
        entries = folder?.listFiles()?.sortedWith(compareBy<DocumentFile> { !it.isDirectory }.thenBy { it.name?.lowercase().orEmpty() })?.toList().orEmpty()
    }
    LaunchedEffect(rootUri) { if (rootUri != null) refresh(DocumentFile.fromTreeUri(context, rootUri!!)) }

    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            Column(Modifier.weight(1f)) {
                Text("DATEIMANAGER", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text(current?.name ?: "Wähle einen Ordner aus", style = MaterialTheme.typography.bodySmall)
            }
            IconButton(onClick = { refresh(current) }, enabled = current != null) { Icon(Icons.Default.Refresh, "Aktualisieren") }
            Button(onClick = { picker.launch(rootUri) }) { Icon(Icons.Default.FolderOpen, null); Spacer(Modifier.width(6.dp)); Text(if (rootUri == null) "Ordner wählen" else "Ordner wechseln") }
        }
        if (current != null && current?.uri != rootUri) {
            TextButton(onClick = { refresh(current?.parentFile) }) { Icon(Icons.Default.ArrowBack, null); Text("Übergeordneter Ordner") }
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        if (rootUri == null) {
            Text("Wähle einen Ordner wie 'Dokumente' oder 'SchulOrdner'. Der Zugriff bleibt auf den von dir ausgewählten Ordner beschränkt.", style = MaterialTheme.typography.bodyMedium)
        } else if (entries.isEmpty()) {
            Text("Dieser Ordner ist leer oder Android hat keinen Zugriff auf seinen Inhalt.")
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                items(entries, key = { it.uri.toString() }) { file ->
                    ListItem(
                        headlineContent = { Text(file.name ?: "Unbenannt") },
                        supportingContent = { Text(if (file.isDirectory) "Ordner" else file.type ?: "Datei") },
                        leadingContent = { Icon(if (file.isDirectory) Icons.Default.Folder else Icons.Default.InsertDriveFile, null) },
                        modifier = Modifier.clickable {
                            if (file.isDirectory) refresh(file) else runCatching {
                                val intent = Intent(Intent.ACTION_VIEW).setDataAndType(file.uri, file.type ?: "*/*")
                                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                context.startActivity(intent)
                            }.onFailure { error = "Keine passende App zum Öffnen gefunden." }
                        }
                    )
                    HorizontalDivider()
                }
            }
        }
    }
}
