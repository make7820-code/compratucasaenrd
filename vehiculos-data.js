// Datos compartidos entre vehiculos.html y publicar-vehiculo.html

export const CATEGORIAS = {
  "🚗 Automóviles": [
    "Sedán", "Hatchback", "Coupé", "Convertible", "Deportivo", "Jeepeta / SUV",
    "Crossover", "Camioneta / Pickup", "Minivan / Van", "Station Wagon",
    "Eléctrico", "Híbrido", "Clásico / Antiguo"
  ],
  "🏍️ Motos y Motores": [
    "Motocicleta", "Motoneta / Scooter", "Motor de Paseo (Calle)", "Deportiva",
    "Enduro / Cross", "Chopper / Custom", "Cuatrimoto / ATV", "UTV / Side by Side",
    "Moto Eléctrica", "Triciclo / Motocarro"
  ],
  "🚚 Pesados y Comerciales": [
    "Camión", "Cabezote / Tractocamión", "Furgón", "Autobús / Guagua", "Microbús / Voladora",
    "Volteo", "Grúa / Wrecker", "Tractor", "Maquinaria Pesada", "Remolque / Trailer"
  ],
  "🚤 Náuticos y Aéreos": [
    "Yate", "Lancha", "Bote de Pesca", "Jet Ski", "Velero", "Avioneta"
  ],
  "🛴 Otros": [
    "Bicicleta Eléctrica", "Patineta Eléctrica", "Carrito de Golf", "Casa Rodante / Motorhome", "Otro"
  ]
};

export const MARCAS = [
  "Toyota","Honda","Hyundai","Kia","Nissan","Mitsubishi","Suzuki","Mazda","Subaru","Isuzu","Daihatsu","Lexus","Acura","Infiniti",
  "Ford","Chevrolet","Jeep","Dodge","RAM","GMC","Chrysler","Cadillac","Lincoln","Buick","Tesla",
  "BMW","Mercedes-Benz","Audi","Volkswagen","Porsche","Volvo","Land Rover","Jaguar","Mini","Peugeot","Renault","Fiat","Alfa Romeo",
  "BYD","Chery","Geely","MG","Great Wall","JAC","Changan","Haval","Foton","Dongfeng",
  "Yamaha","Kawasaki","Bajaj","TVS","Haojue","Italika","Ducati","Harley-Davidson","KTM","Vespa","Royal Enfield","Triumph","CFMoto","Can-Am","Polaris",
  "Freightliner","Kenworth","Peterbilt","International","Mack","Hino","Mercedes Actros","Caterpillar","John Deere","Case","Bobcat","Komatsu",
  "Sea Ray","Boston Whaler","Sea-Doo","Otra"
];

export const PROVINCIAS = [
  "Azua","Bahoruco","Barahona","Dajabón","Distrito Nacional","Duarte","Elías Piña","El Seibo","Espaillat","Hato Mayor",
  "Hermanas Mirabal","Independencia","La Altagracia","La Romana","La Vega","María Trinidad Sánchez","Monseñor Nouel",
  "Monte Cristi","Monte Plata","Pedernales","Peravia","Puerto Plata","Samaná","San Cristóbal","San José de Ocoa","San Juan",
  "San Pedro de Macorís","Sánchez Ramírez","Santiago","Santiago Rodríguez","Santo Domingo","Valverde"
];

export const COMBUSTIBLES = ["Gasolina","Gasoil (Diésel)","Gas Licuado (GLP)","Gas Natural (GNV)","Eléctrico","Híbrido","Híbrido Enchufable","No aplica"];
export const TRANSMISIONES = ["Automática","Manual","Semiautomática","CVT","No aplica"];
export const TRACCIONES = ["4x2 (Trasera)","4x2 (Delantera)","4x4","AWD","No aplica"];
export const CONDICIONES = ["Nuevo","Usado","Seminuevo (Certificado)","Para repuestos / Chatarra"];
export const OFERTAS = ["Venta","Alquiler","Venta & Alquiler","Permuta"];
export const COLORES = ["Blanco","Negro","Gris","Plata","Rojo","Azul","Verde","Amarillo","Naranja","Marrón / Café","Beige / Dorado","Morado","Rosado","Otro"];

export const EXTRAS = [
  "Aire acondicionado","Cámara de reversa","Sensores de parqueo","Pantalla / CarPlay / Android Auto","Bluetooth",
  "Asientos de cuero","Techo panorámico / Sunroof","Llave inteligente / Push start","Cruise control","Luces LED",
  "Aros deportivos","Vidrios eléctricos","Alarma / GPS","Frenos ABS","Airbags","Tercera fila de asientos",
  "Baúl / Cubre cama","Cabina doble","Maleta (Moto)","ABS (Moto)","Arranque eléctrico (Moto)"
];

export const fmtPrecio = (raw, moneda) => {
  const num = parseFloat(String(raw ?? '').replace(/[^0-9]/g, '')) || 0;
  return (moneda === 'USD' ? 'US$ ' : 'RD$ ') + num.toLocaleString('es-DO');
};

export const opcionesHtml = (arr, placeholder) =>
  (placeholder !== undefined ? `<option value="">${placeholder}</option>` : '') +
  arr.map(x => `<option value="${x}">${x}</option>`).join('');

export const tiposOptgroupHtml = (placeholder) =>
  (placeholder !== undefined ? `<option value="">${placeholder}</option>` : '') +
  Object.entries(CATEGORIAS).map(([cat, tipos]) =>
    `<optgroup label="${cat}">${tipos.map(t => `<option value="${t}">${t}</option>`).join('')}</optgroup>`
  ).join('');
