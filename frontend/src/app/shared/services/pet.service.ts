import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';
import { PetResponse } from '../models/pet.model';

@Injectable({
  providedIn: 'root',
})
export class PetService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  getPetsByShelter(shelterId: number): Observable<PetResponse[]> {
    return this.http.get<PetResponse[]>(`${this.apiUrl}/pet/shelter/${shelterId}`);
  }

  createPet(shelterId: number, petData: any): Observable<PetResponse> {
    const payload = { ...petData, shelterId };
    return this.http.post<PetResponse>(`${this.apiUrl}/pet/create`, payload);
  }

  deletePet(petId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/pet/${petId}`);
  }

  getUserFeed(userId: number, size: number = 10, lastId?: number): Observable<PetResponse[]> {
    let params = new HttpParams().set('size', size);
    if (lastId !== undefined && lastId !== null) {
      params = params.set('lastId', lastId);
    }
    return this.http.get<PetResponse[]>(`${this.apiUrl}/pet/feed/${userId}`, { params });
  }

  updatePet(petData: any) {
    return this.http.put(`${this.apiUrl}/pet/update`, petData, { responseType: 'text' });
  }
}
