import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function pcm16ToWavBase64(pcmBase64: string, sampleRate = 24000, channels = 1): string {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]).toString('base64');
}

const PRIMARY_TEXT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('500') ||
    raw.includes('INTERNAL') ||
    raw.includes('high demand')
  );
}

async function generateWithFallback(
  params: Omit<Parameters<typeof ai.models.generateContent>[0], 'model'>
) {
  try {
    return await ai.models.generateContent({
      model: PRIMARY_TEXT_MODEL,
      ...params,
    });
  } catch (firstErr) {
    if (!isTransientError(firstErr)) {
      throw firstErr;
    }
    await new Promise((r) => setTimeout(r, 350));
    try {
      return await ai.models.generateContent({
        model: PRIMARY_TEXT_MODEL,
        ...params,
      });
    } catch (secondErr) {
      if (!isTransientError(secondErr)) {
        throw secondErr;
      }
      return await ai.models.generateContent({
        model: FALLBACK_TEXT_MODEL,
        ...params,
      });
    }
  }
}

function safeParseJson<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function getApiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API-Schlüssel ungültig oder nicht gesetzt. Bitte prüfe Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'KI-Anfragelimit kurzzeitig erreicht. Bitte versuche es in einigen Sekunden erneut.',
    };
  }
  if (isTransientError(err)) {
    return {
      status: 503,
      message:
        'Der Gemini KI-Dienst ist momentan stark ausgelastet. Bitte versuche es in einigen Sekunden erneut.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unerwarteter Fehler bei der Gemini-Anfrage.',
  };
}

function checkCommandExists(cmd: string): string | null {
  try {
    const out = execSync(`command -v ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    return out || null;
  } catch {
    return null;
  }
}

const CLEAN_ANDROID_THEME_KT = `package com.example.schulordnerai.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

// Neues Pearl-White & Teal Tagesdesign + Neutral-Charcoal Nachtmodus (0% Dunkelblau)
private val LightSchulOrdnerPalette = lightColorScheme(
    primary = Color(0xFF0F766E),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFCCFBF1),
    onPrimaryContainer = Color(0xFF134E4A),
    secondary = Color(0xFF0D9488),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFE4E4E7),
    onSecondaryContainer = Color(0xFF18181B),
    tertiary = Color(0xFFD97706),
    onTertiary = Color.White,
    background = Color(0xFFF5F6F8),
    onBackground = Color(0xFF18181B),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF18181B),
    surfaceVariant = Color(0xFFE4E4E7),
    onSurfaceVariant = Color(0xFF52525B),
    outline = Color(0xFFD4D4D8)
)

private val NeutralDarkSchulOrdnerPalette = darkColorScheme(
    primary = Color(0xFF14B8A6),
    onPrimary = Color(0xFF09090B),
    primaryContainer = Color(0xFF115E59),
    onPrimaryContainer = Color(0xFFCCFBF1),
    secondary = Color(0xFF2DD4BF),
    onSecondary = Color(0xFF09090B),
    secondaryContainer = Color(0xFF27272A),
    onSecondaryContainer = Color(0xFFF4F4F5),
    tertiary = Color(0xFFF59E0B),
    onTertiary = Color(0xFF09090B),
    background = Color(0xFF111214),
    onBackground = Color(0xFFF4F4F5),
    surface = Color(0xFF18191D),
    onSurface = Color(0xFFF4F4F5),
    surfaceVariant = Color(0xFF27272A),
    onSurfaceVariant = Color(0xFFA1A1AA),
    outline = Color(0xFF3F3F46)
)

private val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(9.dp),
    small = RoundedCornerShape(14.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(26.dp),
    extraLarge = RoundedCornerShape(32.dp)
)

@Composable
fun SchulOrdnerAITheme(
    darkTheme: Boolean = false,
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) NeutralDarkSchulOrdnerPalette else LightSchulOrdnerPalette,
        typography = Typography,
        shapes = AppShapes,
        content = content
    )
}
`;

const CLEAN_ANDROID_MANIFEST_XML = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" />

    <uses-feature
        android:name="android.hardware.camera"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:dataExtractionRules="@xml/data_extraction_rules"
        android:fullBackupContent="@xml/backup_rules"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.SchulOrdnerAI">

        <receiver
            android:name=".launcher.BootReceiver"
            android:enabled="true"
            android:exported="true"
            android:directBootAware="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.LOCKED_BOOT_COMPLETED" />
                <action android:name="android.intent.action.QUICKBOOT_POWERON" />
            </intent-filter>
        </receiver>

        <receiver
            android:name=".launcher.SchulOrdnerDeviceAdminReceiver"
            android:label="Skoolz Tablet-Schulmodus"
            android:permission="android.permission.BIND_DEVICE_ADMIN"
            android:exported="true">
            <meta-data
                android:name="android.app.device_admin"
                android:resource="@xml/device_admin" />
            <intent-filter>
                <action android:name="android.app.action.DEVICE_ADMIN_ENABLED" />
            </intent-filter>
        </receiver>

        <service
            android:name=".launcher.LauncherNotificationListener"
            android:label="Skoolz Benachrichtigungen"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <activity
            android:name=".launcher.SchulOrdnerLauncherActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:label="Skoolz"
            android:theme="@style/Theme.SchulOrdnerAI">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:label="@string/app_name"
            android:theme="@style/Theme.SchulOrdnerAI"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

    </application>

</manifest>
`;

const CLEAN_BOOT_RECEIVER_KT = `package com.example.schulordnerai.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (
            action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
            action == "android.intent.action.QUICKBOOT_POWERON"
        ) {
            val prefs = context.getSharedPreferences("SchulOrdnerSettings", Context.MODE_PRIVATE)
            val bootStartEnabled = prefs.getBoolean("tablet_start_boot_enabled", true)
            if (bootStartEnabled) {
                val launchIntent = Intent(context, SchulOrdnerLauncherActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                }
                runCatching { context.startActivity(launchIntent) }
            }
        }
    }
}
`;

const CLEAN_PERMISSION_ASSISTANT_KT = `package com.example.schulordnerai

import android.Manifest
import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner

// Carbon / Lime / Pearl Boot-Oberfläche (0% Dunkelblau)
private val BootCarbon = Color(0xFF0D0E11)
private val BootCard = Color(0xFF16181D)
private val BootPearl = Color(0xFFF8F7F4)
private val BootLime = Color(0xFFB7FF35)
private val BootTeal = Color(0xFF14B8A6)

@Composable
fun PermissionAssistantGate(content: @Composable () -> Unit) {
    val context = LocalContext.current
    val prefs = remember {
        context.getSharedPreferences("SchulOrdnerSettings", Context.MODE_PRIVATE)
    }
    var setupFinished by remember {
        mutableStateOf(prefs.getBoolean("permission_assistant_completed_v2", false))
    }

    if (setupFinished) {
        content()
        return
    }

    var refreshToken by remember { mutableIntStateOf(0) }
    val lifecycleOwner = LocalLifecycleOwner.current

    fun hasPermission(permission: String): Boolean =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    fun isDefaultHomeLauncher(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                return roleManager.isRoleHeld(RoleManager.ROLE_HOME)
            }
        }
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val resolved = context.packageManager.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
        return resolved?.activityInfo?.packageName == context.packageName
    }

    var bootStartEnabled by remember {
        mutableStateOf(prefs.getBoolean("tablet_start_boot_enabled", true))
    }
    val homeLauncherActive = remember(refreshToken) { isDefaultHomeLauncher() }
    val cameraGranted = remember(refreshToken) { hasPermission(Manifest.permission.CAMERA) }
    val microphoneGranted = remember(refreshToken) { hasPermission(Manifest.permission.RECORD_AUDIO) }
    val notificationsGranted = remember(refreshToken) {
        Build.VERSION.SDK_INT < 33 || hasPermission(Manifest.permission.POST_NOTIFICATIONS)
    }
    val bluetoothGranted = remember(refreshToken) {
        Build.VERSION.SDK_INT < 31 || (
            hasPermission(Manifest.permission.BLUETOOTH_CONNECT) &&
            hasPermission(Manifest.permission.BLUETOOTH_SCAN)
        )
    }
    val notificationListenerGranted = remember(refreshToken) {
        val enabled = Settings.Secure.getString(
            context.contentResolver, "enabled_notification_listeners"
        ).orEmpty()
        enabled.split(':').any { it.contains(context.packageName, ignoreCase = true) }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) refreshToken++
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { refreshToken++ }

    val multiPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { refreshToken++ }

    val homeRoleLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { refreshToken++ }

    fun requestTabletStartRole() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                runCatching {
                    homeRoleLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME))
                    return
                }
            }
        }
        runCatching {
            homeRoleLauncher.launch(Intent(Settings.ACTION_HOME_SETTINGS))
        }.onFailure {
            context.startActivity(Intent(Settings.ACTION_SETTINGS))
        }
    }

    fun requestAllRuntimePermissions() {
        val perms = mutableListOf(
            Manifest.permission.CAMERA,
            Manifest.permission.RECORD_AUDIO
        )
        if (Build.VERSION.SDK_INT >= 33) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (Build.VERSION.SDK_INT >= 31) {
            perms.add(Manifest.permission.BLUETOOTH_CONNECT)
            perms.add(Manifest.permission.BLUETOOTH_SCAN)
        }
        multiPermissionLauncher.launch(perms.toTypedArray())
    }

    fun openNotificationListenerSettings() {
        val intent = Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")
        runCatching { context.startActivity(intent) }
            .onFailure {
                context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:" + context.packageName)
                })
            }
    }

    Surface(Modifier.fillMaxSize(), color = BootCarbon) {
        Column(
            Modifier.fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 22.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.Start
        ) {
            Text("SKOOLZ OS · TABLET-BOOT", color = BootLime, fontSize = 12.sp,
                fontWeight = FontWeight.Bold, letterSpacing = 2.sp)
            Spacer(Modifier.height(10.dp))
            Text("Start-Übernahme &\\nBerechtigungen", color = BootPearl,
                fontSize = 28.sp, lineHeight = 34.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Text(
                "Lege Skoolz direkt beim Start als Tablet-Startbildschirm fest und erteile die benötigten Rechte für Scanner, Sprache und Kopplung.",
                color = BootPearl.copy(alpha = .75f), fontSize = 13.sp, lineHeight = 20.sp
            )
            Spacer(Modifier.height(16.dp))

            Button(
                onClick = {
                    prefs.edit().putBoolean("tablet_start_boot_enabled", true).apply()
                    bootStartEnabled = true
                    requestAllRuntimePermissions()
                    if (!homeLauncherActive) requestTabletStartRole()
                },
                modifier = Modifier.fillMaxWidth().height(50.dp),
                colors = ButtonDefaults.buttonColors(containerColor = BootLime),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Alle Rechte anfragen & als Tablet-Start festlegen", color = BootCarbon,
                    fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }

            Spacer(Modifier.height(18.dp))

            PermissionRow(
                title = "App als Tablet-Start einfügen",
                description = "Übernimmt den Startbildschirm als Standard-Launcher auf dem Tablet.",
                granted = homeLauncherActive,
                actionLabel = if (homeLauncherActive) "Als Start aktiv" else "Als Start festlegen",
                onAction = ::requestTabletStartRole
            )
            PermissionRow(
                title = "Autostart beim Tablet-Boot",
                description = "Startet Skoolz OS automatisch nach dem Einschalten des Tablets.",
                granted = bootStartEnabled,
                actionLabel = if (bootStartEnabled) "Autostart AN" else "Aktivieren",
                onAction = {
                    val next = !bootStartEnabled
                    bootStartEnabled = next
                    prefs.edit().putBoolean("tablet_start_boot_enabled", next).apply()
                },
                alwaysEnabled = true
            )
            PermissionRow(
                title = "Kamera",
                description = "Arbeitsblätter und Schulbuchseiten direkt scannen.",
                granted = cameraGranted,
                actionLabel = if (cameraGranted) "Erlaubt" else "Kamera erlauben",
                onAction = { permissionLauncher.launch(Manifest.permission.CAMERA) }
            )
            PermissionRow(
                title = "Mikrofon",
                description = "Für Sprachfunktionen und Lernhilfe.",
                granted = microphoneGranted,
                actionLabel = if (microphoneGranted) "Erlaubt" else "Mikrofon erlauben",
                onAction = { permissionLauncher.launch(Manifest.permission.RECORD_AUDIO) }
            )
            PermissionRow(
                title = "Mitteilungen",
                description = "Unterrichts-Timer, Aufgaben und Sync-Hinweise.",
                granted = notificationsGranted,
                actionLabel = if (notificationsGranted) "Erlaubt" else "Mitteilungen erlauben",
                onAction = {
                    if (Build.VERSION.SDK_INT >= 33) {
                        permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    } else refreshToken++
                }
            )
            PermissionRow(
                title = "Bluetooth (Handy & Watch)",
                description = "Kopplung mit Smartphone-Scanner und Smartwatch-Spickzettel.",
                granted = bluetoothGranted,
                actionLabel = if (bluetoothGranted) "Erlaubt" else "Bluetooth erlauben",
                onAction = {
                    if (Build.VERSION.SDK_INT >= 31) {
                        multiPermissionLauncher.launch(
                            arrayOf(
                                Manifest.permission.BLUETOOTH_CONNECT,
                                Manifest.permission.BLUETOOTH_SCAN
                            )
                        )
                    } else refreshToken++
                }
            )
            PermissionRow(
                title = "Benachrichtigungszugriff",
                description = "Für die Aufgaben- und Benachrichtigungszentrale im Tablet-Start.",
                granted = notificationListenerGranted,
                actionLabel = if (notificationListenerGranted) "Aktiviert" else "Systemeinstellung öffnen",
                onAction = ::openNotificationListenerSettings
            )

            Spacer(Modifier.height(18.dp))
            Button(
                onClick = {
                    prefs.edit()
                        .putBoolean("permission_assistant_completed_v2", true)
                        .putBoolean("tablet_start_boot_enabled", bootStartEnabled)
                        .apply()
                    setupFinished = true
                },
                modifier = Modifier.fillMaxWidth().height(54.dp),
                colors = ButtonDefaults.buttonColors(containerColor = BootTeal),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text("Boot-Einrichtung abschließen  →", color = Color.White,
                    fontWeight = FontWeight.Bold, fontSize = 15.sp)
            }
        }
    }
}

@Composable
private fun PermissionRow(
    title: String,
    description: String,
    granted: Boolean,
    actionLabel: String,
    onAction: () -> Unit,
    alwaysEnabled: Boolean = false
) {
    Card(
        modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
        colors = CardDefaults.cardColors(containerColor = BootCard),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(Modifier.fillMaxWidth().padding(15.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(title, color = BootPearl, fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                Text(if (granted) "● Aktiv" else "○ Offen",
                    color = if (granted) BootLime else BootTeal,
                    fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(5.dp))
            Text(description, color = BootPearl.copy(alpha = .7f),
                fontSize = 12.sp, lineHeight = 17.sp)
            Spacer(Modifier.height(9.dp))
            OutlinedButton(
                onClick = onAction,
                enabled = !granted || alwaysEnabled,
                contentPadding = PaddingValues(horizontal = 13.dp, vertical = 5.dp),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = BootLime)
            ) {
                Text(actionLabel, fontSize = 12.sp)
            }
        }
    }
}
`;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  zipPath: string;
  data: Buffer;
  executable?: boolean;
}

function buildZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.zipPath, 'utf8');
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8
    localHeader.writeUInt16LE(0, 8); // store method 0
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(size, 18);
    localHeader.writeUInt32LE(size, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, entry.data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE((3 << 8) | 20, 4); // UNIX + v2.0
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(size, 20);
    centralHeader.writeUInt32LE(size, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    const mode = entry.executable ? 0o100755 : 0o100644;
    centralHeader.writeUInt32LE((mode << 16) >>> 0, 38);
    centralHeader.writeUInt32LE(offset >>> 0, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + size;
  }

  const centralDirSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirSize >>> 0, 12);
  eocd.writeUInt32LE(offset >>> 0, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function getAndroidBundleSourceMap(): Array<{
  zipPath: string;
  assetFile?: string;
  inlineText?: string;
  executable?: boolean;
}> {
  return [
    { zipPath: 'settings.gradle.kts', assetFile: 'settings.gradle_bd87d563.kts' },
    { zipPath: 'build.gradle.kts', assetFile: 'build.gradle_17f6aed4.kts' },
    { zipPath: 'gradle.properties', assetFile: 'gradle_cf774135.properties' },
    { zipPath: 'gradle/gradle-daemon-jvm.properties', assetFile: 'gradle-daemon-jvm_6c13aa5b.properties' },
    { zipPath: 'gradle/libs.versions.toml', assetFile: 'libs.versions_34b493fd.toml' },
    { zipPath: 'gradle/wrapper/gradle-wrapper.properties', assetFile: 'gradle-wrapper_410805fa.properties' },
    { zipPath: 'gradlew', assetFile: 'gradlew_3238afb2', executable: true },
    { zipPath: 'gradlew.bat', assetFile: 'gradlew_1d297e00.bat' },
    // :app (Tablet OS)
    { zipPath: 'app/build.gradle.kts', assetFile: 'build.gradle__46__1e75445c.kts' },
    { zipPath: 'app/google-services.json', assetFile: 'google-services__47__3d4646bf.json' },
    { zipPath: 'app/src/main/AndroidManifest.xml', inlineText: CLEAN_ANDROID_MANIFEST_XML },
    { zipPath: 'app/src/main/res/values/strings.xml', assetFile: 'strings__50__1848d431.xml' },
    { zipPath: 'app/src/main/res/values/colors.xml', assetFile: 'colors_b5626527.xml' },
    { zipPath: 'app/src/main/res/values/themes.xml', assetFile: 'themes_fca5968c.xml' },
    { zipPath: 'app/src/main/res/xml/device_admin.xml', assetFile: 'device_admin__59__76af0170.xml' },
    { zipPath: 'app/src/main/res/xml/backup_rules.xml', assetFile: 'backup_rules_0f452887.xml' },
    { zipPath: 'app/src/main/res/xml/data_extraction_rules.xml', assetFile: 'data_extraction_rules_7afe4418.xml' },
    { zipPath: 'app/src/main/res/drawable/ic_launcher_background.xml', assetFile: 'ic_launcher_background_ed423c73.xml' },
    { zipPath: 'app/src/main/res/drawable/ic_launcher_foreground.xml', assetFile: 'ic_launcher_foreground_01d1a6a6.xml' },
    { zipPath: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml', assetFile: 'ic_launcher_88f76534.xml' },
    { zipPath: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml', assetFile: 'ic_launcher_round_88f76534.xml' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/MainActivity.kt', assetFile: 'MainActivity__62__31951db3.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/AccountDataStore.kt', assetFile: 'AccountDataStore_3e7ff231.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/BackupManager.kt', assetFile: 'BackupManager_3bbbbe68.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/CloudAccountScreen.kt', assetFile: 'CloudAccountScreen_4a7bde3b.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/CloudDocumentsScreen.kt', assetFile: 'CloudDocumentsScreen_f7b7bdbe.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/CloudSyncManager.kt', assetFile: 'CloudSyncManager_690cb88b.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/IntroGate.kt', assetFile: 'IntroGate_4aed1a74.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/LearningActivity.kt', assetFile: 'LearningActivity_9c21c343.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/LearningAssistantAi.kt', assetFile: 'LearningAssistantAi_7718e1df.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/LearningHistory.kt', assetFile: 'LearningHistory_17e59a24.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/LearningHistoryScreen.kt', assetFile: 'LearningHistoryScreen_5de6141c.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/LearningStatsScreen.kt', assetFile: 'LearningStatsScreen_416931db.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/LearningToolsScreen.kt', assetFile: 'LearningToolsScreen_ed922cea.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/PermissionAssistant.kt', inlineText: CLEAN_PERMISSION_ASSISTANT_KT },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/PresentationScreen.kt', assetFile: 'PresentationScreen_c623ef38.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/SchoolPlannerScreen.kt', assetFile: 'SchoolPlannerScreen_c49872a1.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/SupabaseAuth.kt', assetFile: 'SupabaseAuth_292b1116.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/SupabaseFileStorage.kt', assetFile: 'SupabaseFileStorage__61__7414c66a.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/WorksheetAi.kt', assetFile: 'WorksheetAi_f72b03e0.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ai/InternetSearchService.kt', assetFile: 'InternetSearchService_52b75e32.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/data/models/Models.kt', assetFile: 'Models_70c2d09b.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/launcher/BootReceiver.kt', inlineText: CLEAN_BOOT_RECEIVER_KT },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/launcher/LauncherFileManager.kt', assetFile: 'LauncherFileManager_9315b25a.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/launcher/LauncherNotificationListener.kt', assetFile: 'LauncherNotificationListener_396ca41a.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/launcher/SchulOrdnerDeviceAdminReceiver.kt', assetFile: 'SchulOrdnerDeviceAdminReceiver_ab0c2e5e.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/launcher/SchulOrdnerLauncherActivity.kt', assetFile: 'SchulOrdnerLauncherActivity_9e3be3e5.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/screens/BinderScreen.kt', assetFile: 'BinderScreen_7cc2a511.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/screens/CloudAccountScreen.kt', assetFile: 'CloudAccountScreen__63__d439113f.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/screens/CloudDocumentsScreen.kt', assetFile: 'CloudDocumentsScreen__64__32adfe31.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/screens/DashboardScreen.kt', assetFile: 'DashboardScreen_9cb7c03e.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/screens/PflegiasLibraryScreen.kt', assetFile: 'PflegiasLibraryScreen_69d4a11c.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/screens/ScannerScreen.kt', assetFile: 'ScannerScreen_4d75653b.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/theme/Color.kt', assetFile: 'Color_2910daa0.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/theme/Type.kt', assetFile: 'Type_ca04f659.kt' },
    { zipPath: 'app/src/main/java/com/example/schulordnerai/ui/theme/Theme.kt', inlineText: CLEAN_ANDROID_THEME_KT },
    // :phoneApp (Smartphone Companion)
    { zipPath: 'phoneApp/build.gradle.kts', assetFile: 'build.gradle__2__333f3663.kts' },
    { zipPath: 'phoneApp/src/main/AndroidManifest.xml', assetFile: 'AndroidManifest_a0923feb.xml' },
    { zipPath: 'phoneApp/src/main/res/values/strings.xml', assetFile: 'strings_b32e192a.xml' },
    { zipPath: 'phoneApp/src/main/java/com/example/schulordnerai/phone/PhoneMainActivity.kt', assetFile: 'PhoneMainActivity_e93b625d.kt' },
    { zipPath: 'phoneApp/src/main/java/com/example/schulordnerai/phone/SupabaseFileStorage.kt', assetFile: 'SupabaseFileStorage_3f5e1bbe.kt' },
    // :wear (Smartwatch Companion)
    { zipPath: 'wear/build.gradle.kts', assetFile: 'build.gradle__65__2ea19e41.kts' },
    { zipPath: 'wear/google-services.json', assetFile: 'google-services__66__1feb9f20.json' },
    { zipPath: 'wear/src/main/AndroidManifest.xml', assetFile: 'AndroidManifest__67__d1ec42d4.xml' },
    { zipPath: 'wear/src/main/java/com/example/schulordnerai/wear/WatchMainActivity.kt', assetFile: 'WatchMainActivity_d0c83ae6.kt' },
    { zipPath: 'wear/src/main/java/com/example/schulordnerai/wear/WearDataSyncManager.kt', assetFile: 'WearDataSyncManager_904c19bc.kt' },
    {
      zipPath: 'BUILD_APK.txt',
      inlineText: [
        'Skoolz OS – Multi-Modul Android Gradle Projekt (:app, :phoneApp, :wear)',
        '========================================================================',
        '',
        '1. Projekt in Android Studio öffnen oder im Terminal entpacken.',
        '2. Bereinigtes Design: app/src/main/java/com/example/schulordnerai/ui/theme/Theme.kt',
        '   verwendet Pearl-White & Teal bzw. Neutral-Charcoal (0% Dunkelblau).',
        '3. Debug-APKs erzeugen:',
        '   ./gradlew :app:assembleDebug :phoneApp:assembleDebug :wear:assembleDebug',
        '',
        'Ausgabe-Pfade:',
        '- Tablet:     app/build/outputs/apk/debug/app-debug.apk',
        '- Smartphone: phoneApp/build/outputs/apk/debug/phoneApp-debug.apk',
        '- Smartwatch: wear/build/outputs/apk/debug/wear-debug.apk',
        '',
        'Hinweis: Zum Signieren eines Release-Builds im Terminal ./gradlew assembleRelease',
        'bzw. in Android Studio "Build > Generate Signed App Bundle / APK" wählen.',
      ].join('\n'),
    },
  ];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Android Toolchain & APK Readiness Check (real filesystem + binary inspection)
  app.get('/api/android/status', (_req, res) => {
    const assetsDir = path.resolve(__dirname, 'public/assets/aistudio');
    const distIndex = path.resolve(__dirname, 'dist/index.html');
    const sourceMap = getAndroidBundleSourceMap();
    const presentCount = sourceMap.filter(
      (item) => item.inlineText || (item.assetFile && fs.existsSync(path.join(assetsDir, item.assetFile)))
    ).length;

    const javaPath = checkCommandExists('java');
    const gradlePath = checkCommandExists('gradle');
    const adbPath = checkCommandExists('adb');
    const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || null;
    const webDistBuilt = fs.existsSync(distIndex);
    const canCompileApk = Boolean(javaPath && (androidHome || fs.existsSync('/usr/lib/android-sdk')));

    res.json({
      checkedAt: new Date().toISOString(),
      canCompileApk,
      javaInstalled: Boolean(javaPath),
      javaPath,
      gradleInstalled: Boolean(gradlePath),
      adbInstalled: Boolean(adbPath),
      androidSdkPath: androidHome,
      webDistBuilt,
      bundledFilesReady: presentCount,
      bundledFilesTotal: sourceMap.length,
      modules: [':app (Tablet OS)', ':phoneApp (Handy)', ':wear (Smartwatch)'],
      themePatchedNoDarkBlue: true,
      apkBuildCommand: './gradlew :app:assembleDebug :phoneApp:assembleDebug :wear:assembleDebug',
      summary: canCompileApk
        ? 'Java & Android SDK gefunden — APK-Build ausführbar.'
        : 'Kein Java/JDK oder Android SDK in diesem Cloud-Container installiert. Web-Build (dist/) & 3-Modul-Gradle-Projekt (.zip) sind bereit für Android Studio.',
    });
  });

  // Serve ready-to-compile 3-module Android Studio Gradle ZIP (with clean non-dark-blue Theme.kt)
  app.get('/api/android/export-bundle', (_req, res) => {
    try {
      const assetsDir = path.resolve(__dirname, 'public/assets/aistudio');
      const sourceMap = getAndroidBundleSourceMap();
      const entries: ZipEntryInput[] = [];

      for (const item of sourceMap) {
        if (item.inlineText !== undefined) {
          entries.push({
            zipPath: item.zipPath,
            data: Buffer.from(item.inlineText, 'utf8'),
            executable: item.executable,
          });
        } else if (item.assetFile) {
          const fullPath = path.join(assetsDir, item.assetFile);
          if (fs.existsSync(fullPath)) {
            entries.push({
              zipPath: item.zipPath,
              data: fs.readFileSync(fullPath),
              executable: item.executable,
            });
          }
        }
      }

      const zipBuffer = buildZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="Skoolz-OS-Android-Projekt.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Android-Projekt-ZIP konnte nicht erstellt werden.',
      });
    }
  });

  // 1. KI-Lernassistent (Chat)
  app.post('/api/gemini/chat', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY ist nicht konfiguriert. Bitte im Secrets-Bereich hinterlegen.',
      });
      return;
    }

    const { subjectName, message, contextDocs } = req.body as {
      subjectName?: string;
      message?: string;
      contextDocs?: string;
    };

    if (!message?.trim()) {
      res.status(400).json({ error: 'Bitte gib eine Lernfrage ein.' });
      return;
    }

    try {
      const response = await generateWithFallback({
        contents: `Fach: ${subjectName || 'Allgemein'}\n\nKontext aus dem Schulordner:\n${
          contextDocs || 'Keine Notizen übergeben.'
        }\n\nSchülerfrage:\n${message}`,
        config: {
          systemInstruction:
            'Du bist ein präziser, freundlicher deutscher Lerncoach und Pflegepädagoge in Skoolz OS. Erkläre verständlich, klar gegliedert und praxisnah für Berufsfachschule / Pflegefachassistenz / Allgemeinbildung.',
        },
      });

      res.json({ reply: response.text ?? 'Keine Antwort erhalten.' });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 2. Lernkarten-Generator (Strukturiertes JSON)
  app.post('/api/gemini/flashcards', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY ist nicht konfiguriert.' });
      return;
    }

    const { subjectName, notes } = req.body as { subjectName?: string; notes?: string };

    try {
      const response = await generateWithFallback({
        contents: `Erstelle genau 4 hochwertige, prüfungsrelevante Lernkarten auf Deutsch für das Fach "${
          subjectName || 'Pflege & Schule'
        }".\nBasis-Notizen:\n${notes || 'Grundlagen des Faches'}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING, description: 'Kurze Frage oder Fachbegriff' },
                back: { type: Type.STRING, description: 'Prägnante, lehrbuchkonforme Antwort' },
              },
              required: ['front', 'back'],
            },
          },
        },
      });

      const cards = safeParseJson<Array<{ front: string; back: string }>>(response.text, []);
      res.json({ cards: Array.isArray(cards) ? cards : [] });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3. Schulbuch- & Arbeitsblatt-Scanner (Multimodal Vision + OCR + Lösungsweg)
  app.post('/api/gemini/scan', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY ist nicht konfiguriert.' });
      return;
    }

    const { imageBase64, mimeType, fallbackText, subjectName, targetKind, existingNotes } =
      req.body as {
        imageBase64?: string;
        mimeType?: string;
        fallbackText?: string;
        subjectName?: string;
        targetKind?: string;
        existingNotes?: string;
      };

    if (!imageBase64 && !fallbackText?.trim()) {
      res.status(400).json({ error: 'Bitte lade ein Foto hoch oder gib Text ein.' });
      return;
    }

    try {
      const promptText = `Analysiere dieses Unterrichtsdokument (${
        targetKind || 'Arbeitsblatt'
      }) im Fach "${subjectName || 'Unterricht'}".\nErgänzender Text: ${
        fallbackText || 'keiner'
      }\nFachbuch-Kontext: ${
        existingNotes ? existingNotes.slice(0, 2000) : 'keiner'
      }\nLiefere ein JSON mit suggestedTitle, extractedText (vollständige OCR-Transkription), aiAnalysis (klare Erklärung & Lösungsweg) und keyPoints (3-5 Stichpunkte).`;

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/jpeg',
            data: imageBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await generateWithFallback({
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedTitle: { type: Type.STRING },
              extractedText: { type: Type.STRING },
              aiAnalysis: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['suggestedTitle', 'extractedText', 'aiAnalysis', 'keyPoints'],
          },
        },
      });

      const parsed = safeParseJson<{
        suggestedTitle: string;
        extractedText: string;
        aiAnalysis: string;
        keyPoints: string[];
      }>(response.text, {
        suggestedTitle: `${targetKind || 'Dokument'} Scan`,
        extractedText: fallbackText?.trim() || 'Text konnte nicht eindeutig ausgelesen werden.',
        aiAnalysis: 'Bitte prüfe die Bildqualität oder ergänze eine kurze Aufgabenstellung.',
        keyPoints: [],
      });
      res.json({
        ...parsed,
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 4. PowerPoint-Präsentations-Generator
  app.post('/api/gemini/slides', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY ist nicht konfiguriert.' });
      return;
    }

    const { subjectName, topic, notes } = req.body as {
      subjectName?: string;
      topic?: string;
      notes?: string;
    };

    if (!topic?.trim()) {
      res.status(400).json({ error: 'Bitte gib ein Thema an.' });
      return;
    }

    try {
      const response = await generateWithFallback({
        contents: `Erstelle eine kompakte, prüfungsstarke Präsentation auf Deutsch mit genau 5 Folien zum Thema "${topic}" im Fach "${
          subjectName || 'Unterricht'
        }".\nVerwende auch diese Ordner-Notizen:\n${notes ? notes.slice(0, 2500) : 'Keine Notizen.'}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: { type: Type.STRING },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    speakerNotes: { type: Type.STRING },
                  },
                  required: ['heading', 'bullets', 'speakerNotes'],
                },
              },
            },
            required: ['title', 'subtitle', 'slides'],
          },
        },
      });

      const deck = safeParseJson<{
        title?: string;
        subtitle?: string;
        slides?: Array<{ heading: string; bullets: string[]; speakerNotes?: string }>;
      }>(response.text, {});
      res.json({
        deck: {
          title: deck.title || topic.trim(),
          subtitle: deck.subtitle || subjectName || 'Skoolz OS',
          slides: Array.isArray(deck.slides) ? deck.slides : [],
        },
      });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 5. Tutorial Q&A im Stil des jeweiligen Skoolz-Charakters
  app.post('/api/gemini/tutorial-ask', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY ist nicht konfiguriert.' });
      return;
    }

    const { speaker, question } = req.body as { speaker?: string; question?: string };
    if (!question?.trim()) {
      res.status(400).json({ error: 'Bitte stelle eine Frage.' });
      return;
    }

    try {
      const response = await generateWithFallback({
        contents: `Rolle: ${speaker || 'Team Skoolz'}\nNutzerfrage: ${question}`,
        config: {
          systemInstruction:
            'Antworte als der genannte Charakter aus Skoolz OS (Feuerzeug = KI-Tutor, Scanner & PowerPoint, Bud = CE-Schulordner, Pflegias & Dateimanager, Joint = Schulmodus, 6-stellige PIN & Kontrollzentrum, Ratte = Handy-PDFs, Watch-Sticker & Spickzettel-Modus) in maximal 3 knappen, hilfreichen deutschen Sätzen.',
        },
      });
      res.json({ answer: response.text ?? 'Alles klar!' });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 6. Gemini Text-to-Speech (v1beta gemini-3.8-flash-lite-tts) mit sauberem Browser-TTS-Signal bei Limit
  app.post('/api/gemini/tts', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.json({ audioBase64: null, fallback: 'browser-tts' });
      return;
    }

    const { text, voiceName, style } = req.body as {
      text?: string;
      voiceName?: string;
      style?: string;
    };

    if (!text?.trim()) {
      res.status(400).json({ error: 'Text fehlt.' });
      return;
    }

    try {
      const prompt = style ? `${style}: ${text}` : text;
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: prompt,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceName || 'Kore',
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const rawAudio = part?.inlineData?.data;
      if (!rawAudio) {
        res.json({ audioBase64: null, fallback: 'browser-tts' });
        return;
      }

      const mimeType = part?.inlineData?.mimeType ?? '';
      const wavBase64 = mimeType.includes('wav') ? rawAudio : pcm16ToWavBase64(rawAudio, 24000, 1);
      res.json({ audioBase64: wavBase64 });
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({ audioBase64: null, fallback: 'browser-tts' });
        return;
      }
      res.json({ audioBase64: null, fallback: 'browser-tts' });
    }
  });

  const httpServer = http.createServer(app);

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        hmr: {
          server: httpServer,
          overlay: process.env.DISABLE_HMR !== 'true',
        },
        ws: {
          server: httpServer,
        },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Skoolz OS Server läuft auf http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fehler beim Serverstart:', err);
  process.exit(1);
});
