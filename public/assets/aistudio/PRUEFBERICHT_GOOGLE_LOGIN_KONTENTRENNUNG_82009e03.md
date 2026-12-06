# Prüfbericht – SchulOrdnerAI Google Login & Kontentrennung

Stand: 04.12.2026

## Im Quellprojekt überprüft und angepasst

1. **Firebase-Projektzuordnung**
   - Projekt-ID in aktiven Firebase-Konfigurationen: `schulordner-ai`.
   - Haupt-App-Paket: `com.example.schulordnerai`.
   - Phone-App-Paket: `com.example.schulordnerai.phone`.
   - `phoneApp/google-services.json` enthält den passenden Android-Client für das Phone-App-Paket.
   - `app/google-services.json` enthält den passenden Android-Client für die Haupt-App.
2. **Google Login**
   - Web-Client-ID ist in beiden Android-Ressourcendateien eingetragen.
   - Die `oauth_client`-Listen der beiden aktiven JSON-Konfigurationen sind leer. Das ist kein Beweis, dass der Web-Client nicht existiert; die reale OAuth-Konfiguration und Signaturautorisierung sind damit aber nicht vollständig nachgewiesen.
3. **Firestore**
   - Profil und Unterkollektionen unter `users/{uid}` sind auf `request.auth.uid == userId` beschränkt.
4. **Firebase Storage**
   - `storage.rules` beschränkt Zugriffe auf `users/{uid}/...`.
5. **Firebase Deployment**
   - `firebase.json` wurde ergänzt und verweist jetzt ausdrücklich auf `firestore.rules` und `storage.rules`.
6. **Lokale Kontentrennung**
   - `AccountDataStore` erstellt UID-spezifische SharedPreferences-Dateinamen und Scan-Verzeichnisse.
   - Planner, Pflegias-Bibliothek und Lernstatistik wurden zusätzlich so angepasst, dass ihre Compose-Zustände beim Neuaufbau unter einer anderen UID nicht den vorherigen Kontoinhalt weiter anzeigen.
7. **Supabase Storage**
   - Die App nutzt Firebase-ID-Tokens für Uploads und signierte URLs. Das funktioniert nur, wenn Firebase als Third-Party-Auth-Anbieter in Supabase eingerichtet und der Bucket `school-scans` privat mit der dokumentierten UID-RLS-Policy geschützt ist. Diese Serverkonfiguration konnte nicht aus dem Projektarchiv heraus geändert oder geprüft werden.

## Nicht ausgeführte Tests / Voraussetzungen

- **Android-Build:** nicht bestätigt. `./gradlew :app:assembleDebug :phoneApp:assembleDebug` wurde versucht; der Wrapper konnte `https://services.gradle.org/distributions/gradle-9.6.0-bin.zip` wegen fehlender Netzwerkverbindung nicht laden.
- **Firebase Deploy:** nicht ausgeführt.
- **Google OAuth:** SHA-1/SHA-256 der Debug- und Release-Signaturen müssen in Firebase für beide Android-Apps hinterlegt werden. Google als Firebase-Authentifizierungsanbieter muss aktiviert sein. Danach ggf. beide `google-services.json` neu herunterladen.
- **Supabase:** Firebase Third-Party Auth, privater Bucket und RLS-Policy müssen im Supabase-Dashboard eingerichtet werden.
- **Zwei-Konten-Test:** muss auf echten Geräten erfolgen: Konto A anmelden und Daten/Scan anlegen, abmelden, Konto B anmelden und sicherstellen, dass A's Daten nicht sichtbar sind; anschließend wieder A anmelden und Daten prüfen.

## Empfohlene Befehle in Android Studio-Terminal

```bash
./gradlew :app:assembleDebug :phoneApp:assembleDebug
firebase use schulordner-ai
firebase deploy --only firestore:rules,storage
```

Die Befehle erst nach Prüfung des aktiven Firebase-Kontos und Projekts ausführen.


## Nachbesserungen am 04.12.2026

- Beim Abmelden in der Haupt-App wird zusätzlich die gespeicherte Google-Kontoauswahl zurückgesetzt.
- Beim Abmelden in der Phone-App wird ebenfalls die Google-Kontoauswahl zurückgesetzt.
- Das Passwortfeld der Phone-App zeigt die Eingabe nicht mehr im Klartext.
- Alle XML-Dateien im Projektarchiv wurden erneut syntaktisch eingelesen.
- Die aktiven Firebase-Konfigurationen der Haupt-App und Phone-App verweisen auf `schulordner-ai`; die erwarteten Android-Paketnamen sind jeweils enthalten.

Weiterhin nicht durchgeführt: Android-Build, echtes OAuth-Login, Firebase-Regel-Deployment, Supabase-Dashboard-Konfiguration und Zwei-Konten-Gerätetest.
