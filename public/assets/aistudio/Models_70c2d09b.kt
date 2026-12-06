package com.example.schulordnerai.data.models

import androidx.compose.ui.graphics.Color

val Navy = Color(0xFF2B3A67)
val Paper = Color(0xFFF9F7F1)
val Copper = Color(0xFFD4A373)

data class Subject(
    val name: String,
    val color: Color
)

data class BookPage(
    val number: Int,
    val title: String,
    val text: String,
    val imagePath: String? = null
)

data class Worksheet(
    val title: String,
    val text: String,
    val solution: String = "",
    val imagePath: String? = null
)

data class DashboardSearchResult(
    val category: String,
    val title: String,
    val subject: String,
    val destination: String,
    val searchTerm: String,
    val pageIndex: Int = 0
)
