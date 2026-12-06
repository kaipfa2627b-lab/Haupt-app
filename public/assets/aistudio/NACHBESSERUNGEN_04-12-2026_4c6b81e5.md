# Nachbesserungen – 04.12.2026

## Änderungen in dieser Runde

- Haupt-App: Beim Abmelden wird zusätzlich die zwischengespeicherte Google-Kontoauswahl über `GoogleSignInClient.signOut()` zurückgesetzt. So kann beim nächsten Google-Login bewusst ein anderes Konto gewählt werden.
- Phone-App: Gleiches Zurücksetzen der Google-Kontoauswahl beim Abmelden ergänzt.
- Phone-App: Passwortfeld blendet die Eingabe jetzt aus (`PasswordVisualTransformation`).

## Grenzen der Prüfung

Diese Änderungen wurden im Quelltext vorgenommen. Ein Android-Build, ein Firebase-Deployment,
ein echter Google-OAuth-Login und ein Zwei-Konten-Test konnten in dieser Umgebung nicht
ausgeführt werden. Dafür sind die lokale Android-SDK-/Gradle-Umgebung sowie die passenden
Firebase-/Google-Cloud- und Supabase-Projekteinstellungen erforderlich.
