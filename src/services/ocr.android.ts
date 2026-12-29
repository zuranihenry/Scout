import TextRecognition from 'rn-mlkit-ocr';

export async function readLines(uri: string): Promise<string[]> {
  const { blocks } = await TextRecognition.recognizeText(uri);
  return blocks.flatMap((block) => block.lines.map((line) => line.text));
}
