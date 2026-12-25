// Servidor público do OpenStreetMap: serve para testar e para pouco uso.
// No servidor definitivo, trocar aqui pelo provedor escolhido (e pelo crédito que ele pedir)
export const MAPA_IMAGENS = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const MAPA_CREDITO = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
export const MAPA_ZOOM_MAXIMO = 19;

// Godoy Moreira, para o mapa não abrir vazio quando ninguém está em viagem
export const MAPA_CENTRO: [number, number] = [-24.2, -51.92];
