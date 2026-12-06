package com.example.schulordnerai

import android.net.Uri
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.tasks.await

/**
 * Cloud-Grundlage für SchulOrdnerAI.
 *
 * Firestore-Pfad: users/{uid}/...
 * Storage-Pfad: users/{uid}/...
 * Jede Abfrage ist auf die angemeldete UID begrenzt.
 */
object CloudSyncManager {
    private val auth: FirebaseAuth by lazy { FirebaseAuth.getInstance() }
    private val db: FirebaseFirestore by lazy { FirebaseFirestore.getInstance() }
    val currentUser get() = auth.currentUser

    suspend fun register(email: String, password: String) {
        val result = auth.createUserWithEmailAndPassword(email.trim(), password).await()
        val user = result.user ?: error("Firebase hat keinen Benutzer zurückgegeben.")
        ensureUserProfile(user.uid, user.email ?: email.trim(), createIfMissing = true)
    }

    suspend fun signIn(email: String, password: String) {
        val user = auth.signInWithEmailAndPassword(email.trim(), password).await().user
            ?: error("Firebase hat keinen Benutzer zurückgegeben.")
        ensureUserProfile(user.uid, user.email ?: email.trim(), createIfMissing = false)
    }

    /** Verknüpft das Google-ID-Token mit Firebase Authentication. Die Firebase-UID
     * bleibt die einzige Grundlage für alle privaten Cloud-Pfade. */
    suspend fun signInWithGoogle(idToken: String) {
        require(idToken.isNotBlank()) { "Google hat kein ID-Token geliefert." }
        val credential = GoogleAuthProvider.getCredential(idToken, null)
        val user = auth.signInWithCredential(credential).await().user
            ?: error("Firebase hat keinen Benutzer zurückgegeben.")
        ensureUserProfile(user.uid, user.email.orEmpty(), createIfMissing = true)
    }

    private suspend fun ensureUserProfile(uid: String, email: String, createIfMissing: Boolean) {
        val profile = db.collection("users").document(uid)
        val snapshot = profile.get().await()
        val values = mutableMapOf<String, Any>(
            "email" to email,
            "lastSignInAt" to com.google.firebase.firestore.FieldValue.serverTimestamp(),
            "schemaVersion" to 1
        )
        if (createIfMissing && !snapshot.exists()) {
            values["createdAt"] = com.google.firebase.firestore.FieldValue.serverTimestamp()
        }
        profile.set(values, SetOptions.merge()).await()
    }

    fun signOut() = auth.signOut()

    suspend fun saveDocument(collection: String, documentId: String, values: Map<String, Any?>) {
        val uid = requireUserId()
        require(collection.matches(Regex("[A-Za-z0-9_-]{1,80}"))) { "Ungültiger Sammlungsname." }
        require(documentId.isNotBlank()) { "Dokument-ID fehlt." }
        db.collection("users").document(uid)
            .collection(collection).document(documentId)
            .set(values, SetOptions.merge()).await()
    }

    suspend fun uploadFile(context: android.content.Context, path: String, uri: Uri): String {
        val uid = requireUserId()
        require(path.isNotBlank() && !path.contains("..")) { "Ungültiger Dateipfad." }
        return SupabaseFileStorage.upload(
            context = context.applicationContext,
            uri = uri,
            objectPath = "users/$uid/$path",
            contentType = when {
                path.endsWith(".pdf", true) -> "application/pdf"
                path.endsWith(".png", true) -> "image/png"
                else -> "image/jpeg"
            }
        )
    }

    private fun requireUserId(): String =
        auth.currentUser?.uid ?: error("Bitte zuerst anmelden.")
}
