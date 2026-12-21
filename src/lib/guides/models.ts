import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import type { GuideModel } from '#lib/guides/lesson.ts';

export const GUIDE_MODELS: Readonly<Record<string, GuideModel>> = { head: HEAD_MODEL };
