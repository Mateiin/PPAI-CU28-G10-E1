import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  BolsinesListaResponse,
  OpcionRecepcionRequest,
  RecepcionarBolsinRequest,
  ResultadoRecepcion,
} from '../modelos/recepcion-bolsin.models';

@Injectable({ providedIn: 'root' })
export class RecepcionBolsinService {
  private readonly base = 'http://localhost:3000/recepcion-bolsin';

  // ID del usuario logueado — en una app real vendría del servicio de auth
  private readonly usuarioId = 1;

  constructor(private readonly http: HttpClient) {}

  getBolsinesARecepcionar(): Observable<BolsinesListaResponse> {
    return this.http.get<BolsinesListaResponse>(`${this.base}/bolsines`, {
      params: { usuarioId: this.usuarioId },
    });
  }

  recepcionar(
    bolsinId: number,
    opciones: OpcionRecepcionRequest[],
  ): Observable<ResultadoRecepcion> {
    const payload: RecepcionarBolsinRequest = {
      usuarioId: this.usuarioId,
      bolsinId,
      opciones,
    };
    return this.http.post<ResultadoRecepcion>(`${this.base}/recepcionar`, payload);
  }
}
