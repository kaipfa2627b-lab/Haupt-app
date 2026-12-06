package com.example.schulordnerai.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val SchulOrdnerPalette = darkColorScheme(
    primary = Color(0xFF8B7CFF),
    onPrimary = Color(0xFF100B2A),
    primaryContainer = Color(0xFF30265F),
    onPrimaryContainer = Color(0xFFE7E2FF),
    secondary = Color(0xFF4DE1D2),
    onSecondary = Color(0xFF062B2A),
    secondaryContainer = Color(0xFF124A49),
    onSecondaryContainer = Color(0xFFC9FFF9),
    tertiary = Color(0xFFFFB86B),
    onTertiary = Color(0xFF321A00),
    background = Color(0xFF090B18),
    onBackground = Color(0xFFF4F2FF),
    surface = Color(0xFF151A30),
    onSurface = Color(0xFFF4F2FF),
    surfaceVariant = Color(0xFF222944),
    onSurfaceVariant = Color(0xFFB4BCD3),
    outline = Color(0xFF454D70)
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
    darkTheme: Boolean = true,
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = SchulOrdnerPalette,
        typography = Typography,
        shapes = AppShapes,
        content = content
    )
}
