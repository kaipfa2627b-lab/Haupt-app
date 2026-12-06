package com.example.schulordnerai.phone

import android.app.Activity
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.compose.ui.res.stringResource
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.firebase.auth.GoogleAuthProvider
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout
import kotlinx.coroutines.tasks.await
import java.util.UUID

class PhoneMainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val scheme = lightColorScheme(
                primary = Color(0xFF167A68), secondary = Color(0xFF68A98B),
                background = Color(0xFFF3F7F4), surface = Color.White,
                onSurface = Color(0xFF142B2A), onBackground = Color(0xFF142B2A)
            )
            MaterialTheme(colorScheme = scheme, shapes = Shapes(
                small = RoundedCornerShape(12.dp), medium = RoundedCornerShape(18.dp), large = RoundedCornerShape(24.dp)
            )) { PhoneScannerScreen() }
        }
    }
}

@Composable
private fun PhoneScannerScreen() {
    val context = androidx.compose.ui.platform.LocalContext.current
    val auth = remember { FirebaseAuth.getInstance() }
    val db = remember { FirebaseFirestore.getInstance() }
    val scope = rememberCoroutineScope()

    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var userEmail by remember { mutableStateOf(auth.currentUser?.email.orEmpty()) }
    var status by remember { mutableStateOf("Melde dich mit demselben SchulOrdnerAI-Konto wie auf dem Tablet an.") }
    var busy by remember { mutableStateOf(false) }
    val webClientId = stringResource(R.string.google_web_client_id).trim()
    val googleConfigured = webClientId.isNotBlank()
    val googleSignInLauncher = rememberLauncherForActivityResult(
        StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            try {
                val account = GoogleSignIn.getSignedInAccountFromIntent(result.data)
                    .getResult(ApiException::class.java)
                val idToken = account.idToken
                    ?: error("Google hat kein ID-Token geliefert. Bitte die Web-Client-ID prüfen.")
                scope.launch {
                    busy = true
                    runCatching {
                        val credential = GoogleAuthProvider.getCredential(idToken, null)
                        auth.signInWithCredential(credential).await()
                        auth.currentUser?.email.orEmpty()
                    }.onSuccess {
                        userEmail = it
                        status = "Mit Google angemeldet. Du kannst jetzt scannen."
                    }.onFailure {
                        status = "Google-Anmeldung fehlgeschlagen: ${it.localizedMessage}"
                    }
                    busy = false
                }
            } catch (e: Exception) {
                status = "Google-Anmeldung fehlgeschlagen: ${e.localizedMessage}"
            }
        }
    }

    val scanner = remember {
        GmsDocumentScanning.getClient(
            GmsDocumentScannerOptions.Builder()
                .setGalleryImportAllowed(true)
                .setPageLimit(20)
                .setResultFormats(
                    GmsDocumentScannerOptions.RESULT_FORMAT_JPEG,
                    GmsDocumentScannerOptions.RESULT_FORMAT_PDF
                )
                .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL)
                .build()
        )
    }

    val scanLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartIntentSenderForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val scan = GmsDocumentScanningResult.fromActivityResultIntent(result.data)
            scope.launch {
                busy = true
                status = "Scan wird hochgeladen …"
                var currentStep = "Scan-Ergebnis prüfen"
                val outcome = runCatching {
                    val uid = auth.currentUser?.uid ?: error("Bitte zuerst anmelden.")
                    val scanResult = scan ?: error("Der Scanner hat kein Ergebnis zurückgegeben.")
                    val pages = scanResult.pages.orEmpty()
                    val pdf = scanResult.pdf
                    require(pages.isNotEmpty() || pdf != null) { "Der Scan enthält keine Dateien." }
                    val scanId = UUID.randomUUID().toString()
                    val pageUrls = mutableListOf<String>()
                    pages.forEachIndexed { index, page ->
                        val path = "users/$uid/scans/$scanId/page_${index + 1}.jpg"
                        currentStep = "Seite ${index + 1} hochladen"
                        status = "Seite ${index + 1} von ${pages.size} wird hochgeladen …"
                        pageUrls += SupabaseFileStorage.upload(
                            context, page.imageUri, path, "image/jpeg"
                        )
                    }
                    val pdfUrl = pdf?.let {
                        val path = "users/$uid/scans/$scanId/document.pdf"
                        currentStep = "PDF hochladen"
                        status = "PDF wird hochgeladen …"
                        SupabaseFileStorage.upload(context, it.uri, path, "application/pdf")
                    }
                    currentStep = "Scan-Daten in Firestore speichern"
                    status = "Dokument wird in der Cloud gespeichert …"
                    withTimeout(15000) {
                        db.collection("users").document(uid)
                            .collection("documents").document(scanId)
                            .set(
                                mapOf(
                                    "id" to scanId,
                                    "type" to "scan",
                                    "title" to "Scan ${System.currentTimeMillis()}",
                                    "imageUrls" to pageUrls,
                                    "pdfUrl" to pdfUrl,
                                    "createdAt" to FieldValue.serverTimestamp(),
                                    "sourceDevice" to "phone"
                                )
                            ).await()
                    }
                    "Scan erfolgreich hochgeladen. Das Dokument liegt jetzt im Cloud-Konto."
                }
                status = outcome.fold(
                    onSuccess = { it },
                    onFailure = { error ->
                        "Fehler bei: $currentStep\n${error.localizedMessage ?: "Upload fehlgeschlagen"}"
                    }
                )
                busy = false
            }
        } else {
            status = "Scan abgebrochen."
            busy = false
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().background(Color(0xFFF3F7F4))
            .verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Card(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(26.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF123F3B))) {
            Column(Modifier.fillMaxWidth().padding(23.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("SCHULORDNER AI  ·  PHONE COMPANION", color = Color(0xFFBDEBD5), fontSize = 11.sp,
                    fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
                Text("Dein mobiler\nDokumenten-Scanner.", color = Color.White, fontSize = 29.sp, fontWeight = FontWeight.ExtraBold)
                Text("Arbeitsblätter und Buchseiten sauber erfassen und direkt mit deiner SchulOrdner-Bibliothek synchronisieren.",
                    color = Color(0xFFE0F1E8), fontSize = 14.sp, lineHeight = 21.sp)
            }
        }
        Card(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(22.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(if (userEmail.isBlank()) "Mit deinem Konto anmelden" else "Gerät verbunden",
                    color = Color(0xFF142B2A), fontSize = 18.sp, fontWeight = FontWeight.Bold)
        if (userEmail.isBlank()) {
            OutlinedTextField(email, { email = it }, label = { Text("E-Mail") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(
                password, { password = it }, label = { Text("Passwort") },
                modifier = Modifier.fillMaxWidth(),
                visualTransformation = PasswordVisualTransformation()
            )
            Button(
                enabled = !busy && email.isNotBlank() && password.length >= 6,
                onClick = {
                    scope.launch {
                        busy = true
                        val result = runCatching {
                            auth.signInWithEmailAndPassword(email.trim(), password).await()
                            auth.currentUser?.email.orEmpty()
                        }
                        result.onSuccess {
                            userEmail = it
                            status = "Angemeldet. Du kannst jetzt scannen."
                        }.onFailure {
                            status = "Anmeldung fehlgeschlagen: ${it.localizedMessage}"
                        }
                        busy = false
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Anmelden") }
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
            ) { Text(if (googleConfigured) "Mit Google anmelden" else "Google-Anmeldung – Einrichtung erforderlich") }
            if (!googleConfigured) {
                Text("Die Web-Client-ID aus Firebase fehlt noch. E-Mail-Anmeldung bleibt verfügbar.")
            }
            Text("Das Konto wird auf dem Tablet unter „Geräte verbinden“ erstellt. Hier dasselbe Konto verwenden.")
        } else {
            Text("Angemeldet als $userEmail")
            Button(
                enabled = !busy,
                onClick = {
                    scope.launch {
                        busy = true
                        runCatching {
                            val pending = scanner.getStartScanIntent(context.findActivity()).await()
                            scanLauncher.launch(IntentSenderRequest.Builder(pending).build())
                        }.onFailure {
                            status = "Scanner konnte nicht gestartet werden: ${it.localizedMessage}"
                            busy = false
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Dokument scannen") }
            OutlinedButton(
                enabled = !busy,
                onClick = {
                    // Also clear the cached Google account selection before the next login.
                    GoogleSignIn.getClient(
                        context,
                        GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).build()
                    ).signOut()
                    auth.signOut()
                    userEmail = ""
                    status = "Abgemeldet."
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Abmelden") }
        }

            }
        }
        Card(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(if (busy) "Vorgang läuft" else "Status", color = Color(0xFF142B2A), fontWeight = FontWeight.Bold)
                if (busy) LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                Text(status, style = MaterialTheme.typography.bodyMedium, color = Color(0xFF71817D))
            }
        }
    }
}


private tailrec fun android.content.Context.findActivity(): Activity =
    when (this) {
        is Activity -> this
        is android.content.ContextWrapper -> baseContext.findActivity()
        else -> error("Keine Activity für den Dokumentenscanner gefunden.")
    }
