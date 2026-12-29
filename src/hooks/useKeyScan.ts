import { useEffect, useRef, useState } from 'react';
import type { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useKeyScanner } from '../context/KeyScanContext';
import { findKeys } from '../services/keys';
import { readLines } from '../services/ocr';

/** Takes a photo and looks for keys in it. The chosen one goes back to the field the scan was opened from. */
export function useKeyScan() {
  const { close } = useKeyScanner();
  const camera = useRef<CameraView>(null);
  const chosen = useRef<string | null>(null);
  const mounted = useRef(true);
  const [ready, setReady] = useState(false);
  const [reading, setReading] = useState(false);
  const [keys, setKeys] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Runs for the back button and the swipe too
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      close(chosen.current);
    };
  }, [close]);

  const choose = (key: string) => {
    if (chosen.current) return;
    chosen.current = key;
    router.back();
  };

  const scan = async () => {
    if (!camera.current || reading) return;
    setReading(true);
    setError(null);
    setKeys([]);
    try {
      const found = findKeys(await readPhoto(camera.current));
      if (!mounted.current) return;
      if (found.length === 1) choose(found[0]);
      else if (found.length > 1) setKeys(found);
      else setError('No key found. Try again.');
    } catch {
      if (mounted.current) setError("Couldn't read the photo. Try again.");
    } finally {
      if (mounted.current) setReading(false);
    }
  };

  return { camera, ready, onReady: () => setReady(true), reading, keys, error, scan, choose };
}

async function readPhoto(camera: CameraView): Promise<string[]> {
  const { uri } = await camera.takePictureAsync({ quality: 1, shutterSound: false });
  try {
    return await readLines(uri);
  } finally {
    // The photo shows the key, so don't leave it in the cache
    const file = new File(uri);
    if (file.exists) file.delete();
  }
}
