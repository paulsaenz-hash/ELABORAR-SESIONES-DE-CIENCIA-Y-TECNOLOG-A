
export interface Capability {
  id: string;
  name: string;
}

export interface Competency {
  id: string;
  name: string;
  capabilities: Capability[];
}

export const SCIENCE_COMPETENCIES: Competency[] = [
  {
    id: "C1",
    name: "Indaga mediante métodos científicos para construir sus conocimientos",
    capabilities: [
      { id: "C1_1", name: "Problematiza situaciones para hacer indagación" },
      { id: "C1_2", name: "Diseña estrategias para hacer indagación" },
      { id: "C1_3", name: "Genera y registra datos e información" },
      { id: "C1_4", name: "Analiza datos e información" },
      { id: "C1_5", name: "Evalúa y comunica el proceso y resultados de su indagación" }
    ]
  },
  {
    id: "C2",
    name: "Explica el mundo físico basándose en conocimientos sobre los seres vivos, materia y energía, biodiversidad, Tierra y universo",
    capabilities: [
      { id: "C2_1", name: "Comprende y usa conocimientos sobre los seres vivos, materia y energía, biodiversidad, Tierra y universo" },
      { id: "C2_2", name: "Evalúa las implicancias del saber y del quehacer científico y tecnológico" }
    ]
  },
  {
    id: "C3",
    name: "Diseña y construye soluciones tecnológicas para resolver problemas de su entorno",
    capabilities: [
      { id: "C3_1", name: "Delimita una alternativa de solución tecnológica" },
      { id: "C3_2", name: "Diseña la alternativa de solución tecnológica" },
      { id: "C3_3", name: "Implementa y valida la alternativa de solución tecnológica" },
      { id: "C3_4", name: "Evalúa y comunica el funcionamiento y los impactos de su alternativa de solución tecnológica" }
    ]
  }
];

export const TRANSVERSAL_VALUES = [
  "Enfoque de derechos",
  "Enfoque inclusivo o de atención a la diversidad",
  "Enfoque intercultural",
  "Enfoque de igualdad de género",
  "Enfoque ambiental",
  "Enfoque de orientación al bien común",
  "Enfoque de la búsqueda de la excelencia"
];

export const GRADES = ["2do grado de secundaria"];
