package com.example.schulordnerai.ui.screens

import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.util.Log
import android.view.ViewGroup
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.*
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import com.example.schulordnerai.data.models.Navy
import com.example.schulordnerai.data.models.Paper
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.io.File
import java.util.UUID
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

@Composable
fun ScanReviewScreen(
    subjectName: String,
    text: String,
    imagePath: String?,
    onTextChange: (String) -> Unit,
    onCancel: () -> Unit,
    onSave: () -> Unit
) {
    val originalImage = remember(imagePath) {
        imagePath?.let { path ->
            val options = BitmapFactory.Options().apply { inSampleSize = 4 }
            BitmapFactory.decodeFile(path, options)?.asImageBitmap()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Navy)
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Button(onClick = onCancel) {
                Text("← Abbrechen")
            }

            Spacer(modifier = Modifier.width(12.dp))

            Text(
                "Erkannten Text prüfen",
                color = Color.White,
                fontSize = 21.sp,
                fontWeight = FontWeight.Bold
            )
        }

        Spacer(modifier = Modifier.height(8.dp))

        Text(
            "Fach: $subjectName · Du kannst Fehler korrigieren, bevor du die Seite speicherst.",
            color = Color.LightGray,
            fontSize = 14.sp
        )

        originalImage?.let { bitmap ->
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Paper)
            ) {
                Column(Modifier.padding(8.dp)) {
                    Image(
                        bitmap = bitmap,
                        contentDescription = "Originalfoto des gescannten Schulmaterials",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxWidth().height(130.dp)
                    )
                    Text("Originalfoto wird zusammen mit dem Scan gespeichert.", color = Color.DarkGray, fontSize = 12.sp)
                }
            }
            Spacer(modifier = Modifier.height(8.dp))
        }

        Spacer(modifier = Modifier.height(12.dp))

        Card(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f),
            colors = CardDefaults.cardColors(containerColor = Paper),
            shape = RoundedCornerShape(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp)
            ) {
                if (text.isEmpty()) {
                    Text("Es wurde kein Text erkannt.", color = Color.Gray)
                }

                BasicTextField(
                    value = text,
                    onValueChange = onTextChange,
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState()),
                    textStyle = TextStyle(
                        color = Color(0xFF1F2937),
                        fontSize = 16.sp,
                        lineHeight = 24.sp
                    )
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = onCancel,
                modifier = Modifier.weight(1f)
            ) {
                Text("Verwerfen")
            }

            Button(
                onClick = onSave,
                enabled = text.isNotBlank(),
                modifier = Modifier.weight(1f)
            ) {
                Text("Im Schulbuch speichern")
            }
        }
    }
}

@Composable
fun ScannerScreen(
    onBack: () -> Unit,
    onTextRecognized: (String, String) -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = context as LifecycleOwner
    val cameraExecutor = remember { Executors.newSingleThreadExecutor() }

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(
                context,
                android.Manifest.permission.CAMERA
            ) == PackageManager.PERMISSION_GRANTED
        )
    }

    var imageCapture by remember { mutableStateOf<ImageCapture?>(null) }
    var cameraReady by remember { mutableStateOf(false) }
    var isProcessing by remember { mutableStateOf(false) }
    var statusText by remember {
        mutableStateOf("Richte die Kamera auf eine Schulbuchseite.")
    }
    var errorText by remember { mutableStateOf<String?>(null) }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPermission = granted
        if (!granted) {
            errorText =
                "Ohne Kameraberechtigung kann der Scanner nicht verwendet werden."
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            cameraExecutor.shutdown()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Navy)
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Button(onClick = onBack, enabled = !isProcessing) {
                Text("← Ordner")
            }

            Spacer(modifier = Modifier.width(16.dp))

            Text(
                "📷 Schulbuch-Scanner",
                color = Color.White,
                fontSize = 23.sp,
                fontWeight = FontWeight.Bold
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        Text(
            "Fotografiere eine Seite. Die Texterkennung liest den Inhalt aus. Das Originalfoto wird zusammen mit dem erkannten Text sicher im App-Speicher abgelegt.",
            color = Color.LightGray,
            fontSize = 14.sp
        )

        Spacer(modifier = Modifier.height(12.dp))

        if (!hasCameraPermission) {
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                colors = CardDefaults.cardColors(containerColor = Paper)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        "Die App benötigt Zugriff auf die Kamera.",
                        color = Color.DarkGray
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    Button(
                        onClick = {
                            permissionLauncher.launch(
                                android.Manifest.permission.CAMERA
                            )
                        }
                    ) {
                        Text("Kamerazugriff erlauben")
                    }
                }
            }
        } else {
            CameraPreview(
                lifecycleOwner = lifecycleOwner,
                cameraExecutor = cameraExecutor,
                onCameraReady = { capture ->
                    imageCapture = capture
                    cameraReady = true
                },
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(10.dp))

            Text(
                statusText,
                color = Color.White,
                fontSize = 14.sp
            )

            errorText?.let {
                Text(
                    it,
                    color = Color(0xFFFF8A80),
                    fontSize = 13.sp
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            Button(
                onClick = {
                    val capture = imageCapture

                    if (capture == null || isProcessing) {
                        errorText = "Die Kamera ist noch nicht bereit."
                    } else {
                        isProcessing = true
                        errorText = null
                        statusText =
                            "Foto wird aufgenommen und Text wird erkannt ..."

                        val scanDirectory = com.example.schulordnerai.AccountDataStore.scansDirectory(context)
                        if (!scanDirectory.exists() && !scanDirectory.mkdirs()) {
                            isProcessing = false
                            errorText = "Der Scan-Ordner konnte nicht angelegt werden."
                            return@Button
                        }

                        val imageFile = File(scanDirectory, "scan_${System.currentTimeMillis()}_${UUID.randomUUID()}.jpg")
                        val outputOptions = ImageCapture.OutputFileOptions.Builder(imageFile).build()

                        capture.takePicture(
                            outputOptions,
                            cameraExecutor,
                            object : ImageCapture.OnImageSavedCallback {
                                override fun onImageSaved(output: ImageCapture.OutputFileResults) {
                                    val imageUri = android.net.Uri.fromFile(imageFile)
                                    val mainExecutor = ContextCompat.getMainExecutor(context)
                                    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)

                                    try {
                                        val inputImage = InputImage.fromFilePath(context, imageUri)
                                        recognizer.process(inputImage)
                                            .addOnSuccessListener(mainExecutor) { result ->
                                                val extracted = result.text.trim()
                                                if (extracted.isNotBlank()) {
                                                    statusText = "Text erkannt. Originalbild wird mitgespeichert ..."
                                                    onTextRecognized(extracted, imageFile.absolutePath)
                                                } else {
                                                    imageFile.delete()
                                                    isProcessing = false
                                                    statusText = "Es wurde kein Text erkannt. Bitte fotografiere die Seite erneut."
                                                }
                                            }
                                            .addOnFailureListener(mainExecutor) { exception ->
                                                imageFile.delete()
                                                isProcessing = false
                                                errorText = "Texterkennung fehlgeschlagen: ${exception.localizedMessage ?: "Unbekannter Fehler"}"
                                                statusText = "Bitte versuche es erneut."
                                            }
                                            .addOnCompleteListener(mainExecutor) {
                                                recognizer.close()
                                            }
                                    } catch (exception: Exception) {
                                        imageFile.delete()
                                        recognizer.close()
                                        mainExecutor.execute {
                                            isProcessing = false
                                            errorText = "Das gespeicherte Foto konnte nicht gelesen werden: ${exception.localizedMessage ?: "Unbekannter Fehler"}"
                                            statusText = "Bitte versuche it erneut."
                                        }
                                    }
                                }

                                override fun onError(exception: ImageCaptureException) {
                                    ContextCompat.getMainExecutor(context).execute {
                                        imageFile.delete()
                                        isProcessing = false
                                        errorText = "Fotoaufnahme fehlgeschlagen: ${exception.message}"
                                        statusText = "Bitte versuche es erneut."
                                    }
                                }
                            }
                        )
                    }
                },
                enabled = cameraReady && !isProcessing,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                Text(
                    if (isProcessing)
                        "Bitte warten ..."
                    else
                        "📸 Seite fotografieren",
                    fontSize = 17.sp
                )
            }
        }
    }
}

@Composable
private fun CameraPreview(
    lifecycleOwner: LifecycleOwner,
    cameraExecutor: ExecutorService,
    onCameraReady: (ImageCapture) -> Unit,
    modifier: Modifier = Modifier
) {
    AndroidView(
        modifier = modifier
            .background(Color.Black, RoundedCornerShape(12.dp)),
        factory = { viewContext ->
            val previewView = PreviewView(viewContext).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
                scaleType = PreviewView.ScaleType.FILL_CENTER
            }

            val cameraProviderFuture =
                ProcessCameraProvider.getInstance(viewContext)

            cameraProviderFuture.addListener({
                try {
                    val cameraProvider = cameraProviderFuture.get()

                    val preview = Preview.Builder().build().also {
                        it.surfaceProvider = previewView.surfaceProvider
                    }

                    val capture = ImageCapture.Builder()
                        .setCaptureMode(
                            ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY
                        )
                        .build()

                    cameraProvider.unbindAll()

                    cameraProvider.bindToLifecycle(
                        lifecycleOwner,
                        CameraSelector.DEFAULT_BACK_CAMERA,
                        preview,
                        capture
                    )

                    onCameraReady(capture)

                } catch (exception: Exception) {
                    Log.e(
                        "SchulOrdnerAI",
                        "Kamera konnte nicht gestartet werden",
                        exception
                    )
                }

            }, ContextCompat.getMainExecutor(viewContext))

            previewView
        }
    )
}
