import { CaptionTone } from './types';

export type DipjolSoundId =
  | 'assalamualaikum'
  | 'aj_pothom_bar'
  | 'ahare'
  | 'hisab_bujhona'
  | 'rag_korla'
  | 'ei_bosun_toh'
  | 'bangla_gali'
  | 'my_name_is_shamol';

export interface DipjolClip {
  id: DipjolSoundId;
  label: string;
  caption: string;
  triggerHint: string;
  url: string;
  tone: CaptionTone;
}

export const DIPJOL_CLIPS: Record<DipjolSoundId, DipjolClip> = {
  assalamualaikum: {
    id: 'assalamualaikum',
    label: 'Assalamu Alaikum',
    caption: 'Assalamu Alaikum!',
    triggerHint: 'Start of run',
    url: '/assets/sounds/assalamualaikum.mp3',
    tone: 'gold',
  },
  rag_korla: {
    id: 'rag_korla',
    label: 'Rag Korla',
    caption: 'Rag Korla!',
    triggerHint: 'Jump',
    url: '/assets/sounds/rag_korla.mp3',
    tone: 'gold',
  },
  ei_bosun_toh: {
    id: 'ei_bosun_toh',
    label: 'Ei Bosun Toh',
    caption: 'Ei Bosun Toh!',
    triggerHint: 'Slide / Down',
    url: '/assets/sounds/ei_bosun_toh.mp3',
    tone: 'teal',
  },
  aj_pothom_bar: {
    id: 'aj_pothom_bar',
    label: 'Aj Pothom Bar',
    caption: 'Aj Pothom Bar!',
    triggerHint: 'Power-up & new zone',
    url: '/assets/sounds/aj_pothom_bar.mp3',
    tone: 'teal',
  },
  hisab_bujhona: {
    id: 'hisab_bujhona',
    label: 'Hisab Bujho Na',
    caption: 'Hisab Bujho Na!',
    triggerHint: 'Hilsa & board',
    url: '/assets/sounds/hisab_bujhona.mp3',
    tone: 'gold',
  },
  bangla_gali: {
    id: 'bangla_gali',
    label: 'Bangla Gali',
    caption: 'Ore Baap Re!',
    triggerHint: 'Board save & smash',
    url: '/assets/sounds/bangla_gali.mp3',
    tone: 'coral',
  },
  my_name_is_shamol: {
    id: 'my_name_is_shamol',
    label: 'My Name Is Shamol',
    caption: 'My Name Is Shamol!',
    triggerHint: 'Avatar studio',
    url: '/assets/sounds/my_name_is_shamol.mp3',
    tone: 'teal',
  },
  ahare: {
    id: 'ahare',
    label: 'Ahare',
    caption: 'Ahare!',
    triggerHint: 'Crash / game over',
    url: '/assets/sounds/ahare.mp3',
    tone: 'coral',
  },
};

export const DIPJOL_CLIP_LIST: DipjolClip[] = [
  DIPJOL_CLIPS.assalamualaikum,
  DIPJOL_CLIPS.rag_korla,
  DIPJOL_CLIPS.ei_bosun_toh,
  DIPJOL_CLIPS.aj_pothom_bar,
  DIPJOL_CLIPS.hisab_bujhona,
  DIPJOL_CLIPS.bangla_gali,
  DIPJOL_CLIPS.my_name_is_shamol,
  DIPJOL_CLIPS.ahare,
];
