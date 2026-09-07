import { z } from 'zod';
export const confidence = z.enum(['high', 'moderate', 'low']);
export const analysisSchema = z.object({
  status: z.enum(['success', 'poor_image', 'unsupported_image']),
  imageQuality: z.object({
    rating: z.enum(['good', 'moderate', 'poor']),
    notes: z.string(),
  }),
  overallSummary: z.string(),
  findings: z.array(
    z.object({
      id: z.string(),
      category: z.enum([
        'bacteria',
        'fungus',
        'parasite',
        'red_blood_cell',
        'white_blood_cell',
        'other_cell',
        'tissue',
        'biological_debris',
        'artifact',
        'unknown',
      ]),
      label: z.string(),
      visualConfidence: confidence,
      directObservations: z.array(z.string()),
      possibleInterpretations: z.array(
        z.object({ name: z.string(), confidence, reason: z.string() }),
      ),
      educationalExplanation: z.string(),
    }),
  ),
  limitations: z.array(z.string()),
});
export type Analysis = z.infer<typeof analysisSchema>;
export const contextOptions = {
  microscopyType: [
    "I don't know",
    'Bright-field',
    'Phase contrast',
    'Fluorescence',
    'Electron microscopy',
    'Other',
  ],
  stainingMethod: [
    "I don't know",
    'Gram stain',
    'Acid-fast stain',
    'Giemsa stain',
    'Wright / Wright-Giemsa',
    'H&E',
    'Other',
  ],
  magnification: ["I don't know", '40×', '100×', '400×', '1000×', 'Other'],
} as const;
export const contextSchema = z.object({
  microscopyType: z.enum(contextOptions.microscopyType).default("I don't know"),
  stainingMethod: z.enum(contextOptions.stainingMethod).default("I don't know"),
  magnification: z.enum(contextOptions.magnification).default("I don't know"),
  sampleInformation: z.string().max(500).default(''),
});
export type ImageContext = z.infer<typeof contextSchema>;
export function normalizeAnalysis(value: unknown): Analysis {
  const data = analysisSchema.parse(value);
  if (data.findings.length > 12) throw new Error('Too many findings');
  if (data.status === 'unsupported_image') data.findings = [];
  if (
    data.imageQuality.rating === 'poor' &&
    data.status !== 'unsupported_image'
  )
    data.status = 'poor_image';
  data.findings = data.findings.map((finding, index) => ({
    ...finding,
    id: String.fromCharCode(65 + index),
    visualConfidence:
      data.status === 'poor_image' ? 'low' : finding.visualConfidence,
    possibleInterpretations: finding.possibleInterpretations.map((p) => ({
      ...p,
      confidence: data.status === 'poor_image' ? 'low' : p.confidence,
    })),
  }));
  return data;
}
