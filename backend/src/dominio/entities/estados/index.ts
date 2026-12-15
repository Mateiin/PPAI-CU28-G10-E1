import { EnBolsinEnviado } from './en-bolsin-enviado.estado';
import { RecibidoEnCMDestino } from './recibido-en-cm-destino.estado';
import { RecibidoYAceptado } from './recibido-y-aceptado.estado';
import { RecibidaYAceptada } from './recibida-y-aceptada.estado';
import { NoRecibida } from './no-recibida.estado';
import { RecibidaYRechazada } from './recibida-y-rechazada.estado';
import { ParaRedirigir } from './para-redirigir.estado';
import {
  Preparado,
  EnBolsinSaliente,
  Registrada,
  EnRemito,
  DeBaja,
} from './estados-complementarios.estado';

export {
  EnBolsinEnviado,
  RecibidoEnCMDestino,
  RecibidoYAceptado,
  RecibidaYAceptada,
  NoRecibida,
  RecibidaYRechazada,
  ParaRedirigir,
  Preparado,
  EnBolsinSaliente,
  Registrada,
  EnRemito,
  DeBaja,
};

export const ESTADOS_CONCRETOS = [
  EnBolsinEnviado,
  RecibidoEnCMDestino,
  RecibidoYAceptado,
  RecibidaYAceptada,
  NoRecibida,
  RecibidaYRechazada,
  ParaRedirigir,
  Preparado,
  EnBolsinSaliente,
  Registrada,
  EnRemito,
  DeBaja,
];
