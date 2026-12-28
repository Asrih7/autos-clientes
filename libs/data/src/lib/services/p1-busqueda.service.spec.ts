import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN, ApiConfig } from '@mnv-autos-clientes/shared';

import { P1BusquedaService } from './p1-busqueda.service';

const testApiConfig: ApiConfig = {
  apiPaths: { login: '/login', autos: '/autos' },
  technicalCredentials: { usuario: 'test' }
};

describe('P1BusquedaService', () => {
  let service: P1BusquedaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG_TOKEN, useValue: testApiConfig }
      ]
    });
    service = TestBed.inject(P1BusquedaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
