export type UserRole = 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'USER';
export type UserType = 'VISITEUR' | 'ABONNE' | 'VIP' | 'PMR';
export type SpaceType = 'STANDARD' | 'PMR' | 'VIP' | 'ABONNE';
export type SpaceStatus = 'LIBRE' | 'RESERVEE' | 'OCCUPEE' | 'HORS_SERVICE';
export type ReservationStatus = 'CONFIRMEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE' | 'EN_ATTENTE';
export type SubscriptionType = 'JOURNALIER' | 'HEBDOMADAIRE' | 'MENSUEL' | 'ANNUEL';
export type SubscriptionStatus = 'PLANIFIE' | 'ACTIF' | 'EXPIRE' | 'SUSPENDU' | 'ANNULE';
export type PaymentStatus = 'EN_ATTENTE' | 'PAYE' | 'PARTIEL' | 'ANNULE';
export type VehicleType = 'MOTO' | 'VOITURE' | 'CAMIONNETTE' | 'CAMION';

export const USER_ROLES: UserRole[] = ['ADMIN', 'MANAGER', 'OPERATOR', 'USER'];
export const USER_TYPES: UserType[] = ['VISITEUR', 'ABONNE', 'VIP', 'PMR'];
export const SPACE_TYPES: SpaceType[] = ['STANDARD', 'PMR', 'VIP', 'ABONNE'];
export const SPACE_STATUSES: SpaceStatus[] = ['LIBRE', 'RESERVEE', 'OCCUPEE', 'HORS_SERVICE'];
export const RESERVATION_STATUSES: ReservationStatus[] = [
  'CONFIRMEE',
  'EN_COURS',
  'TERMINEE',
  'ANNULEE',
  'EN_ATTENTE',
];
export const SUBSCRIPTION_TYPES: SubscriptionType[] = [
  'JOURNALIER',
  'HEBDOMADAIRE',
  'MENSUEL',
  'ANNUEL',
];
export const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  'PLANIFIE',
  'ACTIF',
  'EXPIRE',
  'SUSPENDU',
  'ANNULE',
];
export const VEHICLE_TYPES: VehicleType[] = ['MOTO', 'VOITURE', 'CAMIONNETTE', 'CAMION'];

export interface UserSession {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  userType: UserType;
  active: boolean;
  authorities: string[];
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Space {
  id: number;
  number: string;
  zone: string;
  type: SpaceType;
  status: SpaceStatus;
  priority: boolean;
}

export interface PlanSpace extends Space {
  licensePlate: string | null;
  occupant: string | null;
}

export interface Reservation {
  id: number;
  userId: number;
  vehicleId: number;
  licensePlate: string;
  arrivalTime: string;
  departureTime: string;
  spaceId: number;
  spaceNumber: string;
  status: ReservationStatus;
  price: number;
  createdAt: string;
}

export interface Subscription {
  id: number;
  userId: number;
  userName: string;
  vehicleId: number;
  licensePlate: string;
  spaceId: number | null;
  spaceNumber: string | null;
  type: SubscriptionType;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  price: number;
  valid: boolean;
}

export interface EntryExit {
  id: number;
  vehicleId: number;
  licensePlate: string;
  spaceId: number;
  spaceNumber: string;
  entryTime: string;
  exitTime: string | null;
  paymentStatus: PaymentStatus;
  amount: number;
  open: boolean;
}

export interface Vehicle {
  id: number;
  licensePlate: string;
  type: VehicleType;
  brand: string;
  model: string;
  ownerId: number;
  ownerName: string;
}

export interface Tariff {
  id: number;
  name: string;
  spaceType: SpaceType;
  vehicleType: VehicleType;
  zone: string | null;
  userType: UserType | null;
  pricePerHour: number;
  minimumPrice: number;
  dailyCap: number;
  subscriberDiscountPercent: number;
  overtimeSurchargePercent: number;
  active: boolean;
}

export interface AppUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  userType: UserType;
  role: UserRole;
  active: boolean;
  profilePicture: string | null;
  createdAt: string;
}

export interface Occupancy {
  totalSpaces: number;
  available: number;
  occupied: number;
  reserved: number;
  outOfService: number;
  pmrSpaces: number;
  vipSpaces: number;
  occupancyRate: number;
}

export interface Revenue {
  totalRevenue: number;
  todayRevenue: number;
  totalEntries: number;
  todayEntries: number;
  openSessions: number;
}

export interface SpaceRequest {
  number: string;
  zone: string;
  type: SpaceType;
  priority: boolean;
}

export interface SpaceUpdateRequest {
  zone: string;
  type: SpaceType;
  status: SpaceStatus | null;
  priority: boolean;
}

export interface ReservationRequest {
  userId: number;
  vehicleId: number;
  arrivalTime: string;
  departureTime: string;
  spaceId: number | null;
}

export interface ReservationUpdateRequest {
  arrivalTime: string;
  departureTime: string;
  spaceId: number;
}

export interface SubscriptionRequest {
  userId: number;
  vehicleId: number;
  spaceId: number;
  type: SubscriptionType;
  startDate: string;
}

export interface VehicleRequest {
  licensePlate?: string;
  type: VehicleType;
  brand: string;
  model: string;
  ownerId?: number;
}

export interface UserRequest {
  email?: string;
  password?: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  userType: UserType;
  role: UserRole;
  active?: boolean;
}

export interface TariffRequest {
  name: string;
  spaceType: SpaceType;
  vehicleType: VehicleType;
  zone: string | null;
  userType: UserType | null;
  pricePerHour: number;
  minimumPrice: number;
  dailyCap: number;
  subscriberDiscountPercent: number;
  overtimeSurchargePercent: number;
  active?: boolean;
}

export interface EntryRequest {
  vehicleId: number;
  spaceId: number | null;
  entryTime: string | null;
}

export interface ExitRequest {
  entryId: number;
  exitTime: string | null;
}

export function label(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

export function statusClass(value: string | null | undefined): string {
  if (!value) {
    return 'neutral';
  }
  if (
    ['LIBRE', 'ACTIF', 'PAYE', 'TERMINEE', 'CONFIRMEE', 'VALID'].includes(value)
  ) {
    return 'success';
  }
  if (
    ['OCCUPEE', 'EN_COURS', 'RESERVEE', 'EN_ATTENTE', 'PLANIFIE', 'PARTIEL'].includes(
      value,
    )
  ) {
    return 'warning';
  }
  if (['HORS_SERVICE', 'ANNULEE', 'ANNULE', 'EXPIRE', 'SUSPENDU'].includes(value)) {
    return 'danger';
  }
  return 'neutral';
}
