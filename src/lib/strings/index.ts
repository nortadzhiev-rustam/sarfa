import type { Lang } from '../lang.ts';
import { en } from './en.ts';
import { ru, type Strings } from './ru.ts';
import { tg } from './tg.ts';
import { uz } from './uz.ts';

export type { Strings };

/** Every UI string by language. Russian is the reference; the others are typed against it. */
export const STRINGS: Record<Lang, Strings> = { ru, tg, uz, en };
