# SchulOrdnerAI – Phase 1: Cloud-Konto

## In diesem Update enthalten
- Firebase Authentication (E-Mail/Passwort) für ein gemeinsames Konto auf Tablet und Smartphone.
- CloudSyncManager als Grundlage für private Firestore-Dokumente und Storage-Uploads.
- Neuer Bereich „Geräte verbinden“ auf dem Dashboard.
- Internet-Berechtigung.
- Firestore- und Storage-Sicherheitsregeln (jeder Benutzer darf nur unter seiner eigenen UID lesen/schreiben).

## Einmalige Einrichtung in Firebase Console
Projekt: `schulordner-ai` (aus der vorhandenen `app/google-services.json`)

1. Authentication > Sign-in method > E-Mail/Passwort aktivieren.
2. Firestore Database erstellen.
3. Storage aktivieren.
4. `firestore.rules` in den Firestore Rules veröffentlichen.
5. `storage.rules` in den Storage Rules veröffentlichen.
6. Auf Tablet und Smartphone dieselbe App-Version installieren und mit demselben Konto anmelden.

## Wichtig
- Das ist die technische Grundlage und die Kontoverknüpfung, noch keine automatische Synchronisierung aller vorhandenen lokalen Notizen/Dokumente.
- Die bisherigen Daten bleiben lokal und werden nicht automatisch hochgeladen. Der nächste Schritt ist ein gezielter, konfliktarmer Daten-Migrations- und Sync-Dienst.
- Gmail-OAuth, PowerPoint-Erstellung, Smartphone-Kamera-App und Wear-OS-App sind noch nicht Teil dieses Updates.
- Für eine eigenständige Smartphone-App und Galaxy Watch 5-App sind separate Android-Module/Projekte und passende Geräte-Tests erforderlich.
- Firebase-Dienste können Kosten verursachen; Sicherheitsregeln vor Freigabe unbedingt veröffentlichen.
