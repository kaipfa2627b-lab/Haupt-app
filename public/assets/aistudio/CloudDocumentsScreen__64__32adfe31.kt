package com.example.schulordnerai.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.example.schulordnerai.BackupManager
import com.example.schulordnerai.SupabaseFileStorage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun CloudDocumentsScreen(
    onBack: () -> Unit
) {

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var files by remember {
        mutableStateOf<List<SupabaseFileStorage.CloudFile>>(emptyList())
    }

    var message by remember {
        mutableStateOf("")
    }

    var loading by remember {
        mutableStateOf(false)
    }

    var selectedBackup by remember {
        mutableStateOf<SupabaseFileStorage.CloudFile?>(null)
    }

    var showRestoreDialog by remember {
        mutableStateOf(false)
    }

    fun refreshCloud() {
        scope.launch {
            loading = true

            val result = SupabaseFileStorage.listFiles(context)

            result.onSuccess {
                files = it
                message = "Cloud erfolgreich aktualisiert."
            }.onFailure {
                message = it.message
                    ?: "Cloud-Dateien konnten nicht geladen werden."
            }

            loading = false
        }
    }

    fun createCloudBackup() {
        scope.launch {

            loading = true
            message = "Backup wird erstellt ..."

            val result = runCatching {

                val backupBytes = withContext(Dispatchers.IO) {

                    val output = ByteArrayOutputStream()

                    BackupManager.export(
                        context,
                        output
                    )

                    output.toByteArray()
                }

                val timestamp = SimpleDateFormat(
                    "yyyyMMdd_HHmmss",
                    Locale.GERMANY
                ).format(Date())

                val fileName =
                    "SchulOrdner_Backup_$timestamp.zip"

                val uploadResult = SupabaseFileStorage.uploadBytes(
                    context = context,
                    bytes = backupBytes,
                    fileName = fileName,
                    contentType = "application/zip"
                )

                uploadResult.getOrThrow()
            }

            result.onSuccess {
                message = "Vollständiges Backup erfolgreich hochgeladen."

                val refreshResult =
                    SupabaseFileStorage.listFiles(context)

                refreshResult.onSuccess {
                    files = it
                }
            }.onFailure {
                message = "Backup fehlgeschlagen: ${
                    it.message ?: "Unbekannter Fehler"
                }"
            }

            loading = false
        }
    }

    fun restoreCloudBackup(file: SupabaseFileStorage.CloudFile) {
        scope.launch {

            loading = true
            message = "Backup wird heruntergeladen ..."

            val result = runCatching {

                val bytes = SupabaseFileStorage.download(
                    context = context,
                    path = file.path
                ).getOrThrow()

                withContext(Dispatchers.IO) {

                    BackupManager.restore(
                        context,
                        ByteArrayInputStream(bytes)
                    )
                }
            }

            result.onSuccess {
                message = "Wiederherstellung abgeschlossen: $it Dateien. Bitte schließe die App vollständig und starte sie neu."
            }.onFailure {
                message = "Wiederherstellung fehlgeschlagen: ${
                    it.message ?: "Unbekannter Fehler"
                }"
            }

            loading = false
            selectedBackup = null
            showRestoreDialog = false
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {

        Text(
            text = "☁️ Meine SchulOrdner Cloud",
            style = MaterialTheme.typography.headlineMedium
        )

        Text(
            text = "Sichere deine Schulunterlagen und stelle sie bei Bedarf wieder her."
        )

        Button(
            onClick = {
                createCloudBackup()
            },
            enabled = !loading,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("☁️ Vollständiges Backup erstellen")
        }

        OutlinedButton(
            onClick = {
                refreshCloud()
            },
            enabled = !loading,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Cloud aktualisieren")
        }

        if (loading) {
            CircularProgressIndicator()
        }

        if (message.isNotBlank()) {
            Text(
                text = message,
                color = MaterialTheme.colorScheme.primary,
                style = MaterialTheme.typography.bodyMedium
            )
        }

        Text(
            text = "Meine Backups (${files.size})",
            style = MaterialTheme.typography.titleLarge
        )

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {

            items(files) { file ->

                Card(
                    modifier = Modifier.fillMaxWidth()
                ) {

                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {

                        Text(
                            text = file.name,
                            style = MaterialTheme.typography.titleMedium
                        )

                        OutlinedButton(
                            onClick = {
                                selectedBackup = file
                                showRestoreDialog = true
                            },
                            enabled = !loading,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Backup wiederherstellen")
                        }
                    }
                }
            }
        }

        Spacer(
            modifier = Modifier.height(4.dp)
        )

        OutlinedButton(
            onClick = onBack,
            enabled = !loading,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Zurück")
        }
    }

    LaunchedEffect(Unit) {
        refreshCloud()
    }

    if (showRestoreDialog && selectedBackup != null) {

        AlertDialog(
            onDismissRequest = {
                showRestoreDialog = false
                selectedBackup = null
            },
            title = {
                Text("Backup wiederherstellen?")
            },
            text = {
                Text(
                    "Die lokalen SchulOrdner-Daten werden durch das ausgewählte Backup ersetzt. Möchtest du fortfahren?"
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        selectedBackup?.let {
                            restoreCloudBackup(it)
                        }
                    }
                ) {
                    Text("Wiederherstellen")
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        showRestoreDialog = false
                        selectedBackup = null
                    }
                ) {
                    Text("Abbrechen")
                }
            }
        )
    }
}