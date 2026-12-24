// Petits outils d'affichage de la démonstration.

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'onClick') node.addEventListener('click', value);
    else if (value !== false && value !== undefined && value !== '') node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.filter((child) => child !== null && child !== false && child !== undefined));
  return node;
}

export const button = (label, onClick, attributes = {}) => el('button', { type: 'button', onClick, ...attributes }, label);

export function formatter(locale) {
  const number = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB');
  return (amount) => `${number.format(amount)} FCFA`;
}
