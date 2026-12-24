import IconAtom from '@tabler/icons-react/icons/IconAtom';
import IconBook2 from '@tabler/icons-react/icons/IconBook2';
import IconBrain from '@tabler/icons-react/icons/IconBrain';
import IconBuildingArch from '@tabler/icons-react/icons/IconBuildingArch';
import IconCoin from '@tabler/icons-react/icons/IconCoin';
import IconDeviceLaptop from '@tabler/icons-react/icons/IconDeviceLaptop';
import IconEar from '@tabler/icons-react/icons/IconEar';
import IconFlask from '@tabler/icons-react/icons/IconFlask';
import IconHeartHandshake from '@tabler/icons-react/icons/IconHeartHandshake';
import IconHourglass from '@tabler/icons-react/icons/IconHourglass';
import IconLanguage from '@tabler/icons-react/icons/IconLanguage';
import IconLeaf from '@tabler/icons-react/icons/IconLeaf';
import IconMap2 from '@tabler/icons-react/icons/IconMap2';
import IconMathSymbols from '@tabler/icons-react/icons/IconMathSymbols';
import IconMessages from '@tabler/icons-react/icons/IconMessages';
import IconMicroscope from '@tabler/icons-react/icons/IconMicroscope';
import IconPalette from '@tabler/icons-react/icons/IconPalette';
import IconPlant2 from '@tabler/icons-react/icons/IconPlant2';
import IconRun from '@tabler/icons-react/icons/IconRun';
import IconScale from '@tabler/icons-react/icons/IconScale';
import IconSpeakerphone from '@tabler/icons-react/icons/IconSpeakerphone';
import IconWorld from '@tabler/icons-react/icons/IconWorld';
import IconWriting from '@tabler/icons-react/icons/IconWriting';

export const SUBJECT_ICONS: Record<string, typeof IconAtom> = {
  writing: IconWriting,
  'math-symbols': IconMathSymbols,
  language: IconLanguage,
  'building-arch': IconBuildingArch,
  messages: IconMessages,
  speakerphone: IconSpeakerphone,
  'plant-2': IconPlant2,
  microscope: IconMicroscope,
  leaf: IconLeaf,
  flask: IconFlask,
  atom: IconAtom,
  'map-2': IconMap2,
  world: IconWorld,
  hourglass: IconHourglass,
  scale: IconScale,
  coin: IconCoin,
  'device-laptop': IconDeviceLaptop,
  palette: IconPalette,
  // The key stays: saved subjects and backups hold it. An ear, so that no note or instrument shows.
  music: IconEar,
  run: IconRun,
  'heart-handshake': IconHeartHandshake,
  'book-2': IconBook2,
  brain: IconBrain,
};
