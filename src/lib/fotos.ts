/** Fotos del restaurante que se pueden elegir desde el panel. El texto describe lo que se ve. */
export const FOTOS: Record<string, { alt: string; w: number; h: number }> = {
  "croqueta-puerro": { alt: "Croqueta de puerro recién servida sobre plato de cerámica azul", w: 480, h: 640 },
  "croqueta-sexy": { alt: "Croqueta con siropes de fresa y chocolate", w: 462, h: 543 },
  "croqueta-sepia": { alt: "Croqueta de sepia en su tinta con brotes", w: 480, h: 600 },
  "pulpo-a-la-brasa": { alt: "Pata de pulpo en rodajas sobre crema, servida en fuente", w: 480, h: 640 },
  burrata: { alt: "Burrata con pesto, tomates cherry asados y canónigos vista desde arriba", w: 480, h: 480 },
  entrecot: { alt: "Entrecot de ternera fileteado con patatas y pimientos", w: 480, h: 614 },
  marinera: { alt: "Marinera murciana: ensaladilla sobre rosquilla con anchoa", w: 480, h: 600 },
  "queso-frutos-secos": { alt: "Plato de queso con frutos secos y tostas alrededor", w: 480, h: 640 },
  croquetones: { alt: "Seis croquetones dorados en plato de madera", w: 480, h: 640 },
  "gambas-crujientes": { alt: "Gambas rebozadas con ensalada en fuente de pizarra", w: 480, h: 600 },
  "patatas-carne-queso": { alt: "Cazuela de patatas gratinadas con queso y carne", w: 480, h: 600 },
  "patatas-salsa": { alt: "Cazuela de patatas con salsa", w: 480, h: 600 },
  "montadito-cebolla": { alt: "Montadito de carne con cebolla caramelizada", w: 480, h: 640 },
  "montadito-lombarda": { alt: "Montadito de carne con lombarda", w: 480, h: 640 },
  "montadito-queso": { alt: "Montadito de carne con queso fundido", w: 480, h: 640 },
  "montadito-yema": { alt: "Montadito de carne con salsa en plato de cerámica", w: 480, h: 600 },
  "montadito-mini": { alt: "Montadito pequeño con queso fundido", w: 480, h: 600 },
  bocadillo: { alt: "Bocadillo caliente de carne con cebolla", w: 480, h: 600 },
  hamburguesa: { alt: "Hamburguesa con tomate, lechuga y queso en pan de semillas", w: 480, h: 600 },
  "postre-helado": { alt: "Postre crujiente con helado en plato de cerámica azul", w: 480, h: 640 },
  "copa-de-vino": { alt: "Copa de vino blanco junto a un montadito", w: 480, h: 600 },
  "mesa-servida": { alt: "Mesa con croquetas, montadito y hamburguesa recién servidos", w: 480, h: 600 },
  cocina: { alt: "Terminando un plato de pulpo en la cocina", w: 480, h: 852 },
  comedor: { alt: "Comedor del restaurante con lámparas de madera y techo de caña", w: 480, h: 600 },
  "lampara-esparto": { alt: "Lámpara de esparto en la pared del restaurante", w: 480, h: 600 },
};

/** Las fotos subidas desde el panel guardan su tamaño en el nombre: `ab12-900x1200.webp`. */
export const SUBIDA = /^[a-f0-9]{16}-(\d{1,4})x(\d{1,4})\.webp$/;

export function foto(id: string | undefined, alt = "Foto de Los Manjares del Tío Simón") {
  if (!id) return null;
  if (Object.hasOwn(FOTOS, id)) return { src: `/fotos/${id}.jpg`, ...FOTOS[id] };
  const m = SUBIDA.exec(id);
  return m ? { src: `/subidas/${id}`, alt, w: Number(m[1]), h: Number(m[2]) } : null;
}
