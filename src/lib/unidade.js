import { UNIDADES } from '../config.js';
import { buildPermalink } from './permalink.js';

// Link permanente ou null quando a unidade não está na configuração.
export function permalinkSeguro(unidade, slug, unidades = UNIDADES) {
  const u = Object.hasOwn(unidades, unidade) ? unidades[unidade] : null;
  return u ? buildPermalink(u.dominio, slug) : null;
}
