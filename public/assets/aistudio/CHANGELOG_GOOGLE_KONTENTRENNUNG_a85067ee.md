# Änderungsprotokoll – Google-Anmeldung und Kontentrennung

## In diesem Paket

- Google Sign-In in Haupt-App und Phone-App mit der bereitgestellten Web-Client-ID.
- Firebase Credential Login über das Google-ID-Token.
- Firebase-Profil unter `users/{uid}`; Firestore-Regeln schützen nun das Profil-Dokument und alle Unterkollektionen.
- Lokale Lernhistorie, Lernaktivitäten, Lernkarten/-aufgaben, Planer, Pflegias-Bibliothek und Scans erhalten einen UID-basierten Speicherbereich.
- Nicht angemeldete Nutzung behält den bisherigen Gast-Speicherort. Vorhandene Gastdaten werden nicht stillschweigend einem Konto zugeordnet.
- Backup/Restore arbeitet mit dem aktuell angemeldeten Konto. Ältere ungescopte Backups können durch einen ausdrücklich gestarteten Restore in den aktiven Konto-Bereich importiert werden.
- Supabase-Uploads speichern Objektpfade statt öffentlicher URLs. Die Tablet-App fordert kurzlebige signierte URLs zum Anzeigen privater Dateien an.
- Supabase SQL-/Dashboard-Schritte sind in `SUPABASE_SETUP.md` dokumentiert.

## Vor Produktivbetrieb zwingend

1. Google-Anbieter in Firebase Authentication aktivieren.
2. SHA-1 und SHA-256 der Debug- und Release-Signaturen für `com.example.schulordnerai` und `com.example.schulordnerai.phone` in Firebase hinterlegen.
3. Prüfen, dass der OAuth Web-Client im richtigen Google-Cloud-Projekt liegt.
4. Firebase als Third-Party Auth Provider in Supabase aktivieren.
5. Bucket `school-scans` in Supabase auf **Private** stellen und Policies aus `SUPABASE_SETUP.md` anwenden.
6. Mit zwei getrennten Firebase-Konten testen: Profilzugriff, Firestore, Upload, Signed-URL-Abruf, Scan-Vorschau und PDF-Anzeige.
7. Alte Gastdaten bei Bedarf mit der Backup-/Restore-Funktion bewusst in das gewünschte Konto importieren.

## Buildstatus

Der Gradle-Build konnte in der Arbeitsumgebung nicht ausgeführt werden: Gradle 9.6.0 musste von `services.gradle.org` geladen werden, der Host war hier nicht erreichbar. Es liegt daher keine erfolgreiche Build-Bestätigung vor.
