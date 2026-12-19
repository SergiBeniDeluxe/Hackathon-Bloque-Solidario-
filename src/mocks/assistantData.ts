// Datos simulados del asistente de IA: facturas y solicitudes de donación para iniciativas.
// Son ficticios. Los NIT corresponden a empresas de prueba, no a personas.
export interface InvoiceItem { descripcion: string; cantidad: number; valorUnitario: number }

export interface Invoice {
  id: string;
  proveedor: string;
  nit: string;
  fecha: string; // AAAA-MM-DD
  concepto: string;
  items: InvoiceItem[];
  iva: number;
  totalDeclarado: number;
  hito: "M1" | "M2" | "M3";
}

export interface DonationRequest {
  id: string;
  iniciativa: string;
  organizacion: string;
  categoria: string;
  descripcion: string;
  montoCOP: number;
  fechaLimite: string; // AAAA-MM-DD
}

export const demoInvoices: Invoice[] = [
  {
    id: "F-001", proveedor: "Instrumentos Caribe S.A.S.", nit: "900.123.456-7", fecha: "2026-12-10",
    concepto: "Dos tambores de percusión",
    items: [{ descripcion: "Tambor alegre 12 pulgadas", cantidad: 2, valorUnitario: 240000 }],
    iva: 0, totalDeclarado: 480000, hito: "M1",
  },
  {
    id: "F-002", proveedor: "Audio Costa Ltda.", nit: "830.987.654-1", fecha: "2026-12-12",
    concepto: "Equipo de sonido portátil",
    items: [
      { descripcion: "Parlante portátil 500W", cantidad: 1, valorUnitario: 150000 },
      { descripcion: "Micrófono inalámbrico", cantidad: 1, valorUnitario: 60000 },
    ],
    iva: 39900, totalDeclarado: 249900, hito: "M2",
  },
  {
    id: "F-003", proveedor: "Transporte Atlántico", nit: "901.222.333-4", fecha: "2026-11-28",
    concepto: "Transporte del equipo",
    items: [{ descripcion: "Flete ida y vuelta", cantidad: 1, valorUnitario: 300000 }],
    iva: 0, totalDeclarado: 350000, hito: "M2",
  },
];

export const demoRequests: DonationRequest[] = [
  {
    id: "R-001", iniciativa: "Huerta comunitaria con residuos orgánicos", organizacion: "Grupo de mujeres del barrio",
    categoria: "Medio ambiente", montoCOP: 800000, fechaLimite: "2027-01-31",
    descripcion: "Compostaje con restos de cocina del barrio para abonar una huerta de hortalizas que se comparte entre las familias participantes.",
  },
  {
    id: "R-002", iniciativa: "Taller de reciclaje para niños", organizacion: "Colectivo ambiental",
    categoria: "Educación", montoCOP: 1500000, fechaLimite: "2026-12-01",
    descripcion: "Taller corto.",
  },
];
