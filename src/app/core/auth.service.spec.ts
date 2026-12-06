import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { UserSession } from './models';

const TOKEN_KEY = 'parking.basic.token';
const TOKEN = 'YWRtaW5AcGFya2luZy5sb2NhbDpzZWNyZXQ=';

const session: UserSession = {
  id: 1,
  email: 'admin@parking.local',
  firstName: 'Admin',
  lastName: 'Parking',
  fullName: 'Admin Parking',
  role: 'ADMIN',
  userType: 'VISITEUR',
  active: true,
  authorities: ['ADMIN'],
};

describe('AuthService (parking)', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('marque la session prête sans requête quand aucun jeton n’est stocké', async () => {
    const service = TestBed.inject(AuthService);

    await service.restore();

    expect(service.ready()).toBe(true);
    expect(service.restoreError()).toBeNull();
    expect(service.isAuthenticated).toBe(false);
  });

  it('conserve le jeton et expose une erreur sur une panne serveur', async () => {
    localStorage.setItem(TOKEN_KEY, TOKEN);
    const service = TestBed.inject(AuthService);

    const restoring = service.restore();
    http
      .expectOne('/api/auth/me')
      .flush({ message: 'boom' }, { status: 503, statusText: 'Service Unavailable' });
    await restoring;

    expect(service.basicToken).toBe(TOKEN);
    expect(localStorage.getItem(TOKEN_KEY)).toBe(TOKEN);
    expect(service.restoreError()).not.toBeNull();
    expect(service.ready()).toBe(true);
  });

  it('efface le jeton quand la restauration renvoie 401', async () => {
    localStorage.setItem(TOKEN_KEY, TOKEN);
    const service = TestBed.inject(AuthService);

    const restoring = service.restore();
    http
      .expectOne('/api/auth/me')
      .flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await restoring;

    expect(service.basicToken).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(service.restoreError()).toBeNull();
  });

  it('restaure la session quand le serveur répond', async () => {
    localStorage.setItem(TOKEN_KEY, TOKEN);
    const service = TestBed.inject(AuthService);

    const restoring = service.restore();
    http.expectOne('/api/auth/me').flush(session);
    await restoring;

    expect(service.user()).toEqual(session);
    expect(service.isAuthenticated).toBe(true);
    expect(service.restoreError()).toBeNull();
  });

  it('stocke le jeton après un login réussi', async () => {
    const service = TestBed.inject(AuthService);

    const logging = service.login('admin@parking.local', 'secret');
    http.expectOne('/api/auth/me').flush(session);
    const user = await logging;

    expect(user).toEqual(session);
    expect(service.basicToken).toBe(TOKEN);
    expect(localStorage.getItem(TOKEN_KEY)).toBe(TOKEN);
  });
});
