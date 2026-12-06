package com.example.schulordnerai

import android.app.Activity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

@Composable
fun CloudAccountScreen(onBack: () -> Unit, onOpenDocuments: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var createAccount by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var signedInEmail by remember { mutableStateOf(CloudSyncManager.currentUser?.email) }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val webClientId = stringResource(R.string.google_web_client_id).trim()
    val googleConfigured = webClientId.isNotBlank()
    val googleSignInLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            try {
                val account = GoogleSignIn.getSignedInAccountFromIntent(result.data)
                    .getResult(ApiException::class.java)
                val idToken = account.idToken
                    ?: error("Google hat kein ID-Token geliefert. Bitte die Web-Client-ID prüfen.")
                scope.launch {
                    busy = true
                    message = ""
                    try {
                        CloudSyncManager.signInWithGoogle(idToken)
                        signedInEmail = CloudSyncManager.currentUser?.email
                        message = "Google-Anmeldung erfolgreich."
                    } catch (e: Exception) {
                        message = e.localizedMessage ?: "Google-Anmeldung fehlgeschlagen."
                    } finally {
                        busy = false
                    }
                }
            } catch (e: Exception) {
                message = e.localizedMessage ?: "Google-Anmeldung abgebrochen oder fehlgeschlagen."
            }
        } else if (result.resultCode != Activity.RESULT_CANCELED) {
            message = "Google-Anmeldung konnte nicht gestartet werden."
        }
    }
    val navy = Color(0xFF151A30)
    val paper = Color(0xFF090B18)

    Column(
        Modifier.fillMaxSize().background(navy).verticalScroll(rememberScrollState()).padding(22.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton(onClick = onBack) { Text("← Zurück", color = Color.White) }
            Text("Cloud-Konto", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        }
        Card(colors = CardDefaults.cardColors(containerColor = paper), shape = RoundedCornerShape(18.dp)) {
            Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (signedInEmail != null) {
                    Text("Cloud verbunden", fontSize = 21.sp, fontWeight = FontWeight.Bold, color = navy)
                    Text("Angemeldet als $signedInEmail", color = Color.DarkGray)
                    Text("Dein Smartphone und Tablet verwenden dasselbe private Cloud-Konto.", color = Color.DarkGray)
                    Button(onClick = onOpenDocuments, modifier = Modifier.fillMaxWidth()) {
                        Text("Handy-Scans auf dem Tablet ansehen")
                    }
                    Button(
                        onClick = {
                            // Clear the cached Google account selection too, so the next
                            // sign-in can intentionally choose a different Google account.
                            GoogleSignIn.getClient(
                                context,
                                GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).build()
                            ).signOut()
                            CloudSyncManager.signOut()
                            signedInEmail = null
                            message = "Du wurdest abgemeldet."
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Abmelden") }
                } else {
                    Text(if (createAccount) "Cloud-Konto erstellen" else "Bei SchulOrdnerAI anmelden",
                        fontSize = 21.sp, fontWeight = FontWeight.Bold, color = navy)
                    Text("Verwende auf Tablet und Smartphone dieselbe E-Mail-Adresse und dasselbe Passwort.",
                        color = Color.DarkGray)
                    OutlinedTextField(email, { email = it }, label = { Text("E-Mail-Adresse") },
                        modifier = Modifier.fillMaxWidth(), singleLine = true)
                    OutlinedTextField(password, { password = it }, label = { Text("Passwort (mind. 6 Zeichen)") },
                        modifier = Modifier.fillMaxWidth(), singleLine = true,
                        visualTransformation = PasswordVisualTransformation())
                    Button(
                        enabled = !busy && email.contains("@") && password.length >= 6,
                        onClick = {
                            scope.launch {
                                busy = true
                                message = ""
                                try {
                                    if (createAccount) CloudSyncManager.register(email, password)
                                    else CloudSyncManager.signIn(email, password)
                                    signedInEmail = CloudSyncManager.currentUser?.email
                                    message = "Anmeldung erfolgreich."
                                } catch (e: Exception) {
                                    message = e.localizedMessage ?: "Anmeldung fehlgeschlagen."
                                } finally { busy = false }
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text(if (busy) "Bitte warten …" else if (createAccount) "Konto erstellen" else "Anmelden") }
                    TextButton(onClick = { createAccount = !createAccount; message = "" }) {
                        Text(if (createAccount) "Ich habe bereits ein Konto" else "Neues Cloud-Konto erstellen")
                    }
                    OutlinedButton(
                        enabled = !busy && googleConfigured,
                        onClick = {
                            val options = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                                .requestEmail()
                                .requestIdToken(webClientId)
                                .build()
                            googleSignInLauncher.launch(GoogleSignIn.getClient(context, options).signInIntent)
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (googleConfigured) "Mit Google anmelden" else "Google-Anmeldung – Einrichtung erforderlich")
                    }
                    if (!googleConfigured) {
                        Text(
                            "Für Google-Anmeldung fehlt noch die Web-Client-ID aus Firebase Console. " +
                                "Bis dahin bleibt die E-Mail-Anmeldung verfügbar.",
                            color = Color(0xFF8A4B18), fontSize = 12.sp
                        )
                    }
                }
                if (message.isNotBlank()) Text(message, color = if (message.contains("erfolgreich")) Color(0xFF4DE1D2) else Color(0xFF9A3434))
            }
        }
        Text("Hinweis: Für die Synchronisierung müssen Firebase Authentication, Firestore und Storage eingerichtet sein. Melde dich auf Smartphone und Tablet mit demselben Konto an.",
            color = Color(0xFFD0D9E2), fontSize = 13.sp)
    }
}
