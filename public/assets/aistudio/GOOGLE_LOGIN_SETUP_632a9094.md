# Google-Anmeldung und Kontentrennung

## Bereits umgesetzt

- Google-Anmeldung ist in der Tablet-/Haupt-App und in `phoneApp` über Firebase Authentication vorbereitet.
- Beide Apps verwenden `GoogleSignIn` und tauschen das Google-ID-Token gegen Firebase-Credentials aus.
- Die Firebase-UID bleibt der Schlüssel für Firestore-Dokumente und Supabase-Dateipfade.
- Beim Anmelden in der Haupt-App wird das Benutzerprofil unter `users/{uid}` angelegt bzw. aktualisiert.
- Die bestehenden E-Mail-/Passwort-Flows bleiben erhalten.
- Firestore- und Storage-Regeln beschränken den Zugriff weiterhin auf `request.auth.uid == userId`.

## Noch notwendige Firebase-Konfiguration

Die aktive Haupt-App-Konfiguration enthält aktuell keine OAuth-Client-Einträge. In den Ressourcen beider Apps ist jedoch bereits eine Web-Client-ID hinterlegt, sodass die Google-Schaltflächen aktiviert werden. Das allein beweist noch nicht, dass die ID in Google Cloud/Firebase existiert und für beide Android-Signaturen autorisiert ist. Die Google-Anmeldung muss deshalb nach dem Eintragen der SHA-Fingerprints auf echten Geräten getestet werden.

1. In der Firebase Console das Projekt `schulordner-ai` öffnen.
2. Unter **Authentication -> Sign-in method** den Anbieter **Google** aktivieren.
3. Unter **Project settings -> Your apps** für die Android-Pakete die SHA-1- und SHA-256-Fingerprints der tatsächlich verwendeten Signaturen eintragen:
   - `com.example.schulordnerai`
   - `com.example.schulordnerai.phone`
   - `com.example.schulordnerai.wear` (nur falls Google-Anmeldung auch auf Wear OS benötigt wird)
4. Den Web-Client (OAuth 2.0 Client ID vom Typ Web application) aus der Firebase-/Google-Cloud-Konfiguration kopieren.
5. Dieselbe Web-Client-ID in beide Ressourcen eintragen:
   - `app/src/main/res/values/strings.xml` -> `google_web_client_id`
   - `phoneApp/src/main/res/values/strings.xml` -> `google_web_client_id`
6. Die `google-services.json` für das jeweilige Android-Paket nach dem Einrichten der OAuth-Clients erneut aus Firebase herunterladen und in den passenden Modulordner legen.
7. Google-Anmeldung auf einem echten Gerät mit Debug- und anschließend Release-Signatur testen.

**Wichtig:** `app/google-services (1).json` gehört zu einem anderen Firebase-Projekt (`schulordner-ai-2dce9`). Diese Datei darf nicht als Konfiguration für das aktuelle Projekt verwendet werden. Die aktive Haupt-App-Konfiguration liegt in `app/google-services.json`.

## Kontentrennung: aktueller Stand und offene Sicherheitsprüfung

### Firebase / Firestore

Firestore-Daten liegen unter `users/{uid}/...`. Die Regeln wurden korrigiert: Sie schützen jetzt sowohl das Profil-Dokument `users/{uid}` selbst als auch sämtliche Unterkollektionen. Zuvor war das Root-Profil-Dokument nicht von der Regel erfasst, obwohl die App dort das Profil anlegt. Ein Wechsel des Firebase-Kontos wechselt damit auch den Cloud-Datenbereich.

### Supabase Storage

Die App speichert jetzt Storage-Objektpfade statt öffentlicher URLs in Firestore. Die Tablet-App fordert für die Anzeige kurzlebige signierte URLs mit dem Firebase-ID-Token an. `SUPABASE_SETUP.md` enthält die nötige Umstellung des Buckets auf **Private** sowie die UID-basierte RLS-Policy. Die Einstellung im Supabase-Dashboard muss noch tatsächlich vorgenommen und mit zwei Konten getestet werden; eine Änderung am ZIP kann die Serverkonfiguration nicht selbst ausführen.

### Lokale Gerätedaten

Lernhistorie, Lernaktivitäten, Lernkarten/-aufgaben, Planer, Pflegias-Bibliothek und lokale Scans verwenden jetzt einen Namespace pro Firebase-UID. Nicht angemeldete Nutzung behält den bisherigen Gast-Speicherort, damit vorhandene Gastdaten nicht verschwinden. Nach der Anmeldung sieht ein Konto seine eigenen lokalen Daten; ein anderes Konto bekommt einen getrennten Bereich. Die alten Gastdaten werden absichtlich nicht automatisch einem Konto zugeschlagen. Ein Import ist nur über die Backup-/Wiederherstellungsfunktion und nach bewusster Auswahl möglich.

Geräteweite Einrichtungszustände und Launcher-Einstellungen bleiben geräteweit, da sie keine persönlichen Lerninhalte darstellen.

## Firebase-Deployment

`firebase.json` verweist auf `firestore.rules` und `storage.rules`, damit beide Regeldateien beim Firebase-Deployment berücksichtigt werden. Die Regeln müssen nach Anmeldung mit dem richtigen Firebase-Projekt veröffentlicht werden:

```bash
firebase use schulordner-ai
firebase deploy --only firestore:rules,storage
```

Vor dem Deployment das aktive Projekt in `.firebaserc` und in der Firebase Console kontrollieren.

## Build-Prüfung

Die Firestore- und Storage-Regeln wurden statisch geprüft. Ein Build wurde angestoßen. Der Gradle Wrapper konnte die benötigte Gradle-Distribution in dieser Umgebung nicht herunterladen (`services.gradle.org` war nicht erreichbar). Deshalb liegt **keine erfolgreiche Build-Bestätigung** vor. Bitte nach Eintragen der SHA-Fingerprints in Android Studio `:app:assembleDebug` und `:phoneApp:assembleDebug` ausführen.


## OAuth Web-Client-ID eingetragen

Die vom Nutzer bereitgestellte Web-Client-ID wurde in beiden Android-Ressourcen eingetragen:
- `app/src/main/res/values/strings.xml`
- `phoneApp/src/main/res/values/strings.xml`

Zusätzlich wurde in `app/build.gradle.kts` die fehlende Abhängigkeit
`com.google.android.gms:play-services-auth:21.4.0` ergänzt. Ohne diese
Abhängigkeit können die GoogleSignIn-Imports in der Haupt-App nicht aufgelöst werden.

Die Web-Client-ID ist eine öffentliche OAuth-Client-Kennung, kein privater Schlüssel.
Sie muss trotzdem zur Firebase-/Google-Cloud-Konfiguration des Projekts passen.

## Vor dem Funktionstest noch erforderlich

- Google als Firebase-Authentication-Anbieter aktivieren.
- SHA-1 und SHA-256 der Debug- und Release-Signaturen in Firebase für die jeweiligen Android-Apps hinterlegen.
- Falls Firebase danach eine aktualisierte `google-services.json` anbietet, die Dateien für `app` und `phoneApp` neu herunterladen.
- Auf echten Geräten anmelden, abmelden und anschließend mit einem zweiten Testkonto prüfen, ob Firestore-Daten getrennt bleiben.


## Nachprüfung am 04.12.2026

- `phoneApp/google-services.json` enthält einen Client für `com.example.schulordnerai.phone` im Projekt `schulordner-ai`; die Haupt-App-Datei enthält den Client für `com.example.schulordnerai`.
- Die Web-Client-ID ist in beiden `strings.xml`-Dateien eingetragen. Die OAuth-Client-Einträge in den JSON-Dateien fehlen weiterhin; der reale Google-Login ist daher nicht als erfolgreich verifiziert.
- `firebase.json` wurde ergänzt, damit Firestore- und Storage-Regeln beim Deployment nicht ausgelassen werden.
- Der lokale Planner, die Pflegias-Bibliothek und die Lernstatistik laden ihre zustandsbehafteten Daten nun anhand des aktiven UID-Namespace neu, wenn die Composable-Screens mit einem anderen Konto erneut aufgebaut werden.
- Gradle-Build konnte nicht ausgeführt werden: `services.gradle.org` war aus dieser Umgebung nicht erreichbar.
- Firebase-Deployment, Supabase-Dashboard-Konfiguration, echte Geräteanmeldung und Zwei-Konten-Test wurden nicht ausgeführt.
