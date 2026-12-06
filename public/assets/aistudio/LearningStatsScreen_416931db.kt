package com.example.schulordnerai

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.Calendar
import com.example.schulordnerai.data.models.Subject

private val StatsNavy = Color(0xFF151A30)
private val StatsPaper = Color(0xFF090B18)
private val StatsCopper = Color(0xFF4DE1D2)

@Composable
fun LearningStatsScreen(
    context: Context,
    subjects: List<Subject>,
    entries: List<LearningHistoryEntry>,
    onBack: () -> Unit
) {
    val accountScope = AccountDataStore.currentUid() ?: "guest"
    val prefs = remember(context, accountScope) {
        AccountDataStore.preferences(context, "SchulOrdnerSettings")
    }
    var dailyGoal by remember(accountScope) {
        mutableIntStateOf(prefs.getInt("learning_daily_goal", 3).coerceIn(1, 20))
    }

    val perSubject = entries.groupingBy { it.subject.ifBlank { "Ohne Fach" } }.eachCount()
    val activities = remember(context, accountScope) { LearningActivityStore.load(context) }
    val correctCount = activities.count { it.correct }
    val wrongCount = activities.count { !it.correct }
    val totalPracticeMs = activities.sumOf { it.durationMs }
    val activityBySubject = activities.groupBy { it.subject.ifBlank { "Ohne Fach" } }
    val allSubjectNames = (perSubject.keys + activityBySubject.keys).distinct().sorted()
    val difficultSubjects = activityBySubject.mapNotNull { (subject, attempts) ->
        val wrong = attempts.count { !it.correct }
        val right = attempts.count { it.correct }
        if (wrong > right) Triple(subject, wrong, right) else null
    }.sortedByDescending { it.second - it.third }.take(5)
        .toList().sortedByDescending { it.second }
    val todayStart = remember {
        Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis
    }
    val todayCount = entries.count { it.createdAt >= todayStart }
    val weekStart = remember {
        Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, -6)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis
    }
    val weekEntries = entries.filter { it.createdAt >= weekStart }
    val dateFormat = remember { SimpleDateFormat("EEE", Locale.GERMANY) }
    val weekCounts = (0..6).map { offset ->
        val day = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, -6 + offset)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val start = day.timeInMillis
        day.add(Calendar.DAY_OF_YEAR, 1)
        val count = entries.count { it.createdAt >= start && it.createdAt < day.timeInMillis }
        dateFormat.format(Date(start)) to count
    }
    val maxWeekCount = (weekCounts.maxOfOrNull { it.second } ?: 0).coerceAtLeast(1)
    val goalProgress = (todayCount.toFloat() / dailyGoal).coerceIn(0f, 1f)

    Column(
        modifier = Modifier.fillMaxSize().background(StatsNavy)
            .verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton(onClick = onBack) { Text("← Zurück", color = Color.White) }
            Text("LERNSTATISTIK", color = StatsCopper, fontWeight = FontWeight.Bold)
        }
        Text("Dein Lernfortschritt", color = Color.White, fontSize = 27.sp, fontWeight = FontWeight.Bold)
        Text(
            "Hier siehst du gespeicherte Lerneinträge. Die Statistik zählt Einträge aus deiner Lernhistorie.",
            color = Color(0xFFD0D9E2), fontSize = 13.sp
        )

        Card(colors = CardDefaults.cardColors(containerColor = StatsPaper), shape = RoundedCornerShape(18.dp)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Heute gelernt", color = StatsNavy, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                Text("$todayCount gespeicherte Lerneinträge heute", color = Color.DarkGray)
                LinearProgressIndicator(
                    progress = { goalProgress },
                    modifier = Modifier.fillMaxWidth().height(9.dp),
                    color = StatsCopper,
                    trackColor = Color(0xFFD9D0C5)
                )
                Text("Tagesziel: $todayCount von $dailyGoal Einträgen", color = StatsNavy, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = {
                        dailyGoal = (dailyGoal - 1).coerceAtLeast(1)
                        prefs.edit().putInt("learning_daily_goal", dailyGoal).apply()
                    }) { Text("−") }
                    OutlinedButton(onClick = {
                        dailyGoal = (dailyGoal + 1).coerceAtMost(20)
                        prefs.edit().putInt("learning_daily_goal", dailyGoal).apply()
                    }) { Text("+ Tagesziel") }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = StatsPaper), shape = RoundedCornerShape(18.dp)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Deine Lernkarten-Ergebnisse", color = StatsNavy, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                Text("$correctCount gewusst · $wrongCount noch zu üben", color = StatsNavy)
                Text("Bewertete Karten: ${activities.size}", color = Color.DarkGray)
                val minutes = totalPracticeMs / 60000
                val seconds = (totalPracticeMs / 1000) % 60
                Text("Gemessene Antwortzeit: ${minutes} Min. ${seconds} Sek.", color = Color.DarkGray)
                Text("Die Antwortzeit wird ab dem Anzeigen der Kartenantwort bis zur Selbsteinschätzung gemessen.", color = Color.DarkGray, fontSize = 12.sp)
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = StatsPaper), shape = RoundedCornerShape(18.dp)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Themen zum Wiederholen", color = StatsNavy, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                if (difficultSubjects.isEmpty()) {
                    Text("Noch keine schwierigen Themen erkannt. Bewerte Lernkarten mit „Noch üben“, wenn du sie wiederholen möchtest.", color = Color.DarkGray)
                } else {
                    difficultSubjects.forEach { (subject, wrong, right) ->
                        Text("$subject: $wrong noch zu üben · $right gewusst", color = StatsNavy)
                    }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = StatsPaper), shape = RoundedCornerShape(18.dp)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Letzte 7 Tage", color = StatsNavy, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                Text("${weekEntries.size} gespeicherte Lerneinträge", color = Color.DarkGray)
                weekCounts.forEach { (day, count) ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(day, color = StatsNavy, modifier = Modifier.width(38.dp))
                        Box(Modifier.weight(1f).height(15.dp).background(Color(0xFFD9D0C5), RoundedCornerShape(8.dp))) {
                            Box(
                                Modifier.fillMaxWidth(count.toFloat() / maxWeekCount)
                                    .fillMaxHeight().background(StatsCopper, RoundedCornerShape(8.dp))
                            )
                        }
                        Text(count.toString(), color = StatsNavy, modifier = Modifier.width(22.dp))
                    }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = StatsPaper), shape = RoundedCornerShape(18.dp)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Lernen pro Fach", color = StatsNavy, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                if (allSubjectNames.isEmpty()) {
                    Text("Noch keine Lerneinträge vorhanden. Wenn du Lernaufgaben mit einer KI-Erklärung speicherst, erscheinen sie hier.", color = Color.DarkGray)
                } else {
                    allSubjectNames.forEach { subject ->
                        val count = entries.count { (it.subject.ifBlank { "Ohne Fach" }) == subject }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Column(Modifier.weight(1f)) {
                                Text(subject, color = StatsNavy, fontWeight = FontWeight.SemiBold)
                                val subjectAttempts = activityBySubject[subject].orEmpty()
                                if (subjectAttempts.isNotEmpty()) {
                                    val subjectMinutes = subjectAttempts.sumOf { it.durationMs } / 60000
                                    Text("${subjectAttempts.count { it.correct }} gewusst · ${subjectAttempts.count { !it.correct }} üben · ${subjectMinutes} Min.", color = Color.DarkGray, fontSize = 12.sp)
                                }
                            }
                            Text("$count Einträge", color = Color.DarkGray)
                        }
                    }
                }
            }
        }
        Text(
            "Hinweis: Ergebnisse werden bei Lernkarten über „Gewusst“ oder „Noch üben“ selbst bewertet. Die gemessene Zeit ist die Zeit vom Anzeigen der Antwort bis zur Bewertung. Die Werte werden lokal gespeichert und mit dem App-Backup gesichert.",
            color = Color(0xFFD0D9E2), fontSize = 12.sp
        )
    }
}
