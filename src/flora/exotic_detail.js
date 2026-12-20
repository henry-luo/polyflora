// Port of flora/exotic_detail.ls. Minimum samples along and across a
// surface at L1 and L2. Avoid collapsing the narrow tubes that form a large
// part of the outline. Width corrects the loss between chords on open
// strips and sweeps.
const SLENDER = [
  'anigozanthos', 'aquilegia', 'aristolochia', 'banksia', 'ceropegia', 'clematis',
  'dicentra', 'dichelostemma', 'ferraria', 'gorteria', 'helenium', 'impatiens',
  'iris', 'leucospermum', 'lotus', 'nymphoides', 'parnassia', 'passiflora',
  'pavonia', 'primula', 'rudbeckia', 'sarracenia', 'schizanthus', 'silene',
  'sprekelia', 'tigridia', 'tricyrtis', 'tropaeolum', 'utricularia'];

export function stem_and_leaves(id, kind, leaf) {
  const key = id.slice(7);
  const slender = SLENDER.includes(key);
  if (slender && kind === 'stem') return [{ y: 38, x: 10 }, { y: 35, x: 10 }];
  if (!leaf || ['sarracenia', 'stapelia'].includes(key)) return null;
  if (['aquilegia', 'dicentra', 'tropaeolum', 'schizanthus'].includes(key)) return [{ y: 39, x: 12 }, { y: 29, x: 10 }];
  if (['echinops', 'carlina'].includes(key)) return [{ y: 39, x: 10 }, { y: 30, x: 8 }];
  if (key === 'anigozanthos') return [{ y: 40, x: 12 }, { y: 26, x: 8, width: 1.019 }];
  if (key === 'banksia') return [{ y: 32, x: 10 }, { y: 17, x: 6, width: 1.042 }];
  if (key === 'viola') return [{ y: 39, x: 10 }, { y: 31, x: 7 }];
  if (key === 'nymphoides') return [{ y: 24, x: 86 }, { y: 6, x: 41 }];
  if (key === 'telopea') return [{ y: 28, x: 10 }, { y: 17, x: 6, width: 1.036 }];
  if (key === 'passiflora') return [{ y: 24, x: 11 }, { y: 17, x: 6, width: 1.023 }];
  if (key === 'leucospermum') return [{ y: 27, x: 9 }, { y: 17, x: 6, width: 1.016 }];
  if (['iris', 'ferraria'].includes(key)) return [{ y: 40, x: 18 }, { y: 28, x: 11, width: 1.022 }];
  if (slender) return [{ y: 40, x: 12 }, { y: 26, x: 8 }];
  return [{ y: 22, x: 8 }, { y: 17, x: 6 }];
}

// Keep the radial samples aligned with lobes on closed corollas. For dense
// heads give the filaments and anthers separate sampling limits.
export function bloom(f) {
  if (['Scadoxus', 'Echinops', 'Banksia'].includes(f)) return [
    { y: 22, x: 19, wire: { y: f === 'Banksia' ? 12 : 3, x: 6 }, bead: { y: 3, x: 5 } },
    { y: 13, x: 14, width: f === 'Scadoxus' ? 1.01 : f === 'Banksia' ? 1.17 : 1.04,
      wire: { y: f === 'Banksia' ? 5 : f === 'Scadoxus' ? 3 : 2, x: f === 'Scadoxus' ? 6 : 4 }, bead: { y: 2, x: 4 } }];
  if (['Haemanthus', 'Protea', 'Rudbeckia', 'Carlina', 'Centaurea', 'Gorteria', 'Helenium'].includes(f)) return [
    { y: 14, x: 11, wire: { y: 8, x: 5 }, bead: { y: 4, x: 6 } },
    { y: f === 'Centaurea' ? 5 : 8, x: f === 'Centaurea' ? 4 : 6, width: f === 'Carlina' ? 1.05 : 1.04,
      wire: { y: 4, x: 4 }, bead: { y: 2, x: 4 } }];
  if (f === 'Telopea') return [{ y: 14, x: 10, wire: { y: 12, x: 6 }, bead: { y: 4, x: 6 } },
    { y: 7, x: 5, width: 1.058, wire: { y: 5, x: 5 }, bead: { y: 2, x: 4 } }];
  if (f === 'Amorphophallus') return [{ y: 29, x: 98 }, { y: 21, x: 72 }];
  if (f === 'Stapelia') return [{ y: 30, x: 120 }, { y: 19, x: 120 }];
  if (['Aristolochia', 'Arisaema', 'Zantedeschia', 'Calceolaria'].includes(f)) return [{ y: 27, x: 76 }, { y: 18, x: 46 }];
  if (f === 'Aquilegia') return [{ y: 18, x: 14 }, { y: 11, x: 8, width: 1.047, bead: { y: 3, x: 6 } }];
  if (f === 'Calochortus') return [{ y: 17, x: 13 }, { y: 10, x: 7, wire: { y: 2, x: 3 } }];
  if (f === 'Allium') return [{ y: 14, x: 11, wire: { y: 4, x: 5 }, bead: { y: 4, x: 6 } },
    { y: 6, x: 5, width: 1.021, wire: { y: 2, x: 5 }, bead: { y: 3, x: 5 } }];
  if (f === 'Leucospermum') return [{ y: 16, x: 12, wire: { y: 12, x: 6 }, bead: { y: 4, x: 6 } },
    { y: 10, x: 8, width: 1.085, wire: { y: 7, x: 4 }, bead: { y: 2, x: 4 } }];
  if (f === 'Nymphoides') return [{ y: 14, x: 12, width: 1.05 }, { y: 5, x: 3, width: 1.1, wire: { y: 4, x: 3 }, bead: { y: 2, x: 4 } }];
  if (['Tacca', 'Hibiscus', 'Passiflora', 'Silene', 'Parnassia'].includes(f)) return [
    { y: 16, x: 12, wire: { y: 13, x: 5 }, bead: { y: 4, x: 6 } },
    { y: f === 'Hibiscus' ? 6 : 9, x: f === 'Hibiscus' ? 4 : 6,
      width: f === 'Hibiscus' ? 1.055 : f === 'Tacca' ? 1.044 : f === 'Passiflora' ? 1.069 : 1.023,
      wire: { y: f === 'Tacca' ? 14 : f === 'Passiflora' ? 5 : 6, x: 5 }, bead: { y: 3, x: 5 } }];
  if (f === 'Eranthis') return [{ y: 19, x: 16, wire: { y: 7, x: 6 }, bead: { y: 4, x: 6 } },
    { y: 12, x: 10, width: 1.024, wire: { y: 6, x: 5 }, bead: { y: 3, x: 5 } }];
  if (['Anigozanthos', 'Lachenalia', 'Nerine', 'Pavonia', 'Dichelostemma'].includes(f)) return [
    { y: 16, x: 11, wire: { y: 12, x: 7 }, bead: { y: 4, x: 6 } },
    { y: 8, x: 6, width: f === 'Anigozanthos' ? 1.073 : f === 'Lachenalia' ? 1.034 : 1.0, wire: { y: 6, x: 5 }, bead: { y: 2, x: 4 } }];
  if (['Dianthus', 'Gentianopsis'].includes(f)) return [{ y: 14, x: 11, wire: { y: 9, x: 5 }, bead: { y: 4, x: 6 } },
    { y: 6, x: 4, wire: { y: 5, x: 3 }, bead: { y: 2, x: 4 } }];
  if (['Canna', 'Lapageria', 'Primula', 'Clematis', 'Epimedium', 'Dicentra', 'Tropaeolum', 'Impatiens', 'Clianthus',
    'Lotus', 'Utricularia', 'Viola', 'Schizanthus', 'Ceropegia', 'Sarracenia', 'Tigridia', 'Sprekelia', 'Iris', 'Ferraria', 'Tricyrtis'].includes(f))
    return [{ y: 21, x: 16 }, { y: 15, x: 11 }];
  return [{ y: 17, x: 13 }, { y: 9, x: 6 }];
}
