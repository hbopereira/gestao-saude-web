// Preenchido pela API em entradas e saídas: quem registrou e o estorno
export interface Movimentacao {
  usuario?: { id: number; nome: string };
  estornadoEm?: string | null;
  estornadoPor?: { id: number; nome: string } | null;
  motivoEstorno?: string | null;
}
