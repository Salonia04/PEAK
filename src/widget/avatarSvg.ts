import React from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import { AvatarArt, BGS, mix } from '../components/Avatar';
import type { AvatarConfig } from '../store';

// El avatar de la app está dibujado con componentes de react-native-svg. El widget necesita un texto SVG,
// así que recorremos el árbol de elementos y lo convertimos a etiquetas (solo las que usa el avatar).
const TAGS = new Map<unknown, string>([[Circle, 'circle'], [ClipPath, 'clipPath'], [Defs, 'defs'], [Ellipse, 'ellipse'], [G, 'g'], [Path, 'path'], [Rect, 'rect']]);
const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function toSvg(node: any): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(toSvg).join('');
  const { type, props } = node;
  if (type === React.Fragment) return toSvg(props.children);
  const tag = TAGS.get(type);
  if (tag) {
    const attrs = Object.entries(props ?? {})
      .filter(([k, v]) => k !== 'children' && v != null && typeof v !== 'object' && typeof v !== 'function')
      .map(([k, v]) => ` ${tag === 'clipPath' && k === 'id' ? 'id' : kebab(k)}="${esc(String(v))}"`).join('');
    return `<${tag}${attrs}>${toSvg(props?.children)}</${tag}>`;
  }
  if (typeof type === 'function') return toSvg((type as (p: unknown) => unknown)(props));
  return '';
}

/** Avatar completo (fondo + personaje) en un cuadro de 100×100, listo para meter en un <g>. */
export function avatarSvg(cfg: AvatarConfig): string {
  const bg = BGS[cfg.bg] ?? BGS[0];
  return `<circle cx="50" cy="50" r="50" fill="${bg}"/><circle cx="50" cy="46" r="44" fill="${mix(bg, '#FFFFFF', 0.1)}" opacity="0.5"/>${toSvg(React.createElement(AvatarArt as never, { cfg }))}`;
}
