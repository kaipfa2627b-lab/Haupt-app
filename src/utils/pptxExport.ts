import PptxGenJS from 'pptxgenjs';
import type { SlideDeck } from '../types/os';

export async function exportSlideDeckToPptx(deck: SlideDeck, subjectName: string): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'Skoolz OS';
  pptx.subject = subjectName;
  pptx.title = deck.title;

  // Titelfolie im hellen Pearl & Teal Design (kein Dunkelblau!)
  const titleSlide = pptx.addSlide();
  titleSlide.background = { color: 'F6F7F9' };
  titleSlide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 10,
    h: 0.16,
    fill: { color: '0F766E' },
  });
  titleSlide.addText(subjectName.toUpperCase(), {
    x: 0.8,
    y: 1.5,
    w: 8.4,
    h: 0.4,
    fontSize: 13,
    bold: true,
    color: '0F766E',
  });
  titleSlide.addText(deck.title, {
    x: 0.8,
    y: 2.0,
    w: 8.4,
    h: 1.2,
    fontSize: 34,
    bold: true,
    color: '18181B',
  });
  titleSlide.addText(deck.subtitle, {
    x: 0.8,
    y: 3.3,
    w: 8.4,
    h: 0.8,
    fontSize: 17,
    color: '52525B',
  });
  titleSlide.addText('Erstellt mit Skoolz OS', {
    x: 0.8,
    y: 4.95,
    w: 4.0,
    h: 0.3,
    fontSize: 10,
    color: '71717A',
  });

  deck.slides.forEach((s, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 0.14,
      h: 5.625,
      fill: { color: '0F766E' },
    });
    slide.addText(`${subjectName} · Folie ${idx + 1}`, {
      x: 0.65,
      y: 0.35,
      w: 8.6,
      h: 0.3,
      fontSize: 10,
      bold: true,
      color: '0F766E',
    });
    slide.addText(s.heading, {
      x: 0.65,
      y: 0.72,
      w: 8.6,
      h: 0.65,
      fontSize: 24,
      bold: true,
      color: '18181B',
    });

    const bulletObjects = s.bullets.map((b) => ({
      text: b,
      options: { bullet: true, breakLine: true },
    }));

    slide.addText(bulletObjects, {
      x: 0.65,
      y: 1.55,
      w: 8.6,
      h: 3.4,
      fontSize: 16,
      color: '27272A',
      valign: 'top',
      paraSpaceAfter: 10,
    });

    if (s.speakerNotes) {
      slide.addNotes(s.speakerNotes);
    }
  });

  const safeFile =
    deck.title
      .toLowerCase()
      .replace(/[^a-z0-9äöüß]+/gi, '_')
      .replace(/^_|_$/g, '') || 'skoolz_praesentation';

  await pptx.writeFile({ fileName: `${safeFile}.pptx` });
}
