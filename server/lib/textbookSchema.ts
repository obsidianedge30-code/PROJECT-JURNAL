import { Type } from '@google/genai';
import { ALLOWED_PAI_ELEMENTS } from './contentCore.ts';

export const TEXTBOOK_RESPONSE_SCHEMA = {  type: Type.OBJECT,
  properties: {
    bookTitle: { type: Type.STRING },
    authorOrPublisher: { type: Type.STRING },
    detectedGradeLevel: { type: Type.STRING, enum: ['7', '8', '9'] },
    bookSummary: { type: Type.STRING },
    chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kdCode: { type: Type.STRING },
          topicTitle: { type: Type.STRING },
          semester: { type: Type.STRING, enum: ['Ganjil', 'Genap'] },
          elementPai: {
            type: Type.STRING,
            enum: [...ALLOWED_PAI_ELEMENTS],
          },
          competencyBasic: { type: Type.STRING },
          indicators: { type: Type.STRING },
          subMaterials: { type: Type.STRING },
          pageRange: { type: Type.STRING },
          allocationJp: { type: Type.INTEGER },
        },
        required: [
          'topicTitle',
          'semester',
          'elementPai',
          'competencyBasic',
          'indicators',
          'allocationJp',
        ],
      },
    },
  },
  required: ['bookTitle', 'detectedGradeLevel', 'chapters'],
};
