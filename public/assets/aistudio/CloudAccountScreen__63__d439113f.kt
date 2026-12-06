package com.example.schulordnerai.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.schulordnerai.SupabaseAuth
import kotlinx.coroutines.launch

@Composable
fun CloudAccountScreen(
    onBack: () -> Unit,
    onOpenDocuments: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var loggedIn by remember {
        mutableStateOf(SupabaseAuth.currentUser(context) != null)
    }
    var userEmail by remember {
        mutableStateOf(SupabaseAuth.currentUser(context)?.email ?: "")
    }

    var message by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }

    fun showResult(result: Result<String>) {
        result.onSuccess {
            message = it
            val user = SupabaseAuth.currentUser(context)
            loggedIn = user != null
            userEmail = user?.email ?: ""
        }.onFailure {
            message = it.message ?: "Ein unbekannter Fehler ist aufgetreten."
        }
        loading = false
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "☁️ SchulOrdner Cloud",
            style = MaterialTheme.typography.headlineMedium
        )

        Text(
            text = "Deine Schulunterlagen sicher in deiner Cloud speichern.",
            style = MaterialTheme.typography.bodyMedium
        )

        if (loggedIn) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                )
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = "Du bist angemeldet.",
                        style = MaterialTheme.typography.titleLarge
                    )

                    Text(text = userEmail)

                    Button(
                        onClick = onOpenDocuments,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Meine Cloud-Dokumente öffnen")
                    }

                    OutlinedButton(
                        onClick = {
                            loading = true
                            scope.launch {
                                showResult(
                                    SupabaseAuth.signOut(context)
                                )
                            }
                        },
                        enabled = !loading,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Abmelden")
                    }
                }
            }
        } else {
            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("E-Mail-Adresse") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Email
                ),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Passwort") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Password
                ),
                modifier = Modifier.fillMaxWidth()
            )

            Button(
                onClick = {
                    loading = true
                    message = ""

                    scope.launch {
                        showResult(
                            SupabaseAuth.signIn(
                                context,
                                email,
                                password
                            )
                        )
                    }
                },
                enabled = !loading,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Anmelden")
            }

            OutlinedButton(
                onClick = {
                    loading = true
                    message = ""

                    scope.launch {
                        showResult(
                            SupabaseAuth.signUp(
                                context,
                                email,
                                password
                            )
                        )
                    }
                },
                enabled = !loading,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Neues Konto erstellen")
            }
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

        Spacer(modifier = Modifier.height(8.dp))

        OutlinedButton(
            onClick = onBack,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Zurück")
        }
    }
}