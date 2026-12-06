package com.example.schulordnerai

import android.content.Context
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/** Lokales Backup aller App-SharedPreferences und der gespeicherten Scan-Originalbilder. */
object BackupManager {
    private const val BACKUP_VERSION = "1"
    private const val PREFS_FOLDER = "shared_prefs/"
    private const val SCANS_FOLDER = "files/scans/"

    fun export(context: Context, output: OutputStream) {
        ZipOutputStream(BufferedOutputStream(output)).use { zip ->
            zip.putNextEntry(ZipEntry("backup-version.txt"))
            zip.write(BACKUP_VERSION.toByteArray(Charsets.UTF_8))
            zip.closeEntry()
            val prefsDir = File(context.applicationInfo.dataDir, "shared_prefs")
            listOf("SchulOrdnerSettings", "SchulOrdnerLearningTools", "SchulOrdnerPlanner", "PflegiasLibrary").forEach { baseName ->
                val name = AccountDataStore.preferenceFileName(baseName) + ".xml"
                val prefsFile = File(prefsDir, name)
                if (prefsFile.isFile) addFile(zip, prefsFile, PREFS_FOLDER + name)
            }
            addDirectory(zip, AccountDataStore.scansDirectory(context), SCANS_FOLDER)
        }
    }

    private fun addFile(zip: ZipOutputStream, file: File, entryName: String) {
        zip.putNextEntry(ZipEntry(entryName))
        file.inputStream().buffered().use { it.copyTo(zip) }
        zip.closeEntry()
    }

    private fun addDirectory(zip: ZipOutputStream, directory: File, prefix: String) {
        if (!directory.exists() || !directory.isDirectory) return
        directory.walkTopDown().filter { it.isFile }.forEach { file ->
            val relative = file.relativeTo(directory).invariantSeparatorsPath
            zip.putNextEntry(ZipEntry(prefix + relative))
            file.inputStream().buffered().use { it.copyTo(zip) }
            zip.closeEntry()
        }
    }

    /** Importiert nur freigegebene Backup-Pfade und blockiert ZIP-Pfad-Traversal. */
    fun restore(context: Context, input: InputStream): Int {
        val tempRoot = File(context.cacheDir, "restore-${System.currentTimeMillis()}")
        check(tempRoot.mkdirs()) { "Temporärer Wiederherstellungsordner konnte nicht angelegt werden." }
        var versionFound = false
        var restoredFiles = 0
        try {
            ZipInputStream(BufferedInputStream(input)).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    val name = entry.name.replace('\\', '/')
                    if (name == "backup-version.txt") {
                        val version = zip.readBytes().toString(Charsets.UTF_8).trim()
                        require(version == BACKUP_VERSION) { "Diese Backup-Version wird nicht unterstützt." }
                        versionFound = true
                    } else if (!entry.isDirectory &&
                        (name.startsWith(PREFS_FOLDER) || name.startsWith(SCANS_FOLDER))) {
                        require(!name.contains("../") && !name.startsWith("/")) { "Ungültiger Dateipfad im Backup." }
                        val target = File(tempRoot, name)
                        val rootCanonical = tempRoot.canonicalFile
                        val targetCanonical = target.canonicalFile
                        require(targetCanonical.path.startsWith(rootCanonical.path + File.separator)) {
                            "Ungültiger Dateipfad im Backup."
                        }
                        target.parentFile?.mkdirs()
                        target.outputStream().buffered().use { zip.copyTo(it) }
                        restoredFiles++
                    }
                    zip.closeEntry()
                }
            }
            require(versionFound) { "Die Datei ist kein gültiges SchulOrdner-AI-Backup." }

            val stagedPrefs = File(tempRoot, PREFS_FOLDER)
            if (stagedPrefs.exists()) {
                val destinationPrefs = File(context.applicationInfo.dataDir, "shared_prefs")
                destinationPrefs.mkdirs()
                listOf("SchulOrdnerSettings", "SchulOrdnerLearningTools", "SchulOrdnerPlanner", "PflegiasLibrary").forEach { baseName ->
                    val scopedName = AccountDataStore.preferenceFileName(baseName) + ".xml"
                    val scopedBackup = File(stagedPrefs, scopedName)
                    // Backups made before account-scoping used the un-suffixed file name.
                    // Importing such a backup is an explicit user action, so it is safe to
                    // place that selected backup into the currently active account namespace.
                    val legacyBackup = File(stagedPrefs, "$baseName.xml")
                    val staged = if (scopedBackup.isFile) scopedBackup else legacyBackup
                    val destination = File(destinationPrefs, scopedName)
                    if (staged.isFile) staged.copyTo(destination, overwrite = true)
                }
            }

            val stagedScans = File(tempRoot, SCANS_FOLDER)
            val destinationScans = AccountDataStore.scansDirectory(context)
            destinationScans.deleteRecursively()
            if (stagedScans.exists()) stagedScans.copyRecursively(destinationScans, overwrite = true)
            else destinationScans.mkdirs()
            return restoredFiles
        } finally {
            tempRoot.deleteRecursively()
        }
    }
}
