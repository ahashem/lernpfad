import IconPlayerStop from '@tabler/icons-react/icons/IconPlayerStop';
import IconVolume from '@tabler/icons-react/icons/IconVolume';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

const speech = 'speechSynthesis' in window ? window.speechSynthesis : null;
const subscribe = (onChange: () => void) => {
  speech?.addEventListener('voiceschanged', onChange);
  return () => speech?.removeEventListener('voiceschanged', onChange);
};
/** A German voice of the device. Remote voices would send the text to a server. */
const germanVoice = () =>
  speech?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith('de')) ?? null;

export function ReadAloud({ text }: { text: string }) {
  const voice = useSyncExternalStore(subscribe, germanVoice),
    [speaking, setSpeaking] = useState(false);
  useEffect(() => () => speech?.cancel(), []);
  if (!speech || !voice) return null;
  const speak = () => {
    speech.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speech.speak(u);
  };
  return (
    <button
      type="button"
      className={shared.btn}
      onClick={() => (speaking ? speech.cancel() : speak())}
    >
      {speaking ? <IconPlayerStop size={22} aria-hidden /> : <IconVolume size={22} aria-hidden />}
      {speaking ? t.step.stopRead : t.step.read}
    </button>
  );
}
