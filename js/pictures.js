// Imagen (emoji) de una palabra: la que escriba el usuario junto a ella o, si no, la del diccionario
const EMOJI = /(\p{RI}{2}|\p{Extended_Pictographic}(️|\p{Emoji_Modifier}|‍\p{Extended_Pictographic})*)/gu;
const norm = s => s.toLocaleLowerCase('es').replace(/ñ/g, '~').normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

const LIST = `perro 🐶,mascota 🏠,elefante 🐘,grande 🏔️,delfin 🐬,agua 💧,aguila 🦅,vuela 🪽,leon 🦁,melena 💇,pinguino 🐧,frio ❄️,serpiente 🐍,repta 〰️,jirafa 🦒,alto 📏,tiburon 🦈,dientes 🦷,canguro 🦘,salto 🤸,buho 🦉,noche 🌙,tortuga 🐢,lento 🐌,caballo 🐴,carreras 🏁,abeja 🐝,dulce 🍬,murcielago 🦇,cueva 🕳️,camello 🐫,desierto 🏜️,
paella 🥘,domingo 📅,pizza 🍕,horno 🔥,tortilla 🍳,sarten 🍳,helado 🍦,verano ☀️,sushi 🍣,palillos 🥢,hamburguesa 🍔,pan 🍞,chocolate 🍫,cacao 🫘,sandia 🍉,pepitas ⚫,croquetas 🧆,abuela 👵,ensalada 🥗,verde 🟢,lentejas 🍲,cuchara 🥄,churros 🥨,desayuno ☕,queso 🧀,leche 🥛,palomitas 🍿,cine 🎬,gazpacho 🥣,tomate 🍅,jamon 🍖,cerdo 🐷,
bombero 🧑‍🚒,fuego 🔥,medico 🧑‍⚕️,bata 🥼,profesor 🧑‍🏫,aula 🏫,panadero 🥖,madrugar ⏰,piloto 🧑‍✈️,altura ☁️,policia 👮,uniforme 👔,peluquero 💇,tijeras ✂️,cocinero 🧑‍🍳,cuchillo 🔪,fontanero 🧑‍🔧,astronauta 🧑‍🚀,espacio 🌌,pintor 🧑‍🎨,brocha 🖌️,juez 🧑‍⚖️,mazo 🔨,agricultor 🧑‍🌾,campo 🌾,fotografo 📸,enfoque 🔍,cartero 📮,buzon 📬,dentista 🪥,muelas 🦷,
gato 🐱,raton 🐭,conejo 🐰,zorro 🦊,oso 🐻,panda 🐼,tigre 🐯,vaca 🐮,rana 🐸,mono 🐵,gallina 🐔,pato 🦆,lobo 🐺,unicornio 🦄,mariposa 🦋,caracol 🐌,pulpo 🐙,cangrejo 🦀,pez 🐟,ballena 🐳,cocodrilo 🐊,cebra 🦓,gorila 🦍,oveja 🐑,cabra 🐐,araña 🕷️,hormiga 🐜,dinosaurio 🦖,dragon 🐉,
manzana 🍎,platano 🍌,fresa 🍓,naranja 🍊,limon 🍋,piña 🍍,uvas 🍇,pera 🍐,melocoton 🍑,cereza 🍒,kiwi 🥝,aguacate 🥑,zanahoria 🥕,patata 🥔,maiz 🌽,huevo 🥚,tarta 🎂,galleta 🍪,donut 🍩,arroz 🍚,pasta 🍝,sopa 🍲,taco 🌮,cafe ☕,cerveza 🍺,vino 🍷,
futbol ⚽,baloncesto 🏀,tenis 🎾,natacion 🏊,ciclismo 🚴,boxeo 🥊,golf ⛳,esqui ⛷️,surf 🏄,voleibol 🏐,beisbol ⚾,ajedrez ♟️,guitarra 🎸,piano 🎹,bateria 🥁,violin 🎻,trompeta 🎺,
coche 🚗,moto 🏍️,avion ✈️,barco 🚢,tren 🚆,autobus 🚌,bicicleta 🚲,cohete 🚀,helicoptero 🚁,casa 🏠,playa 🏖️,montaña ⛰️,hospital 🏥,colegio 🏫,iglesia ⛪,castillo 🏰,
sol ☀️,luna 🌙,estrella ⭐,nieve ❄️,lluvia 🌧️,arbol 🌳,flor 🌸,mar 🌊,reloj ⏰,telefono 📱,ordenador 💻,television 📺,libro 📖,llave 🔑,paraguas ☂️,gafas 👓,zapato 👞,sombrero 🎩,regalo 🎁,balon ⚽,martillo 🔨,cama 🛏️,silla 🪑,navidad 🎄,fiesta 🎉,fantasma 👻,payaso 🤡,pirata 🏴‍☠️,rey 🤴,reina 👸,bruja 🧙‍♀️,robot 🤖`;

const DICT = new Map(LIST.split(/,\s*/).map(e => { const i = e.lastIndexOf(' '); return [norm(e.slice(0, i)), e.slice(i + 1)]; }));

export function picture(raw) {
  const found = (raw.match(EMOJI) || []).join('');
  const text = found ? raw.replace(EMOJI, '').replace(/\s+/g, ' ').trim() : raw;
  const key = norm(text);
  return { text, emoji: found || DICT.get(key) || DICT.get(key.replace(/s$/, '')) || '' };
}
