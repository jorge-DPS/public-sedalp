/**
 * Regiones de norte a sur; ese es también el orden de la lista.
 * km2: superficie aproximada, calculada con los límites publicados en /public/region-boundaries (área sobre el elipsoide WGS84,
 * latitud autálica). La API no publica este dato: cuando SEDALP entregue la cifra oficial, se cambia solo aquí.
 * icon: animal de la región, en public/images/simred/regiones; se pinta como máscara de un color.
 */
export const REGIONS: Readonly<Record<string, { km2: number; icon: string }>> = {
  "Amazónica": { km2: 64_391, icon: "amazonica" },
  "Valles Interandinos Norte": { km2: 10_668, icon: "valles-interandinos-norte" },
  "Altiplano Norte": { km2: 4_492, icon: "altiplano-norte" },
  "Yungas": { km2: 11_303, icon: "yungas" },
  "Metropolitana": { km2: 6_609, icon: "metropolitana" },
  "Valles Interandinos Sur": { km2: 9_219, icon: "valles-interandinos-sur" },
  "Altiplano Sur": { km2: 22_196, icon: "altiplano-sur" },
};
