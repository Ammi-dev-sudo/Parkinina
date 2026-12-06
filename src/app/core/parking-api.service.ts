import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AppUser,
  EntryExit,
  EntryRequest,
  ExitRequest,
  Occupancy,
  PageResponse,
  PlanSpace,
  Reservation,
  ReservationRequest,
  ReservationStatus,
  ReservationUpdateRequest,
  Revenue,
  Space,
  SpaceRequest,
  SpaceStatus,
  SpaceType,
  SpaceUpdateRequest,
  Subscription,
  SubscriptionRequest,
  SubscriptionStatus,
  Tariff,
  TariffRequest,
  UserRequest,
  UserRole,
  Vehicle,
  VehicleRequest,
} from './models';

type QueryValue = string | number | boolean | null | undefined;
type Query = Record<string, QueryValue>;

@Injectable({ providedIn: 'root' })
export class ParkingApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api`;

  private params(query?: Query): HttpParams {
    let params = new HttpParams();
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== null && value !== undefined && value !== '') {
          params = params.set(key, String(value));
        }
      }
    }
    return params;
  }

  private get<T>(path: string, query?: Query): Observable<T> {
    return this.http.get<T>(`${this.base}${path}`, { params: this.params(query) });
  }

  // Places
  spaces(query?: Query): Observable<PageResponse<Space>> {
    return this.get('/parking/spaces', query);
  }

  plan(query?: Query): Observable<PageResponse<PlanSpace>> {
    return this.get('/parking/spaces', query);
  }

  allPlanSpaces(): Observable<PlanSpace[]> {
    const size = 1000;
    return this.plan({ page: 0, size, sortBy: 'number', sortDir: 'asc' }).pipe(
      switchMap((first) => {
        const pages = Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => i + 1);
        if (pages.length === 0) {
          return of(first.content);
        }
        return forkJoin(
          pages.map((page) => this.plan({ page, size, sortBy: 'number', sortDir: 'asc' })),
        ).pipe(map((remaining) => [first, ...remaining].flatMap((page) => page.content)));
      }),
    );
  }

  availableSpaces(zone?: string, type?: SpaceType): Observable<Space[]> {
    return this.get('/parking/spaces/available', { zone, type });
  }

  createSpace(body: SpaceRequest): Observable<Space> {
    return this.http.post<Space>(`${this.base}/parking/spaces`, body);
  }

  updateSpace(id: number, body: SpaceUpdateRequest): Observable<Space> {
    return this.http.put<Space>(`${this.base}/parking/spaces/${id}`, body);
  }

  changeSpaceStatus(id: number, status: SpaceStatus): Observable<Space> {
    return this.http.patch<Space>(`${this.base}/parking/spaces/${id}/status`, null, {
      params: this.params({ status }),
    });
  }

  deleteSpace(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/parking/spaces/${id}`);
  }

  // Reservations
  reservations(query?: Query): Observable<PageResponse<Reservation>> {
    return this.get('/reservations', query);
  }

  allReservations(): Observable<Reservation[]> {
    const size = 1000;
    return this.reservations({ page: 0, size, sortBy: 'arrivalTime', sortDir: 'asc' }).pipe(
      switchMap((first) => {
        const pages = Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => i + 1);
        return pages.length
          ? forkJoin(pages.map((page) => this.reservations({ page, size, sortBy: 'arrivalTime', sortDir: 'asc' })))
              .pipe(map((remaining) => [first, ...remaining].flatMap((result) => result.content)))
          : of(first.content);
      }),
    );
  }

  reservation(id: number): Observable<Reservation> {
    return this.get(`/reservations/${id}`);
  }

  createReservation(body: ReservationRequest): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.base}/reservations`, body);
  }

  updateReservation(id: number, body: ReservationUpdateRequest): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.base}/reservations/${id}`, body);
  }

  reservationAction(id: number, action: 'start' | 'complete' | 'cancel'): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.base}/reservations/${id}/${action}`, null);
  }

  deleteReservation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/reservations/${id}`);
  }

  // Subscriptions
  subscriptions(query?: Query): Observable<PageResponse<Subscription>> {
    return this.get('/subscriptions', query);
  }

  createSubscription(body: SubscriptionRequest): Observable<Subscription> {
    return this.http.post<Subscription>(`${this.base}/subscriptions`, body);
  }

  cancelSubscription(id: number): Observable<Subscription> {
    return this.http.post<Subscription>(`${this.base}/subscriptions/${id}/cancel`, null);
  }

  renewSubscription(id: number): Observable<Subscription> {
    return this.http.post<Subscription>(`${this.base}/subscriptions/${id}/renew`, null);
  }

  expireDueSubscriptions(): Observable<number> {
    return this.http.post<number>(`${this.base}/subscriptions/expire-due`, null);
  }

  expiringSoon(days = 7): Observable<Subscription[]> {
    return this.get('/subscriptions/expiring-soon', { days });
  }

  // Entries / exits
  entries(query?: Query): Observable<PageResponse<EntryExit>> {
    return this.get('/parking/entries', query);
  }

  allEntries(): Observable<EntryExit[]> {
    const size = 1000;
    return this.entries({ page: 0, size, sortBy: 'entryTime', sortDir: 'desc' }).pipe(
      switchMap((first) => {
        const pages = Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => i + 1);
        return pages.length
          ? forkJoin(pages.map((page) => this.entries({ page, size, sortBy: 'entryTime', sortDir: 'desc' })))
              .pipe(map((remaining) => [first, ...remaining].flatMap((result) => result.content)))
          : of(first.content);
      }),
    );
  }

  createEntry(body: EntryRequest): Observable<EntryExit> {
    return this.http.post<EntryExit>(`${this.base}/parking/entries`, body);
  }

  createExit(body: ExitRequest): Observable<EntryExit> {
    return this.http.post<EntryExit>(`${this.base}/parking/exits`, body);
  }

  confirmPayment(id: number): Observable<EntryExit> {
    return this.http.post<EntryExit>(`${this.base}/parking/entries/${id}/payment`, null);
  }

  // Vehicles
  vehicles(query?: Query): Observable<PageResponse<Vehicle>> {
    return this.get('/vehicles', query);
  }

  vehiclesByOwner(ownerId: number): Observable<Vehicle[]> {
    return this.get(`/vehicles/by-owner/${ownerId}`);
  }

  createVehicle(body: VehicleRequest & { licensePlate: string; ownerId: number }): Observable<Vehicle> {
    return this.http.post<Vehicle>(`${this.base}/vehicles`, body);
  }

  updateVehicle(id: number, body: VehicleRequest): Observable<Vehicle> {
    return this.http.put<Vehicle>(`${this.base}/vehicles/${id}`, body);
  }

  deleteVehicle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/vehicles/${id}`);
  }

  // Users
  users(query?: Query): Observable<PageResponse<AppUser>> {
    return this.get('/users', query);
  }

  createUser(body: UserRequest & { email: string; password: string }): Observable<AppUser> {
    return this.http.post<AppUser>(`${this.base}/users`, body);
  }

  updateUser(id: number, body: UserRequest): Observable<AppUser> {
    return this.http.put<AppUser>(`${this.base}/users/${id}`, body);
  }

  toggleUser(id: number, active: boolean): Observable<AppUser> {
    return this.http.patch<AppUser>(`${this.base}/users/${id}/active`, null, {
      params: this.params({ active }),
    });
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/users/${id}`);
  }

  // Tariffs
  tariffs(query?: Query): Observable<PageResponse<Tariff>> {
    return this.get('/tariffs', query);
  }

  createTariff(body: TariffRequest): Observable<Tariff> {
    return this.http.post<Tariff>(`${this.base}/tariffs`, body);
  }

  updateTariff(id: number, body: TariffRequest): Observable<Tariff> {
    return this.http.put<Tariff>(`${this.base}/tariffs/${id}`, body);
  }

  toggleTariff(id: number, active: boolean): Observable<Tariff> {
    return this.http.patch<Tariff>(`${this.base}/tariffs/${id}/active`, null, {
      params: this.params({ active }),
    });
  }

  deleteTariff(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/tariffs/${id}`);
  }

  // Statistics
  occupancy(): Observable<Occupancy> {
    return this.get('/parking/occupancy');
  }

  revenue(): Observable<Revenue> {
    return this.get('/parking/revenue');
  }

  recentEntries(limit = 10): Observable<EntryExit[]> {
    return this.get('/parking/recent-entries', { limit });
  }

  // Lookups used by filter dropdowns
  userPageForRole(role?: UserRole): Observable<PageResponse<AppUser>> {
    return this.users({ role, size: 200, sortBy: 'lastName', sortDir: 'asc' });
  }

  allSpaces(): Observable<PageResponse<Space>> {
    return this.spaces({ size: 200, sortBy: 'number', sortDir: 'asc' });
  }

  allVehicles(): Observable<PageResponse<Vehicle>> {
    return this.vehicles({ size: 200, sortBy: 'licensePlate', sortDir: 'asc' });
  }

  reservationStatuses(): ReservationStatus[] {
    return ['CONFIRMEE', 'EN_COURS', 'TERMINEE', 'ANNULEE', 'EN_ATTENTE'];
  }

  subscriptionStatuses(): SubscriptionStatus[] {
    return ['PLANIFIE', 'ACTIF', 'EXPIRE', 'SUSPENDU', 'ANNULE'];
  }
}
