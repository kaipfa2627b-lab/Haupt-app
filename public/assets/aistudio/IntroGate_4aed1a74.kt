package com.example.schulordnerai

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

/** First-launch cinematic intro. It never blocks the app: users can skip immediately. */
@Composable
fun IntroGateScreen(content: @Composable () -> Unit) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val prefs = remember { context.getSharedPreferences("SchulOrdnerSettings", android.content.Context.MODE_PRIVATE) }
    var showIntro by remember { mutableStateOf(!prefs.getBoolean("bone31_intro_seen", false)) }

    if (!showIntro) {
        content()
    } else {
        var reveal by remember { mutableStateOf(false) }
        var finished by remember { mutableStateOf(false) }
        val scale by animateFloatAsState(if (reveal) 1f else 1.10f, tween(5200, easing = FastOutSlowInEasing), label = "introZoom")
        val imageAlpha by animateFloatAsState(if (reveal) 1f else 0f, tween(900), label = "introFade")

        LaunchedEffect(Unit) {
            reveal = true
            delay(6500)
            finished = true
        }
        LaunchedEffect(finished) {
            if (finished) {
                prefs.edit().putBoolean("bone31_intro_seen", true).apply()
                showIntro = false
            }
        }

        Box(Modifier.fillMaxSize().background(Color(0xFF090B18))) {
            Image(
                painter = painterResource(R.drawable.intro_bone31),
                contentDescription = "BONE_31 Comic-Intro für SchulOrdner AI",
                modifier = Modifier.fillMaxSize().scale(scale).alpha(imageAlpha),
                contentScale = ContentScale.Crop
            )
            Box(
                Modifier.fillMaxWidth().align(Alignment.BottomCenter).height(190.dp)
                    .background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xF2090B18), Color(0xFF090B18))))
            )
            Column(
                Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(horizontal = 24.dp, vertical = 26.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text("BONE_31 PRESENTS", color = Color(0xFF4DE1D2), fontSize = 12.sp, fontWeight = FontWeight.Black, letterSpacing = 3.sp)
                Spacer(Modifier.height(6.dp))
                Text("SCHULORDNER AI", color = Color.White, fontSize = 28.sp, fontWeight = FontWeight.Black, textAlign = TextAlign.Center)
                Text("LERNEN. PLANEN. BESTEHEN.", color = Color(0xFF4DE1D2), fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
                Spacer(Modifier.height(18.dp))
                LinearProgressIndicator(
                    progress = { if (reveal) 0.88f else 0.08f },
                    modifier = Modifier.fillMaxWidth(0.58f).height(3.dp).clip(RoundedCornerShape(8.dp)),
                    color = Color(0xFF4DE1D2), trackColor = Color.White.copy(alpha = 0.18f)
                )
                Spacer(Modifier.height(12.dp))
                TextButton(onClick = {
                    prefs.edit().putBoolean("bone31_intro_seen", true).apply()
                    showIntro = false
                }) { Text("INTRO ÜBERSPRINGEN", color = Color.White.copy(alpha = 0.78f), fontSize = 11.sp, letterSpacing = 1.sp) }
            }
        }
    }
}
