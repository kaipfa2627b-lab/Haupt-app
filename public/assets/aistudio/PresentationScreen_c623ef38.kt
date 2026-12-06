package com.example.schulordnerai

import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

private val PptNavy = Color(0xFF151A30)
private val PptPaper = Color(0xFF090B18)
private val PptCopper = Color(0xFF4DE1D2)

@Composable
fun PresentationScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    var title by remember { mutableStateOf("") }
    var subtitle by remember { mutableStateOf("Gruppenarbeit") }
    var group by remember { mutableStateOf("") }
    var content by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("") }
    val createFile = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/vnd.openxmlformats-officedocument.presentationml.presentation")) { uri ->
        if (uri != null) {
            runCatching { writePresentation(context, uri, title, subtitle, group, content) }
                .onSuccess { status = "PowerPoint wurde gespeichert. Du kannst sie jetzt in PowerPoint bearbeiten." }
                .onFailure { status = "Speichern fehlgeschlagen: ${it.localizedMessage ?: "Unbekannter Fehler"}" }
        }
    }
    Column(Modifier.fillMaxSize().background(PptNavy).verticalScroll(rememberScrollState()).padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            OutlinedButton(onClick = onBack) { Text("← Zurück", color = Color.White) }
            Text("PowerPoint", color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
        }
        Text("Erstelle eine Präsentation für deine Gruppenarbeit. Jeder Abschnitt nach --- wird eine eigene Folie.", color = Color.LightGray)
        Card(colors = CardDefaults.cardColors(containerColor = PptPaper)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Präsentationsdaten", color = PptNavy, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                OutlinedTextField(title, { title = it }, label = { Text("Thema / Titel") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(subtitle, { subtitle = it }, label = { Text("Untertitel") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(group, { group = it }, label = { Text("Gruppenmitglieder (optional)") }, modifier = Modifier.fillMaxWidth())
            }
        }
        Card(colors = CardDefaults.cardColors(containerColor = PptPaper)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Folieninhalte", color = PptNavy, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                Text("Schreibe pro Folie eine Überschrift in die erste Zeile und darunter die Stichpunkte. Trenne Folien mit einer Zeile ---.", color = Color.DarkGray, fontSize = 13.sp)
                OutlinedTextField(content, { content = it }, label = { Text("Inhalte deiner Präsentation") }, modifier = Modifier.fillMaxWidth().heightIn(min = 240.dp), minLines = 10)
                Button(onClick = {
                    val safeName = title.trim().ifBlank { "SchulOrdnerAI-Praesentation" }.replace(Regex("[^A-Za-z0-9ÄÖÜäöüß _-]"), "").take(60)
                    createFile.launch("$safeName.pptx")
                }, enabled = title.isNotBlank() && content.isNotBlank(), modifier = Modifier.fillMaxWidth()) { Text("PowerPoint (.pptx) erstellen") }
                if (status.isNotBlank()) Text(status, color = PptNavy, fontWeight = FontWeight.SemiBold)
            }
        }
        Text("Tipp: Die Präsentation enthält eine Titelfolie und anschließend eine Folie je Abschnitt. Die Datei bleibt vollständig bearbeitbar.", color = Color.LightGray, fontSize = 12.sp)
    }
}

private fun writePresentation(context: Context, uri: Uri, title: String, subtitle: String, group: String, raw: String) {
    val sections = raw.split(Regex("(?m)^\\s*---\\s*$")).map { it.trim() }.filter { it.isNotBlank() }
    val slides = mutableListOf<Pair<String, List<String>>>()
    slides.add(title to listOf(subtitle, group).filter { it.isNotBlank() })
    sections.forEachIndexed { index, section ->
        val lines = section.lines().map { it.trim() }.filter { it.isNotBlank() }
        val heading = lines.firstOrNull() ?: "Folie ${index + 1}"
        slides.add(heading to lines.drop(1).ifEmpty { listOf(" ") })
    }
    context.contentResolver.openOutputStream(uri)?.use { output ->
        ZipOutputStream(output).use { zip ->
            fun add(path: String, value: String) { zip.putNextEntry(ZipEntry(path)); zip.write(value.toByteArray(Charsets.UTF_8)); zip.closeEntry() }
            add("[Content_Types].xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${slides.indices.joinToString("") { "<Override PartName=\"/ppt/slides/slide${it + 1}.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.slide+xml\"/>" }}</Types>""")
            add("_rels/.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>""")
            val ids = slides.indices.joinToString("") { "<p:sldId id=\"${256 + it}\" r:id=\"rId${it + 1}\"/>" }
            val masterRid = slides.size + 1
            add("ppt/presentation.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId$masterRid"/></p:sldMasterIdLst><p:sldIdLst>$ids</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>""")
            val presRels = slides.indices.joinToString("") { "<Relationship Id=\"rId${it + 1}\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide\" Target=\"slides/slide${it + 1}.xml\"/>" } + "<Relationship Id=\"rId$masterRid\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster\" Target=\"slideMasters/slideMaster1.xml\"/>"
            add("ppt/_rels/presentation.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">$presRels</Relationships>""")
            slides.forEachIndexed { index, slide ->
                val titleShape = textShape(2, slide.first, 650000, 500000, 10800000, 1100000, 3400, true, "0B1926")
                val bodyText = slide.second.joinToString("\n") { "• $it" }
                val bodyShape = textShape(3, bodyText, 850000, 1900000, 10500000, 4000000, 2200, false, "263746")
                val slideXml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>$titleShape$bodyShape</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>"""
                add("ppt/slides/slide${index + 1}.xml", slideXml)
                add("ppt/slides/_rels/slide${index + 1}.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>""")
            }
            add("ppt/slideMasters/_rels/slideMaster1.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>""")
            add("ppt/slideLayouts/_rels/slideLayout1.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>""")
            add("ppt/slideMasters/slideMaster1.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="1" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles/></p:sldMaster>""")
            add("ppt/slideLayouts/slideLayout1.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>""")
            add("ppt/theme/theme1.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SchulOrdnerAI"><a:themeElements><a:clrScheme name="SchulOrdnerAI"><a:dk1><a:srgbClr val="0B1926"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="263746"/></a:dk2><a:lt2><a:srgbClr val="F5EFE6"/></a:lt2><a:accent1><a:srgbClr val="C39B78"/></a:accent1><a:accent2><a:srgbClr val="52758A"/></a:accent2><a:accent3><a:srgbClr val="789B8A"/></a:accent3><a:accent4><a:srgbClr val="B66A5C"/></a:accent4><a:accent5><a:srgbClr val="8B7AAE"/></a:accent5><a:accent6><a:srgbClr val="D6B85A"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="SchulOrdnerAI"><a:majorFont><a:latin typeface="Aptos Display"/></a:majorFont><a:minorFont><a:latin typeface="Aptos"/></a:minorFont></a:fontScheme><a:fmtScheme name="SchulOrdnerAI"><a:fillStyleLst/><a:lnStyleLst/><a:effectStyleLst/><a:bgFillStyleLst/></a:fmtScheme></a:themeElements></a:theme>""")
        }
    } ?: error("Datei konnte nicht geöffnet werden")
}

private fun textShape(id: Int, text: String, x: Int, y: Int, cx: Int, cy: Int, fontSize: Int, bold: Boolean, color: String): String {
    val paragraphs = text.split("\n").joinToString("") { line ->
        "<a:p><a:pPr/><a:r><a:rPr lang=\"de-DE\" sz=\"$fontSize\" b=\"${if (bold) 1 else 0}\"><a:solidFill><a:srgbClr val=\"$color\"/></a:solidFill><a:latin typeface=\"Aptos\"/></a:rPr><a:t>${xmlEscape(line)}</a:t></a:r><a:endParaRPr lang=\"de-DE\"/></a:p>"
    }
    return "<p:sp><p:nvSpPr><p:cNvPr id=\"$id\" name=\"Text $id\"/><p:cNvSpPr txBox=\"1\"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x=\"$x\" y=\"$y\"/><a:ext cx=\"$cx\" cy=\"$cy\"/></a:xfrm><a:prstGeom prst=\"rect\"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap=\"square\"/><a:lstStyle/>$paragraphs</p:txBody></p:sp>"
}

private fun xmlEscape(value: String): String = value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&apos;")
