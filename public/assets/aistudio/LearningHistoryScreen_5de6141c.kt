package com.example.schulordnerai

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun LearningHistoryScreen(
    entries: List<LearningHistoryEntry>,
    onBack: () -> Unit,
    onOpen: (LearningHistoryEntry) -> Unit,
    onToggleFavorite: (Long) -> Unit,
    onDelete: (Long) -> Unit
) {
    var searchText by remember { mutableStateOf("") }
    var selectedSubject by remember { mutableStateOf("Alle Fächer") }
    var favoritesOnly by remember { mutableStateOf(false) }
    var expanded by remember { mutableStateOf(false) }

    val subjects = listOf("Alle Fächer") +
            entries.map { it.subject }.distinct().sorted()

    val filteredEntries = entries.filter { entry ->

        val matchesSearch =
            entry.title.contains(searchText, ignoreCase = true) ||
                    entry.task.contains(searchText, ignoreCase = true) ||
                    entry.explanation.contains(searchText, ignoreCase = true)

        val matchesSubject =
            selectedSubject == "Alle Fächer" ||
                    entry.subject == selectedSubject

        val matchesFavorite =
            !favoritesOnly || entry.favorite

        matchesSearch && matchesSubject && matchesFavorite
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {

            Text(
                text = "📚 Lernhistorie",
                style = MaterialTheme.typography.headlineSmall
            )

            TextButton(onClick = onBack) {
                Text("Zurück")
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        OutlinedTextField(
            value = searchText,
            onValueChange = { searchText = it },
            modifier = Modifier.fillMaxWidth(),
            label = { Text("Lernaufgaben suchen") },
            singleLine = true
        )

        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "Fach auswählen",
            style = MaterialTheme.typography.titleMedium
        )

        Spacer(modifier = Modifier.height(6.dp))

        Box(
            modifier = Modifier.fillMaxWidth()
        ) {

            OutlinedButton(
                onClick = { expanded = true },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(selectedSubject)
            }

            DropdownMenu(
                expanded = expanded,
                onDismissRequest = { expanded = false }
            ) {

                subjects.forEach { subject ->

                    DropdownMenuItem(
                        text = { Text(subject) },
                        onClick = {
                            selectedSubject = subject
                            expanded = false
                        }
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        FilterChip(
            selected = favoritesOnly,
            onClick = {
                favoritesOnly = !favoritesOnly
            },
            label = {
                Text(
                    if (favoritesOnly) {
                        "★ Nur Favoriten"
                    } else {
                        "☆ Alle Lernaufgaben"
                    }
                )
            }
        )

        Spacer(modifier = Modifier.height(12.dp))

        HorizontalDivider()

        Spacer(modifier = Modifier.height(8.dp))

        if (filteredEntries.isEmpty()) {

            Text(
                text = "Noch keine passenden Lernaufgaben vorhanden.",
                modifier = Modifier.padding(16.dp),
                style = MaterialTheme.typography.bodyLarge
            )

        } else {

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {

                items(
                    items = filteredEntries,
                    key = { it.id }
                ) { entry ->

                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.surface
                        )
                    ) {

                        Column(
                            modifier = Modifier.padding(14.dp)
                        ) {

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {

                                Column(
                                    modifier = Modifier.weight(1f)
                                ) {

                                    Text(
                                        text = entry.title,
                                        style = MaterialTheme.typography.titleMedium
                                    )

                                    Text(
                                        text = entry.subject,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }

                                TextButton(
                                    onClick = {
                                        onToggleFavorite(entry.id)
                                    }
                                ) {

                                    Text(
                                        if (entry.favorite) "★" else "☆"
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(6.dp))

                            Text(
                                text = "Aufgabe: ${entry.task}",
                                maxLines = 3,
                                style = MaterialTheme.typography.bodyMedium
                            )

                            Spacer(modifier = Modifier.height(6.dp))

                            Text(
                                text = SimpleDateFormat(
                                    "dd.MM.yyyy – HH:mm",
                                    Locale.GERMANY
                                ).format(Date(entry.createdAt)),
                                style = MaterialTheme.typography.labelSmall
                            )

                            Spacer(modifier = Modifier.height(10.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {

                                Button(
                                    onClick = {
                                        onOpen(entry)
                                    },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("Öffnen")
                                }

                                OutlinedButton(
                                    onClick = {
                                        onDelete(entry.id)
                                    }
                                ) {
                                    Text("Löschen")
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}