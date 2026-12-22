import { useCallback, useEffect, useState } from 'react';

/** Reads aloud with a German voice of the device. Remote voices would send the text to a server. */
export function useVoice(wanted: boolean): {
  available: boolean;
  speaking: boolean;
  speak: (text: string) => void;
  stop: () => void;
} {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null),
    [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!wanted || !('speechSynthesis' in window)) {
      setVoice(null);
      return;
    }
    const find = () =>
      setVoice(
        speechSynthesis
          .getVoices()
          .find((v) => v.localService && v.lang.toLowerCase().startsWith('de')) ?? null,
      );
    find();
    speechSynthesis.addEventListener('voiceschanged', find);
    return () => speechSynthesis.removeEventListener('voiceschanged', find);
  }, [wanted]);
  const stop = useCallback(() => {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    setSpeaking(false);
  }, []);
  const speak = (text: string) => {
    if (!voice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };
  return { available: voice !== null, speaking, speak, stop };
}
