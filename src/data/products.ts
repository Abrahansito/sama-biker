export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  regularPrice?: number;
  stock?: number;
  sizes?: string[];
  colors?: string[];
  badge?: "NUEVO" | "OFERTA";
  images: [string, ...string[]];
  description?: string;
  features?: string[];
};

export const products: Product[] = [
  {
    id: "portacelular-moto",
    name: "Portacelular para moto",
    category: "Portacelular",
    price: 50,
    badge: "NUEVO",
    images: ["/imagen/Portacelular para moto.jpg"],
    description: "Soporte de aluminio de alta resistencia con rotación 360°. Ideal para rutas largas, mantiene tu celular seguro ante vibraciones y baches. Compatible con todos los modelos de moto y celulares de hasta 6.7 pulgadas.",
    features: [
      "Material: Aleación de aluminio",
      "Rotación: 360 grados",
      "Compatibilidad: Manubrios de 22 mm a 32 mm",
      "Incluye: Llave hexagonal para instalación",
    ],
  },
  {
    id: "faro-neblinero",
    name: "Faro neblinero LED",
    category: "Iluminación",
    price: 35,
    badge: "NUEVO",
    images: ["/imagen/Faro neblinero.jpg"],
    description: "Potente faro LED auxiliar para mejorar la visibilidad en carretera y neblina. Cuenta con proyección dual (luz blanca y amarilla) y cuerpo impermeable IP67.",
    features: [
      "Potencia: 3000 lúmenes",
      "Voltaje: 12 V a 24 V",
      "Modos: Luz fija y estrobo",
      "Certificación: IP67 (impermeable)",
    ],
  },
  {
    id: "Candado-para-moto",
    name: "Candado para moto",
    category: "Candado",
    price: 20,
    badge: "OFERTA",
    images: ["/imagen/Candado para moto.jpg"],
    description: "Candado para moto pensado como medida adicional de seguridad al estacionar. Consulta las opciones disponibles y cuál se adapta mejor a tu moto y al lugar donde la dejas habitualmente.",
  },
  {
    id: "Exploradora-led-3x3",
    name: "EXPLORADORA LED 3X3",
    category: "Iluminación",
    price: 130,
    images: ["/imagen/EXPLORADORA LED 3X3.jpg"],
    description: "Exploradora LED 3x3 para quienes buscan añadir una luz auxiliar a su moto. Antes de comprarla, consulta si es compatible con tu modelo y qué necesitas para instalarla.",
  },
];
