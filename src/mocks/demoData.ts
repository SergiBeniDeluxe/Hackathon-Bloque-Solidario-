import type { Campaign, Organization } from "../types/contracts";

export const demoOrg: Organization = {
  id: "ORG-0001",
  alias: "Grupo de danza y reciclaje (niños)",
  sello: { issued: false },
  modulesDone: { portafolio: false, formulacion: false, tableroFinanciero: false },
  moduleEvidence: {
    portafolio: "Catálogo de presentaciones comunitarias y registro fotográfico de jornadas de reciclaje.",
    formulacion: "Propuesta: dotación de 2 tambores y equipo de sonido portátil para ensayos y jornadas ambientales.",
    tableroFinanciero: "Presupuesto detallado por hitos ($500.000 tambores, $250.000 sonido, $250.000 presentación).",
  },
};

export const demoCampaign: Campaign = {
  id: "CMP-0001",
  orgId: "ORG-0001",
  title: "Tambores y equipo de sonido para danza y reciclaje",
  description: "Un grupo de niños que bailan mientras recogen residuos necesita tambores y un equipo de sonido.",
  goalCOP: 1_000_000,
  deliverables: ["2 tambores", "1 equipo de sonido portátil"],
  milestones: [
    { id: "M1", title: "Compra de tambores", amountCOP: 500_000, status: "pendiente" },
    { id: "M2", title: "Compra del equipo de sonido", amountCOP: 250_000, status: "pendiente" },
    { id: "M3", title: "Presentación con recolección de residuos", amountCOP: 250_000, status: "pendiente" },
  ],
};
