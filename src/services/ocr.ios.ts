import { extractTextFromImage } from 'expo-text-extractor';

export function readLines(uri: string): Promise<string[]> {
  return extractTextFromImage(uri);
}
