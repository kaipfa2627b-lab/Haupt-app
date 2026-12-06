package com.example.schulordnerai

import android.content.Context
import android.content.SharedPreferences
import com.google.firebase.auth.FirebaseAuth
import java.io.File

/** Local private data namespace: legacy guest data stays in its original location,
 * while every signed-in Firebase UID gets an isolated preferences/file namespace. */
object AccountDataStore {
    fun currentUid(): String? = FirebaseAuth.getInstance().currentUser?.uid

    fun preferences(context: Context, baseName: String): SharedPreferences {
        val uid = currentUid()
        val scopedName = if (uid.isNullOrBlank()) baseName else "${baseName}__${uid}"
        return context.getSharedPreferences(scopedName, Context.MODE_PRIVATE)
    }

    fun preferenceFileName(baseName: String): String {
        val uid = currentUid()
        return if (uid.isNullOrBlank()) baseName else "${baseName}__${uid}"
    }

    fun scansDirectory(context: Context): File {
        val uid = currentUid()
        return if (uid.isNullOrBlank()) File(context.filesDir, "scans")
        else File(File(context.filesDir, "account_data/$uid"), "scans")
    }
}
