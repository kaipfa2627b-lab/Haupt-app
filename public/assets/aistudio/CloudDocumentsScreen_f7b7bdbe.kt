package com.example.schulordnerai

import android.content.Intent
import android.net.Uri
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import java.net.URLEncoder
import kotlinx.coroutines.launch

private data class CloudScan(
    val id: String,
    val title: String,
    val pdfUrl: String?,
    val imageUrls: List<String>,
    val createdAtMillis: Long,
    val createdAtLabel: String
)

@Composable
fun CloudDocumentsScreen(onBack: () -> Unit) {
    val user = CloudSyncManager.currentUser
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var scans by remember { mutableStateOf<List<CloudScan>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }

    // Active viewer state: PDF or Image Gallery
    var selectedPdfUrl by remember { mutableStateOf<String?>(null) }
    var selectedImageUrls by remember { mutableStateOf<List<String>?>(null) }
    var selectedImageIndex by remember { mutableIntStateOf(0) }

    DisposableEffect(user?.uid) {
        var registration: ListenerRegistration? = null
        if (user == null) {
            loading = false
            error = "Bitte zuerst im Cloud-Konto anmelden."
        } else {
            registration = FirebaseFirestore.getInstance()
                .collection("users").document(user.uid)
                .collection("documents")
                .whereEqualTo("type", "scan")
                .addSnapshotListener { snapshot, exception ->
                    if (exception != null) {
                        error = exception.localizedMessage ?: "Scans konnten nicht geladen werden."
                        loading = false
                    } else {
                        val documents = snapshot?.documents.orEmpty()
                        scope.launch {
                            try {
                                val resolved = documents.map { doc ->
                                    val timestamp = doc.getTimestamp("createdAt")
                                    val dateText = timestamp?.toDate()?.let {
                                        java.text.SimpleDateFormat("dd.MM.yyyy · HH:mm", java.util.Locale.GERMANY).format(it)
                                    } ?: "Gerade hinzugefügt"
                                    val rawImages = (doc.get("imageUrls") as? List<*>)?.filterIsInstance<String>().orEmpty()
                                    val signedImages = rawImages.map { SupabaseFileStorage.createSignedUrl(it) }
                                    val rawPdf = doc.getString("pdfUrl")
                                    CloudScan(
                                        id = doc.id,
                                        title = doc.getString("title") ?: "Gescanntes Dokument",
                                        pdfUrl = rawPdf?.let { SupabaseFileStorage.createSignedUrl(it) },
                                        imageUrls = signedImages,
                                        createdAtMillis = timestamp?.toDate()?.time ?: 0L,
                                        createdAtLabel = dateText
                                    )
                                }.sortedByDescending { it.createdAtMillis }
                                scans = resolved
                                error = null
                            } catch (e: Exception) {
                                error = e.localizedMessage ?: "Private Dokumente konnten nicht geladen werden."
                            } finally {
                                loading = false
                            }
                        }
                    }
                }
        }
        onDispose { registration?.remove() }
    }

    // In-App PDF Viewer Dialog
    selectedPdfUrl?.let { pdfUrl ->
        InAppPdfViewerDialog(
            pdfUrl = pdfUrl,
            onClose = { selectedPdfUrl = null },
            onOpenExternal = {
                runCatching {
                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(pdfUrl)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }.onFailure { error = "Keine externe PDF-App gefunden." }
            }
        )
    }

    // In-App Image Gallery Dialog
    selectedImageUrls?.let { images ->
        InAppImageViewerDialog(
            imageUrls = images,
            initialIndex = selectedImageIndex,
            onClose = { selectedImageUrls = null }
        )
    }

    Column(
        Modifier.fillMaxSize().background(Color(0xFF151A30)).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = onBack) { Text("← Zurück", color = Color.White, fontSize = 16.sp) }
            Text("Handy-Scans & Dokumente", color = Color.White, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        }
        Text(
            "Neue Scans vom Smartphone werden automatisch empfangen und können direkt als PDF auf dem Tablet angezeigt werden.",
            color = Color(0xFFD0D9E2),
            fontSize = 14.sp
        )

        if (loading) LinearProgressIndicator(Modifier.fillMaxWidth(), color = Color(0xFF8B7CFF))
        error?.let { Text(it, color = Color(0xFFFFB4AB), fontWeight = FontWeight.Bold) }

        if (!loading && scans.isEmpty() && error == null) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF333A63)),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().padding(top = 12.dp)
            ) {
                Column(Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Noch keine Handy-Scans vorhanden", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "Scanne ein Dokument mit der SchulOrdnerAI Handy-App. Sobald der Scan hochgeladen wird, erscheint das PDF sofort hier auf deinem Tablet.",
                        color = Color(0xFFC5CEE0),
                        fontSize = 14.sp
                    )
                }
            }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            items(scans, key = { it.id }) { scan ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF090B18)),
                    shape = RoundedCornerShape(18.dp),
                    elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
                ) {
                    Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column {
                                Text(scan.title, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = Color(0xFFF4F2FF))
                                Text(scan.createdAtLabel, color = Color(0xFF66738E), style = MaterialTheme.typography.bodySmall)
                            }
                            if (scan.pdfUrl != null) {
                                Surface(color = Color(0xFFE8ECFF), shape = RoundedCornerShape(8.dp)) {
                                    Text("PDF VERFÜGBAR", color = Color(0xFF8B7CFF), fontWeight = FontWeight.Bold, fontSize = 11.sp, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                                }
                            }
                        }

                        // Page Thumbnail Preview Gallery
                        if (scan.imageUrls.isNotEmpty()) {
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                                items(scan.imageUrls.size) { index ->
                                    val imageUrl = scan.imageUrls[index]
                                    Box(
                                        modifier = Modifier
                                            .size(width = 100.dp, height = 130.dp)
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(Color(0xFFE2E7F3))
                                            .clickable {
                                                selectedImageUrls = scan.imageUrls
                                                selectedImageIndex = index
                                            }
                                    ) {
                                        AsyncImage(
                                            model = imageUrl,
                                            contentDescription = "Seite ${index + 1}",
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.fillMaxSize()
                                        )
                                        Surface(
                                            color = Color.Black.copy(alpha = 0.6f),
                                            shape = RoundedCornerShape(bottomEnd = 6.dp),
                                            modifier = Modifier.align(Alignment.TopStart)
                                        ) {
                                            Text(
                                                "S. ${index + 1}",
                                                color = Color.White,
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        // Action Buttons
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            scan.pdfUrl?.let { pdfUrl ->
                                Button(
                                    onClick = { selectedPdfUrl = pdfUrl },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF8B7CFF)),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("📄 PDF auf Tablet anzeigen", fontWeight = FontWeight.Bold)
                                }
                            }
                            if (scan.imageUrls.isNotEmpty()) {
                                OutlinedButton(
                                    onClick = {
                                        selectedImageUrls = scan.imageUrls
                                        selectedImageIndex = 0
                                    },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("🖼️ Seiten durchblättern", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun InAppPdfViewerDialog(
    pdfUrl: String,
    onClose: () -> Unit,
    onOpenExternal: () -> Unit
) {
    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            shape = RoundedCornerShape(20.dp),
            color = Color.White
        ) {
            Column(Modifier.fillMaxSize()) {
                // Top Bar
                Row(
                    Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF151A30))
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("PDF Vorschau", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(onClick = onOpenExternal) {
                            Text("In externer App öffnen ↗", color = Color(0xFFC7D0FF), fontSize = 13.sp)
                        }
                        IconButton(onClick = onClose) {
                            Text("✕", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }

                // WebView PDF Render
                val encodedUrl = remember(pdfUrl) {
                    URLEncoder.encode(pdfUrl, "UTF-8")
                }
                AndroidView(
                    factory = { ctx ->
                        WebView(ctx).apply {
                            settings.javaScriptEnabled = true
                            settings.allowFileAccess = true
                            settings.domStorageEnabled = true
                            settings.builtInZoomControls = true
                            settings.displayZoomControls = false
                            webViewClient = WebViewClient()
                            loadUrl("https://docs.google.com/viewer?embedded=true&url=$encodedUrl")
                        }
                    },
                    modifier = Modifier.fillMaxSize()
                )
            }
        }
    }
}

@Composable
private fun InAppImageViewerDialog(
    imageUrls: List<String>,
    initialIndex: Int,
    onClose: () -> Unit
) {
    var currentIndex by remember { mutableIntStateOf(initialIndex) }

    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            shape = RoundedCornerShape(20.dp),
            color = Color(0xFFF4F2FF)
        ) {
            Column(Modifier.fillMaxSize()) {
                // Header
                Row(
                    Modifier.fillMaxWidth().padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        "Seite ${currentIndex + 1} von ${imageUrls.size}",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                    IconButton(onClick = onClose) {
                        Text("✕", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    }
                }

                // Main Image Display
                Box(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp), contentAlignment = Alignment.Center) {
                    AsyncImage(
                        model = imageUrls[currentIndex],
                        contentDescription = "Scan Seite ${currentIndex + 1}",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxSize()
                    )
                }

                // Page Navigation Controls
                if (imageUrls.size > 1) {
                    Row(
                        Modifier.fillMaxWidth().padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Button(
                            enabled = currentIndex > 0,
                            onClick = { currentIndex-- },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF8B7CFF))
                        ) {
                            Text("← Vorige Seite")
                        }
                        Text(
                            "${currentIndex + 1} / ${imageUrls.size}",
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                        Button(
                            enabled = currentIndex < imageUrls.size - 1,
                            onClick = { currentIndex++ },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF8B7CFF))
                        ) {
                            Text("Nächste Seite →")
                        }
                    }
                }
            }
        }
    }
}
