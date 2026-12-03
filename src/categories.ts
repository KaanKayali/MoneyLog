import type { translations } from './i18n';

export const CATEGORY_OPTIONS = [
  { id: 'food', labelKey: 'catFood' },
  { id: 'shopping', labelKey: 'catShopping' },
  { id: 'transport', labelKey: 'catTransport' },
  { id: 'housing', labelKey: 'catHousing' },
  { id: 'leisure', labelKey: 'catLeisure' },
  { id: 'salary', labelKey: 'catSalary' },
  { id: 'health', labelKey: 'catHealth' },
  { id: 'subscriptions', labelKey: 'catSubscriptions' },
  { id: 'other', labelKey: 'catOther' }
] as const;

export type CategoryId = typeof CATEGORY_OPTIONS[number]['id'];
type CategoryLabelKey = typeof CATEGORY_OPTIONS[number]['labelKey'];
type CategoryLabels = Pick<typeof translations['en'], CategoryLabelKey>;

const categoryAliases: Record<string, CategoryId> = {
  food: 'food',
  'food & drinks': 'food',
  'essen & trinken': 'food',
  essen: 'food',
  lebensmittel: 'food',
  shopping: 'shopping',
  einkaufen: 'shopping',
  transport: 'transport',
  'transport & travel': 'transport',
  'transport & reise': 'transport',
  travel: 'transport',
  housing: 'housing',
  'housing & living': 'housing',
  'wohnen & fixkosten': 'housing',
  wohnen: 'housing',
  leisure: 'leisure',
  'leisure & fun': 'leisure',
  freizeit: 'leisure',
  salary: 'salary',
  'salary & income': 'salary',
  'lohn & einnahmen': 'salary',
  lohn: 'salary',
  health: 'health',
  'health & care': 'health',
  gesundheit: 'health',
  subscriptions: 'subscriptions',
  abos: 'subscriptions',
  abo: 'subscriptions',
  other: 'other',
  general: 'other',
  allgemein: 'other'
};

export const normalizeCategory = (category: string): CategoryId | null =>
  categoryAliases[category.trim().toLowerCase()] ?? null;

export const getCategoryLabel = (category: string, labels: CategoryLabels): string => {
  const categoryId = normalizeCategory(category);
  const option = CATEGORY_OPTIONS.find((item) => item.id === categoryId);
  return option ? labels[option.labelKey] : category;
};
