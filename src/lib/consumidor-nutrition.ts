const toNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace(",", ".").trim();
    if (!normalized) return null;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const pickNumber = (source: Record<string, unknown>, keys: string[]): number | null => {
  for (const key of keys) {
    const value = toNumber(source[key]);
    if (value != null) return value;
  }
  return null;
};

const pickText = (source: Record<string, unknown>, keys: string[]): string | null => {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
};

const COMPOSITION_CATEGORY_REGEX = /(limpeza|clean|deterg|desinfet|sab[aã]o|amaciante|alvejante|sanit|multiuso|higiene|cosm[eé]tico|shampoo|condicionador|creme|pomada|lo[cç][aã]o|perfume|desodorante|inseticida|repelente|qu[ií]mico)/i;

export const getCompositionLabel = (category?: string | null) =>
  COMPOSITION_CATEGORY_REGEX.test(category || "") ? "Composição" : "Ingredientes";

export const getCompositionText = (product: any, extractedPayload?: any) => {
  const ingredientRow = product?.ingredient_profiles?.[0] || {};
  const payload = extractedPayload || {};

  return pickText(
    {
      ...payload,
      ...ingredientRow,
      composition: payload.composition ?? payload.composicao ?? payload.formula ?? payload.activeIngredients,
      ingredients: payload.ingredients ?? payload.ingredientes ?? payload.ingredients_text ?? ingredientRow.ingredients_text,
    },
    [
      "composition_text",
      "composition",
      "composicao",
      "formula",
      "activeIngredients",
      "ingredients_text",
      "ingredients",
      "ingredientes",
    ],
  );
};

export const formatPrice = (value: number | null | undefined) =>
  value != null && Number.isFinite(value) ? `R$ ${value.toFixed(2)}` : "—";

export const normalizeNutrition = (input: any) => {
  const source = ((input?.nutriments ?? input?.nutrition ?? input) || {}) as Record<string, unknown>;

  const sodiumMg = pickNumber(source, ["sodium_mg_100g", "sodio_mg_100g"]);
  const sodiumGrams = pickNumber(source, ["sodium_100g", "sodio_100g", "sodium", "sodio"]);

  return {
    calories: pickNumber(source, ["calorias", "energy_kcal_100g", "energy-kcal_100g", "energy-kcal", "energy_kcal", "energy_100g"]),
    carbs: pickNumber(source, ["carboidratos", "carbs_100g", "carbohydrates_100g", "carbohydrates", "carboidratos_100g"]),
    sugar: pickNumber(source, ["acucar", "açucar", "sugars_100g", "sugars", "acucar_100g"]),
    proteins: pickNumber(source, ["proteinas", "proteínas", "proteins_100g", "proteins", "protein_100g"]),
    totalFat: pickNumber(source, ["gorduras", "gorduras_totais", "total_fat_100g", "fat_100g", "fat"]),
    saturatedFat: pickNumber(source, ["saturadas", "saturated_fat_100g", "saturated-fat_100g", "saturated_fat", "gordura_saturada_100g"]),
    transFat: pickNumber(source, ["trans_fat_100g", "trans-fat_100g", "gordura_trans_100g"]),
    fiber: pickNumber(source, ["fibra", "fiber_100g", "fibers_100g", "fibre_100g", "fiber"]),
    sodiumMg: sodiumMg ?? (sodiumGrams != null ? sodiumGrams * 1000 : null),
  };
};

export const hasNutritionData = (nutrition: ReturnType<typeof normalizeNutrition>) =>
  [
    nutrition.calories,
    nutrition.carbs,
    nutrition.sugar,
    nutrition.proteins,
    nutrition.totalFat,
    nutrition.saturatedFat,
    nutrition.transFat,
    nutrition.fiber,
    nutrition.sodiumMg,
  ].some((value) => value != null);