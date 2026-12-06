# SchulOrdnerAI – Supabase Storage (private bucket)

## Einrichtung in Supabase

1. Authentication -> Third-Party Auth öffnen und Firebase als Provider mit Projekt-ID `schulordner-ai` konfigurieren.
2. Storage -> Bucket `school-scans` anlegen bzw. öffnen.
3. **Public bucket ausschalten**. Der Bucket muss privat sein.
4. Im SQL Editor die nachstehenden Policies ausführen.

```sql
-- Vorherige Projekt-Policies entfernen, falls vorhanden
drop policy if exists "Firebase users can upload only into their own folder" on storage.objects;
drop policy if exists "Firebase users can update only their own files" on storage.objects;
drop policy if exists "Firebase upload policy" on storage.objects;
drop policy if exists "Firebase users access only their own files" on storage.objects;

-- Zugriff (lesen, hochladen, aktualisieren, löschen) ausschließlich auf users/{Firebase-UID}/...
create policy "Firebase users access only their own files"
on storage.objects
for all
to public
using (
  bucket_id = 'school-scans'
  and (storage.foldername(name))[1] = 'users'
  and (storage.foldername(name))[2] = (auth.jwt() ->> 'sub')
)
with check (
  bucket_id = 'school-scans'
  and (storage.foldername(name))[1] = 'users'
  and (storage.foldername(name))[2] = (auth.jwt() ->> 'sub')
);
```

## App-Verhalten

- Neue Uploads speichern nur noch den Storage-Objektpfad `users/{uid}/...` in Firestore, nicht mehr eine öffentliche URL.
- Die Tablet-App fordert beim Anzeigen für jedes Objekt eine kurzlebige signierte URL an (Standard: 1 Stunde). Das erfordert eine gültige Firebase-Sitzung und die passende RLS-Policy.
- Bestehende Firestore-Einträge mit früheren `.../object/public/school-scans/...`-URLs werden beim Anzeigen in den Objektpfad umgewandelt und ebenfalls signiert. Sie funktionieren nach Umstellung auf privat weiter, sofern das Objekt im Bucket vorhanden ist.
- Signierte URLs sind zeitlich begrenzt und sollten nicht als dauerhafte Daten in Firestore gespeichert werden.

## Wichtige Hinweise

- Der Publishable Key in der App ist kein Geheimnis. Niemals `service_role` oder `sb_secret_` in die App einbauen.
- Vor der Umstellung muss Firebase als Third-Party-Auth-Anbieter in Supabase korrekt eingerichtet sein. Sonst schlagen Uploads und Signed-URL-Anfragen mit HTTP 401/403 fehl.
- Vorhandene Dateien bleiben im Bucket. Die Umstellung auf privat ändert lediglich den Abrufschutz; teste danach das Öffnen älterer und neuer Scans mit zwei verschiedenen Konten.
- Firebase Storage wird nicht automatisch migriert.
